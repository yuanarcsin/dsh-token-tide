/**
 * Pure token-usage folding. No Cordis or filesystem imports, so it can be
 * tested directly. A sample comes from assistant/chunk or assistant/message;
 * a repeat for the same (turn, step) replaces the previous sample. Active
 * time counts gaps up to five minutes, split at local midnight. Spend is a
 * fixed CNY reference estimate, never a bill.
 */

export const ACTIVE_GAP_MS = 5 * 60 * 1000;
export const MAX_ACTIVE_MS_PER_DAY = 24 * 60 * 60 * 1000;
export const REFERENCE_PRICES_CNY_PER_MILLION = Object.freeze({
	inputTokens: 2,
	outputTokens: 8,
	cacheReadTokens: 0.2,
	cacheWriteTokens: 2
});

/** Local-calendar YYYY-MM-DD key. */
export function dayKey(timeMs) {
	const date = new Date(timeMs);
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function zeroBuckets() {
	return { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
}

function bucketsOf(usage) {
	return {
		inputTokens: usage?.inputTokens ?? 0,
		outputTokens: usage?.outputTokens ?? 0,
		cacheReadTokens: usage?.cacheReadTokens ?? 0,
		cacheWriteTokens: usage?.cacheWriteTokens ?? 0
	};
}

export function totalTokens(buckets) {
	return buckets.inputTokens + buckets.outputTokens + buckets.cacheReadTokens + buckets.cacheWriteTokens;
}

export function cacheHitRate(buckets) {
	const input = buckets.inputTokens ?? 0;
	const cacheRead = buckets.cacheReadTokens ?? 0;
	const promptTokens = input + cacheRead + (buckets.cacheWriteTokens ?? 0);
	return promptTokens > 0 ? Math.round((cacheRead / promptTokens) * 1000) / 10 : null;
}

function roundCost(value) {
	return Math.round((value + Number.EPSILON) * 1e6) / 1e6;
}

/** Equivalent spend in CNY (before display-currency conversion). */
export function estimateCostCny(buckets, prices = REFERENCE_PRICES_CNY_PER_MILLION) {
	return (
		(buckets.inputTokens ?? 0) * prices.inputTokens +
		(buckets.outputTokens ?? 0) * prices.outputTokens +
		(buckets.cacheReadTokens ?? 0) * prices.cacheReadTokens +
		(buckets.cacheWriteTokens ?? 0) * prices.cacheWriteTokens
	) / 1_000_000;
}

function addInto(target, source) {
	target.inputTokens += source.inputTokens;
	target.outputTokens += source.outputTokens;
	target.cacheReadTokens += source.cacheReadTokens;
	target.cacheWriteTokens += source.cacheWriteTokens;
	return target;
}

function subtractFrom(target, source) {
	target.inputTokens -= source.inputTokens;
	target.outputTokens -= source.outputTokens;
	target.cacheReadTokens -= source.cacheReadTokens;
	target.cacheWriteTokens -= source.cacheWriteTokens;
	return target;
}

function sampleOf(event) {
	if (event.type === "assistant/chunk" && event.data?.chunk?.type === "usage") {
		return { key: `${event.data.turn}:${event.data.step}`, usage: event.data.chunk.usage };
	}
	if (event.type === "assistant/message" && event.data?.usage !== void 0) {
		return { key: `${event.data.turn}:${event.data.step}`, usage: event.data.usage };
	}
	return void 0;
}

function modelFrom(source) {
	if (source === void 0 || typeof source.model !== "string") return void 0;
	return `${typeof source.provider === "string" && source.provider.length > 0 ? source.provider : "unknown"}/${source.model}`;
}

/** Best model route carried by an event (assistant source, then request header). */
function modelOf(event) {
	return modelFrom(event.data?.message?.source) ?? modelFrom(event.data?.header?.config);
}

function entryOf(byDay, day) {
	let entry = byDay.get(day);
	if (entry === void 0) {
		entry = { totals: zeroBuckets(), models: new Map(), activeMs: 0 };
		byDay.set(day, entry);
	}
	return entry;
}

export function createUsageState() {
	return { days: new Map(), lastSample: null, currentModel: null, lastEventTime: null, consumed: 0, skipUntil: 0 };
}

function addActiveInterval(state, fromMs, toMs) {
	let cursor = fromMs;
	while (cursor < toMs) {
		const date = new Date(cursor);
		const nextMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
		const end = Math.min(toMs, nextMidnight);
		if (!(end > cursor)) break;
		entryOf(state.days, dayKey(cursor)).activeMs += end - cursor;
		cursor = end;
	}
}

/** Fold new events onto a session state in place. */
export function applyUsageDelta(state, events) {
	let last = state.lastSample;
	let currentModel = state.currentModel;
	let lastEventTime = typeof state.lastEventTime === "number" && Number.isFinite(state.lastEventTime) ? state.lastEventTime : null;
	for (const event of events) {
		const time = typeof event?.time === "number" && Number.isFinite(event.time) ? event.time : null;
		if (time !== null && (lastEventTime === null || time > lastEventTime)) {
			if (lastEventTime !== null && time - lastEventTime <= ACTIVE_GAP_MS) addActiveInterval(state, lastEventTime, time);
			lastEventTime = time;
		}
		if (event.type === "request/header") {
			const model = modelOf(event);
			if (model !== void 0) currentModel = model;
		}
		const sample = sampleOf(event);
		if (sample === void 0) continue;
		const buckets = bucketsOf(sample.usage);
		const model = modelOf(event) ?? currentModel ?? "unknown/unknown";
		const day = dayKey(event.time);
		const entry = entryOf(state.days, day);
		if (last !== null && last.key === sample.key) {
			const previous = state.days.get(last.day);
			if (previous !== void 0) {
				subtractFrom(previous.totals, last.buckets);
				const previousModel = previous.models.get(last.model);
				if (previousModel !== void 0) subtractFrom(previousModel, last.buckets);
			}
		}
		addInto(entry.totals, buckets);
		let modelBucket = entry.models.get(model);
		if (modelBucket === void 0) {
			modelBucket = zeroBuckets();
			entry.models.set(model, modelBucket);
		}
		addInto(modelBucket, buckets);
		last = { key: sample.key, day, model, buckets };
	}
	state.lastSample = last;
	state.currentModel = currentModel;
	state.lastEventTime = lastEventTime;
}

export function foldUsage(events) {
	const state = createUsageState();
	applyUsageDelta(state, events);
	return state.days;
}

export function mergeInto(byDay, sessionDays) {
	for (const [day, entry] of sessionDays) {
		const target = entryOf(byDay, day);
		addInto(target.totals, entry.totals);
		target.activeMs += Number.isFinite(entry.activeMs) ? entry.activeMs : 0;
		for (const [model, buckets] of entry.models) {
			let modelBucket = target.models.get(model);
			if (modelBucket === void 0) {
				modelBucket = zeroBuckets();
				target.models.set(model, modelBucket);
			}
			addInto(modelBucket, buckets);
		}
	}
}

/** Render the day map into the wire shape consumed by the browser. */
export function renderUsage(byDay, updatedAt) {
	let totalCost = 0;
	let totalActiveMs = 0;
	const days = [...byDay.entries()].map(([date, entry]) => {
		const models = [...entry.models.entries()].map(([model, buckets]) => ({
			model,
			...buckets,
			tokens: totalTokens(buckets),
			costCny: roundCost(estimateCostCny(buckets)),
			cacheHitRate: cacheHitRate(buckets)
		})).sort((a, b) => b.tokens - a.tokens);
		const costCny = roundCost(estimateCostCny(entry.totals));
		const activeMs = Math.min(MAX_ACTIVE_MS_PER_DAY, Math.max(0, Math.round(Number.isFinite(entry.activeMs) ? entry.activeMs : 0)));
		totalCost += costCny;
		totalActiveMs += activeMs;
		return {
			date,
			...entry.totals,
			tokens: totalTokens(entry.totals),
			costCny,
			activeMs,
			cacheHitRate: cacheHitRate(entry.totals),
			models
		};
	}).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
	return { days, total: days.reduce((sum, day) => sum + day.tokens, 0), totalCostCny: roundCost(totalCost), totalActiveMs, updatedAt };
}
