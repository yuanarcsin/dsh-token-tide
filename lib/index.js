/**
 * Token Tide — server half. Reads session logs, folds usage incrementally,
 * caches the result under DSH_HOME, and serves one loopback-only usage route.
 */

import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { applyUsageDelta, createUsageState, mergeInto, renderUsage, zeroBuckets } from "./usage.js";
import { LANGUAGE_MODES, VIEW_MODES } from "./config.js";
import z from "@deepseek-ai/schemastery";

const name = "token-tide";
const inject = ["webServer", "sessions", "sessionPersistence"];
const SETTINGS_NAMESPACE = "token-tide";
const USAGE_PATH = "/api/token-tide/usage";
const CACHE_VERSION = 3;

/** Durable display settings. `.volatile()` keeps every field editable in DSH's form. */
const Config = z.object({
	colorScheme: z.string().min(1).max(32).default("green").volatile(),
	defaultView: z.union(VIEW_MODES.map((mode) => z.const(mode))).default("year").volatile(),
	language: z.union(LANGUAGE_MODES.map((mode) => z.const(mode))).default("auto").volatile(),
	showOnHome: z.boolean().default(true).volatile(),
	showInLeftSidebar: z.boolean().default(true).volatile(),
	showInRightSidebar: z.boolean().default(true).volatile()
});

function json(res, status, value) {
	res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-cache" });
	res.end(JSON.stringify(value));
}

function isLoopbackAddress(address) {
	if (typeof address !== "string") return false;
	const value = address.toLowerCase();
	if (value === "::1") return true;
	const ipv4 = value.startsWith("::ffff:") ? value.slice(7) : value;
	const parts = ipv4.split(".");
	return parts.length === 4 && parts[0] === "127" && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function hostNameOf(value) {
	if (typeof value !== "string") return null;
	const host = value.trim().toLowerCase();
	if (host.startsWith("[")) {
		const close = host.indexOf("]");
		if (close <= 1) return null;
		const suffix = host.slice(close + 1);
		if (suffix !== "" && !/^:\d+$/.test(suffix)) return null;
		return host.slice(1, close);
	}
	const firstColon = host.indexOf(":");
	const lastColon = host.lastIndexOf(":");
	if (firstColon !== lastColon) return host;
	if (lastColon === -1) return host.replace(/\.$/, "");
	if (!/^\d+$/.test(host.slice(lastColon + 1))) return null;
	return host.slice(0, lastColon).replace(/\.$/, "");
}

/** Reject non-GET and non-loopback (peer socket + Host header) callers. */
function rejectForeignCaller(req, res) {
	if (req.method !== "GET") {
		json(res, 405, { ok: false, error: "method-not-allowed" });
		return true;
	}
	const hostName = hostNameOf(req.headers?.host);
	const hostOk = hostName === "localhost" || isLoopbackAddress(hostName);
	if (isLoopbackAddress(req.socket?.remoteAddress) && hostOk) return false;
	json(res, 403, { ok: false, error: "forbidden" });
	return true;
}

//#region incremental cache
function cachePath() {
	const home = process.env.DSH_HOME ?? join(homedir(), ".dsh");
	return join(home, "storages", "token-tide-cache.json");
}

const cachePromises = new Map();
let inflight = null;

function finite(value) {
	return Number.isFinite(value) ? value : 0;
}

function bucketsFrom(raw) {
	return {
		inputTokens: finite(raw?.inputTokens),
		outputTokens: finite(raw?.outputTokens),
		cacheReadTokens: finite(raw?.cacheReadTokens),
		cacheWriteTokens: finite(raw?.cacheWriteTokens)
	};
}

function serializeSession(state) {
	const days = {};
	for (const [date, entry] of state.days) {
		const models = {};
		for (const [model, buckets] of entry.models) models[model] = { ...buckets };
		days[date] = { totals: { ...entry.totals }, models, activeMs: Math.max(0, Math.round(entry.activeMs ?? 0)) };
	}
	return {
		kind: state.kind ?? "persisted",
		consumed: state.consumed ?? 0,
		...(state.skipUntil ? { skipUntil: state.skipUntil } : {}),
		...(state.revision === void 0 ? {} : { revision: state.revision }),
		days,
		lastSample: state.lastSample === null ? null : {
			key: state.lastSample.key,
			day: state.lastSample.day,
			model: state.lastSample.model,
			buckets: { ...state.lastSample.buckets }
		},
		currentModel: state.currentModel,
		...(typeof state.lastEventTime === "number" ? { lastEventTime: state.lastEventTime } : {})
	};
}

function parseSession(raw) {
	const state = createUsageState();
	if (raw === null || typeof raw !== "object") return state;
	state.kind = typeof raw.kind === "string" ? raw.kind : "persisted";
	state.consumed = Number.isSafeInteger(raw.consumed) ? raw.consumed : 0;
	state.skipUntil = Number.isSafeInteger(raw.skipUntil) && raw.skipUntil > 0 ? raw.skipUntil : 0;
	if (typeof raw.revision === "string") state.revision = raw.revision;
	if (raw.days !== null && typeof raw.days === "object") {
		for (const [date, entry] of Object.entries(raw.days)) {
			if (entry === null || typeof entry !== "object") continue;
			const models = new Map();
			if (entry.models !== null && typeof entry.models === "object") {
				for (const [model, buckets] of Object.entries(entry.models)) models.set(model, bucketsFrom(buckets));
			}
			state.days.set(date, {
				totals: bucketsFrom(entry.totals),
				models,
				activeMs: finite(entry.activeMs) > 0 ? finite(entry.activeMs) : 0
			});
		}
	}
	if (raw.lastSample !== null && typeof raw.lastSample === "object" && typeof raw.lastSample.key === "string" && typeof raw.lastSample.day === "string") {
		state.lastSample = {
			key: raw.lastSample.key,
			day: raw.lastSample.day,
			model: typeof raw.lastSample.model === "string" ? raw.lastSample.model : "unknown",
			buckets: bucketsFrom(raw.lastSample.buckets)
		};
	}
	if (typeof raw.currentModel === "string") state.currentModel = raw.currentModel;
	if (typeof raw.lastEventTime === "number" && Number.isFinite(raw.lastEventTime)) state.lastEventTime = raw.lastEventTime;
	return state;
}

/** Load one cache per path; a corrupt or old cache starts fresh. */
async function loadCache() {
	const path = cachePath();
	let pending = cachePromises.get(path);
	if (pending === void 0) {
		pending = (async () => {
			const cache = { path, sessions: {}, dirty: false, usage: null, saveQueue: Promise.resolve() };
			try {
				const parsed = JSON.parse(await readFile(path, "utf8"));
				if (parsed !== null && typeof parsed === "object" && parsed.version === CACHE_VERSION && parsed.sessions !== null && typeof parsed.sessions === "object") {
					for (const [id, raw] of Object.entries(parsed.sessions)) {
						if (typeof id === "string" && id.length > 0) cache.sessions[id] = parseSession(raw);
					}
				}
			} catch { /* first run or corrupt cache */ }
			return cache;
		})();
		cachePromises.set(path, pending);
	}
	return pending;
}

/** Queue an atomic write only when the in-memory cache is dirty. */
function saveCache(ctx, cache) {
	const next = (cache.saveQueue ?? Promise.resolve()).then(async () => {
		if (!cache.dirty) return;
		const sessions = {};
		for (const [id, state] of Object.entries(cache.sessions)) sessions[id] = serializeSession(state);
		const body = JSON.stringify({ version: CACHE_VERSION, sessions });
		cache.dirty = false;
		try {
			await mkdir(dirname(cache.path), { recursive: true });
			const tmp = `${cache.path}.${process.pid}.${Date.now()}.tmp`;
			await writeFile(tmp, body, "utf8");
			await rename(tmp, cache.path);
		} catch (error) {
			cache.dirty = true;
			ctx.logger?.warn(`token-tide: saving usage cache failed: ${String(error)}`);
		}
	});
	cache.saveQueue = next.catch(() => {});
	return next;
}

function withLock(run) {
	if (inflight !== null) return inflight;
	inflight = run().finally(() => { inflight = null; });
	return inflight;
}
//#endregion

//#region session folding
function liveSessionEvents(session, from) {
	if (Array.isArray(session.events)) return { count: session.events.length, events: session.events.slice(from) };
	if (typeof session.seq !== "number" || typeof session.eventAt !== "function") return { count: 0, events: [] };
	const events = [];
	for (let seq = from; seq < session.seq; seq += 1) {
		const event = session.eventAt(seq);
		if (event !== void 0) events.push(event);
	}
	return { count: session.seq, events };
}

function forkCutOf(session) {
	if (session?.header?.isSeeded !== true) return 0;
	const inherited = session.inheritedEventCount;
	return typeof inherited === "number" && Number.isSafeInteger(inherited) && inherited > 0 ? inherited : 0;
}

function forkCutOfEvents(events) {
	let cut = 0;
	for (const event of events) {
		if (event?.type === "session/end-seed" && event.data?.inherited === true && typeof event.seq === "number") cut = Math.max(cut, event.seq + 1);
	}
	return cut;
}

function liveFoldFrom(consumed, cut) {
	return Math.max(consumed, cut);
}

function resetFold(state, cut) {
	state.days = new Map();
	state.lastSample = null;
	state.currentModel = null;
	state.lastEventTime = null;
	state.consumed = 0;
	state.skipUntil = cut;
}

async function readSessionEvents(persistence, id, fromSeq) {
	if (typeof persistence.readFrom === "function") {
		const { events } = await persistence.readFrom(id, fromSeq);
		return { events, whole: false };
	}
	if (typeof persistence.open === "function") {
		const handle = await persistence.open(id, "read");
		try {
			const { events } = await handle.read();
			return { events, whole: true };
		} finally {
			if (typeof handle.close === "function") await handle.close();
		}
	}
	return null;
}

/** Whether two backend revisions share the same file stat fingerprint. */
function sameLogFile(previous, revision) {
	if (typeof previous !== "string" || typeof revision !== "string" || previous === revision) return false;
	const fingerprint = (value) => {
		const at = value.lastIndexOf(":");
		if (at <= 0 || !/^[0-9a-f]{32,}$/.test(value.slice(at + 1))) return null;
		const head = value.slice(0, at);
		return /^[0-9]+(:[0-9]+){2,}$/.test(head) ? head : null;
	};
	const head = fingerprint(revision);
	return head !== null && head === fingerprint(previous);
}

/** Fold a live session's tail. Returns whether cached state changed. */
function foldLiveSession(cache, session) {
	const existing = cache.sessions[session.id];
	const state = existing ?? createUsageState();
	const cut = forkCutOf(session);
	let changed = existing === void 0;
	if (state.kind !== "live" || (state.skipUntil ?? 0) !== cut) {
		resetFold(state, cut);
		changed = true;
	}
	const from = liveFoldFrom(state.consumed ?? 0, cut);
	const { count, events } = liveSessionEvents(session, from);
	if (from < count) {
		applyUsageDelta(state, events);
		state.consumed = count;
		changed = true;
	}
	if (state.kind !== "live") {
		state.kind = "live";
		changed = true;
	}
	if (changed) cache.sessions[session.id] = state;
	return changed;
}
//#endregion

/**
 * Collect per-day usage across live and persisted sessions. Unchanged passes
 * reuse the last rendered result and do not rewrite the cache file.
 */
export async function collectUsage(ctx) {
	return withLock(async () => {
		const cache = await loadCache();
		let changed = false;

		const live = ctx.get?.("sessions");
		const attached = new Set();
		if (live !== void 0) {
			for (const session of live.list()) {
				attached.add(session.id);
				if (foldLiveSession(cache, session)) changed = true;
			}
		}

		const persistence = ctx.get?.("sessionPersistence");
		const persistedIds = new Set();
		const canEnumerate = persistence !== void 0 && (typeof persistence.list === "function" || typeof persistence.listSnapshots === "function");
		if (canEnumerate) {
			let snapshots = null;
			if (typeof persistence.listSnapshots === "function") {
				try {
					snapshots = await persistence.listSnapshots();
				} catch (error) {
					ctx.logger?.warn(`token-tide: listSnapshots failed, falling back to list(): ${String(error)}`);
				}
			}
			if (snapshots === null && typeof persistence.list === "function") snapshots = await persistence.list();
			const metas = snapshots !== null ? snapshots.map((entry) => entry.header) : await persistence.list();
			const revisionOf = new Map();
			if (snapshots !== null) for (const entry of snapshots) revisionOf.set(entry.header.id, entry.revision);

			for (const meta of metas) {
				persistedIds.add(meta.id);
				if (attached.has(meta.id)) continue;
				const existing = cache.sessions[meta.id];
				const state = existing ?? createUsageState();
				let localChanged = existing === void 0;
				const revision = revisionOf.get(meta.id);
				const previous = state.kind === "persisted" && typeof state.revision === "string" ? state.revision : void 0;
				const needsRead = state.kind !== "persisted" || revision === void 0 || revision !== state.revision;

				if (needsRead) {
					if (previous !== void 0 && revision !== void 0 && sameLogFile(previous, revision)) {
						state.revision = revision;
						localChanged = true;
					} else {
						try {
							const wasPersisted = state.kind === "persisted";
							const prior = state.consumed ?? 0;
							const read = await readSessionEvents(persistence, meta.id, wasPersisted ? prior : 0);
							if (read === null) {
								ctx.logger?.warn(`token-tide: sessionPersistence exposes neither readFrom() nor open(); cannot read "${meta.id}"`);
							} else {
								const events = read.events;
								const cut = wasPersisted ? (state.skipUntil ?? 0) : forkCutOfEvents(events);
								const owned = events.filter((event) => typeof event.seq === "number" && event.seq >= cut);
								const last = owned.length > 0 ? owned[owned.length - 1].seq : void 0;
								const folded = Math.max(prior, cut);
								if (!wasPersisted || prior < cut) {
									resetFold(state, cut);
									applyUsageDelta(state, owned);
									state.consumed = last ?? cut;
									localChanged = true;
								} else {
									const tail = owned.filter((event) => event.seq > folded);
									if (tail.length > 0 && tail[0].seq === folded + 1) {
										applyUsageDelta(state, tail);
										state.consumed = tail[tail.length - 1].seq;
										localChanged = true;
									} else if (!read.whole) {
										if (tail.length > 0) {
											const full = await readSessionEvents(persistence, meta.id, cut);
											const all = (full?.events ?? []).filter((event) => typeof event.seq === "number" && event.seq >= cut);
											resetFold(state, cut);
											applyUsageDelta(state, all);
											state.consumed = all.length > 0 ? all[all.length - 1].seq : cut;
											localChanged = true;
										}
									} else if (revision !== void 0) {
										resetFold(state, cut);
										applyUsageDelta(state, owned);
										state.consumed = last ?? cut;
										localChanged = true;
									}
								}
								const oldKind = state.kind;
								const oldSkip = state.skipUntil ?? 0;
								const oldRevision = state.revision;
								state.skipUntil = cut;
								state.kind = "persisted";
								if (revision !== void 0) state.revision = revision;
								if (oldKind !== state.kind || oldSkip !== cut || (revision !== void 0 && oldRevision !== revision)) localChanged = true;
							}
						} catch (error) {
							ctx.logger?.warn(`token-tide: reading persisted session "${meta.id}" failed: ${String(error)}`);
						}
					}
				}

				if (localChanged) {
					cache.sessions[meta.id] = state;
					changed = true;
				}
			}
		} else if (persistence !== void 0) {
			ctx.logger?.warn("token-tide: sessionPersistence has no list()/listSnapshots(); persisted-only history cannot refresh");
		}

		if (canEnumerate) {
			for (const id of Object.keys(cache.sessions)) {
				if (!attached.has(id) && !persistedIds.has(id)) {
					delete cache.sessions[id];
					changed = true;
				}
			}
		}

		if (changed) {
			cache.dirty = true;
			cache.usage = null;
		}
		if (cache.usage === null) {
			const byDay = new Map();
			for (const state of Object.values(cache.sessions)) mergeInto(byDay, state.days);
			cache.usage = renderUsage(byDay, Date.now());
		}
		// Capture this request's result before yielding to disk I/O. A live
		// session/event may invalidate cache.usage while saveCache awaits.
		const result = cache.usage;
		if (cache.dirty) await saveCache(ctx, cache);
		return result;
	});
}

async function handleUsage(ctx, req, res) {
	if (rejectForeignCaller(req, res)) return;
	try {
		const result = await collectUsage(ctx);
		json(res, 200, { ok: true, ...result });
	} catch (error) {
		ctx.logger?.warn(`token-tide: usage aggregation failed: ${String(error)}`);
		json(res, 500, { ok: false, error: "internal", message: error instanceof Error ? error.message : String(error) });
	}
}

function apply(ctx) {
	// Real-time live-session fold; debounced writes stay in memory for readers.
	if (typeof ctx.on === "function") ctx.effect(() => {
		let saveTimer = null;
		let disposed = false;
		const dispose = ctx.on("session/event", (session, event) => {
			loadCache().then((cache) => {
				if (disposed) return;
				const state = cache.sessions[session.id] ?? createUsageState();
				const cut = forkCutOf(session);
				if ((state.skipUntil ?? 0) !== cut) state.skipUntil = cut;
				const seq = typeof event.seq === "number" ? event.seq : void 0;
				if (seq !== void 0 && seq < liveFoldFrom(state.consumed ?? 0, cut)) return;
				applyUsageDelta(state, [event]);
				if (seq !== void 0) state.consumed = Math.max(state.consumed ?? 0, seq + 1);
				state.kind = "live";
				cache.sessions[session.id] = state;
				cache.dirty = true;
				cache.usage = null;
				if (saveTimer === null) {
					saveTimer = setTimeout(() => {
						saveTimer = null;
						void saveCache(ctx, cache);
					}, 2000);
				}
			}).catch(() => {});
		});
		return () => {
			disposed = true;
			if (saveTimer !== null) clearTimeout(saveTimer);
			if (typeof dispose === "function") dispose();
		};
	}, "token-tide: session/event fold");

	// Fold live sessions that predate this plugin instance.
	ctx.effect(() => {
		let disposed = false;
		loadCache().then(async (cache) => {
			if (disposed) return;
			const sessions = ctx.get?.("sessions");
			if (sessions === void 0) return;
			let changed = false;
			for (const session of sessions.list()) {
				if (disposed) return;
				if (foldLiveSession(cache, session)) changed = true;
			}
			if (!disposed && changed) {
				cache.dirty = true;
				cache.usage = null;
				await saveCache(ctx, cache);
			}
		}).catch(() => {});
		return () => { disposed = true; };
	}, "token-tide: initial live fold");

	ctx.effect(() => ctx.webServer.register({
		kind: "exact",
		path: USAGE_PATH,
		handler: (req, res) => handleUsage(ctx, req, res)
	}), "token-tide: usage route");
}

export {
	apply,
	inject,
	name,
	Config,
	CACHE_VERSION,
	USAGE_PATH,
	SETTINGS_NAMESPACE
};
