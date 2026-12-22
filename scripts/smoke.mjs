/**
 * Smoke test for dsh-token-tide — no browser, no harness needed.
 *
 *   node scripts/smoke.mjs
 *
 * Verifies:
 *   1. usage.js aggregation: per-day totals, replace-last-sample semantics,
 *      model attribution, renderUsage shape.
 *   2. client.js: the __ModuleLoader__ factory runs against real react and
 *      buildGrid/levelOf produce a sane 5-week GitHub-style grid.
 */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { EventEmitter } from "node:events";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
function check(name, condition, detail = "") {
	if (condition) {
		console.log(`  ok   ${name}`);
	} else {
		failures += 1;
		console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
	}
}

// ---------------------------------------------------------------- config.js
console.log("config.js");
const config = await import(pathToFileURL(join(root, "lib/config.js")).href);
const defaults = { colorScheme: "green", defaultView: "year", language: "auto", showOnHome: true, showInLeftSidebar: true, showInRightSidebar: true };
const defaultsJson = JSON.stringify(defaults);
check("default config shape", JSON.stringify(config.DEFAULT_CONFIG) === defaultsJson);
check("parseConfig(undefined) → defaults", JSON.stringify(config.parseConfig(undefined)) === defaultsJson);
check("parseConfig(null) → defaults", JSON.stringify(config.parseConfig(null)) === defaultsJson);
check("parseConfig({}) → defaults", JSON.stringify(config.parseConfig({})) === defaultsJson);
check("parseConfig({colorScheme:\"blue\"}) keeps other defaults", JSON.stringify(config.parseConfig({ colorScheme: "blue" })) === JSON.stringify({ ...defaults, colorScheme: "blue" }));
check("parseConfig full override", JSON.stringify(config.parseConfig({ colorScheme: "blue", defaultView: "month", language: "en", showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false })) === JSON.stringify({ colorScheme: "blue", defaultView: "month", language: "en", showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false }));
check("invalid fields fall back to defaults", JSON.stringify(config.parseConfig({ junk: 1 })) === defaultsJson);
// The 0.1.x display switch is retired: a stored `enabled` is ignored, never echoed back, and never places the UI.
check("legacy enabled:false is ignored", JSON.stringify(config.parseConfig({ enabled: false })) === defaultsJson);
check("legacy enabled:true is ignored", JSON.stringify(config.parseConfig({ enabled: true })) === defaultsJson);
check("unknown scheme preserved verbatim", JSON.stringify(config.parseConfig({ colorScheme: "rainbow" })) === JSON.stringify({ ...defaults, colorScheme: "rainbow" }));
check("blank scheme falls back to default", config.parseConfig({ colorScheme: "   " }).colorScheme === "green");
check("overlong scheme falls back to default", config.parseConfig({ colorScheme: "x".repeat(40) }).colorScheme === "green");
check("new scheme accepted by parseConfig", JSON.stringify(config.parseConfig({ colorScheme: "teal" })) === JSON.stringify({ ...defaults, colorScheme: "teal" }));
check("visibility switches accept false independently", (() => { const c = config.parseConfig({ showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false }); return c.showOnHome === false && c.showInLeftSidebar === false && c.showInRightSidebar === false; })());
check("non-boolean visibility falls back to true", (() => { const c = config.parseConfig({ showOnHome: "no", showInLeftSidebar: 0, showInRightSidebar: null }); return c.showOnHome === true && c.showInLeftSidebar === true && c.showInRightSidebar === true; })());
check("COLOR_SCHEMES lists all six schemes", JSON.stringify(config.COLOR_SCHEMES) === JSON.stringify(["green", "blue", "orange", "red", "purple", "teal"]));
// defaultView is bounded to the rendered modes (unlike colorScheme, which is
// only shape-bounded so newer palettes survive an older server).
check("VIEW_MODES lists year+month", JSON.stringify(config.VIEW_MODES) === JSON.stringify(["year", "month"]));
check("month defaultView accepted", config.parseConfig({ defaultView: "month" }).defaultView === "month");
check("padded defaultView accepted", config.parseConfig({ defaultView: " month " }).defaultView === "month");
check("unknown defaultView falls back to year", config.parseConfig({ defaultView: "week" }).defaultView === "year");
check("non-string defaultView falls back to year", config.parseConfig({ defaultView: 7 }).defaultView === "year");
check("LANGUAGE_MODES lists auto+zh+en", JSON.stringify(config.LANGUAGE_MODES) === JSON.stringify(["auto", "zh", "en"]));
check("plugin language accepts explicit Chinese, English, and auto", ["auto", "zh", "en"].every((language) => config.parseConfig({ language }).language === language) && config.parseConfig({ language: " zh " }).language === "zh");
check("unknown or non-string plugin language falls back to auto", config.parseConfig({ language: "fr" }).language === "auto" && config.parseConfig({ language: 1 }).language === "auto");

// ---------------------------------------------------------------- usage.js
console.log("usage.js");
const usage = await import(pathToFileURL(join(root, "lib/usage.js")).href);

const day1 = Date.UTC(2026, 7, 13, 10, 0, 0);
const day2 = Date.UTC(2026, 7, 14, 10, 0, 0);
const events = [
	// Two usage samples on the same (turn, step): the later one replaces.
	{ seq: 1, type: "request/header", time: day1, data: { header: { config: { provider: "deepseek-official", model: "deepseek-v4-flash" } } } },
	{ seq: 2, type: "assistant/chunk", time: day1, data: { turn: 1, step: 1, chunk: { type: "usage", usage: { inputTokens: 100, outputTokens: 50 } } } },
	{ seq: 3, type: "assistant/chunk", time: day2, data: { turn: 1, step: 1, chunk: { type: "usage", usage: { inputTokens: 200, outputTokens: 80 } } } },
	// Second turn on day2 with a message-carried usage sample (model from source).
	{ seq: 4, type: "assistant/message", time: day2, data: { turn: 2, step: 1, message: { source: { provider: "pi-ai", model: "custom/foo" } }, usage: { inputTokens: 30, outputTokens: 10, cacheReadTokens: 5 } } },
	// A non-usage event that must be ignored.
	{ seq: 5, type: "tool/call", time: day2, data: { callId: "c1", tool: "pwsh" } }
];

const byDay = new Map();
usage.mergeInto(byDay, usage.foldUsage(events));
check("two days recorded", byDay.size === 2, `got ${byDay.size}`);
const d1 = byDay.get("2026-08-13");
const d2 = byDay.get("2026-08-14");
check("day1 total = 0 (sample replaced, re-attributed to day2)", d1 !== void 0 && usage.totalTokens(d1.totals) === 0, JSON.stringify(d1?.totals));
check("day2 total = 200+80 + 30+10+5 = 325", d2 !== void 0 && usage.totalTokens(d2.totals) === 325, JSON.stringify(d2?.totals));
check("day1 model bucket deepseek-official/deepseek-v4-flash", d1?.models.get("deepseek-official/deepseek-v4-flash") !== void 0);
check("day2 model bucket pi-ai/custom/foo", d2?.models.get("pi-ai/custom/foo") !== void 0);
check("day1 lost its sample after replacement", d1?.totals.inputTokens === 0 && d1?.totals.outputTokens === 0);

const rendered = usage.renderUsage(byDay, 1234);
check("renderUsage shape", rendered.days.length === 2 && rendered.days[0].date === "2026-08-13" && rendered.days[0].tokens === 0);
check("renderUsage total = 325", rendered.total === 325, `got ${rendered.total}`);
check("renderUsage sorted ascending", rendered.days[0].date < rendered.days[1].date);
check("day model list desc by tokens", rendered.days[1].models[0].model === "deepseek-official/deepseek-v4-flash" && rendered.days[1].models[1].model === "pi-ai/custom/foo");

// Equivalent spend: uniform CNY-per-million reference table over four buckets.
const oneM = { inputTokens: 1_000_000, outputTokens: 1_000_000, cacheReadTokens: 1_000_000, cacheWriteTokens: 1_000_000 };
check("reference cost table = 2 + 8 + 0.2 + 2 = 12.2 CNY", Math.abs(usage.estimateCostCny(oneM) - 12.2) < 1e-9, String(usage.estimateCostCny(oneM)));
check("renderUsage carries cost and active time fields", rendered.days.every((day) => typeof day.costCny === "number" && typeof day.activeMs === "number") && typeof rendered.totalCostCny === "number" && typeof rendered.totalActiveMs === "number");
check("day2 cost = 230 input*2 + 90 output*8 + 5 cacheRead*0.2 per million", Math.abs(rendered.days[1].costCny - 0.001181) < 1e-9, String(rendered.days[1].costCny));
check("legacy night-gap sample has no active time", rendered.totalActiveMs === 0, String(rendered.totalActiveMs));

// Active time: adjacent events within five minutes count, longer idle gaps do
// not, a midnight-crossing interval is split by local day, and incremental
// slices preserve the boundary timestamp.
const t0 = new Date(2026, 11, 20, 23, 58, 0).getTime();
const durEvents = [t0, t0 + 60_000, t0 + 120_000, t0 + 240_000, t0 + 720_000, t0 + 780_000].map((time, index) => ({ seq: index, type: "tool/call", time, data: {} }));
const durState = usage.createUsageState();
usage.applyUsageDelta(durState, durEvents.slice(0, 3));
usage.applyUsageDelta(durState, durEvents.slice(3));
const durRender = usage.renderUsage(durState.days, 42);
const splitDay1 = durRender.days.find((day) => day.date === usage.dayKey(t0));
const splitDay2 = durRender.days.find((day) => day.date === usage.dayKey(t0 + 180_000));
check("active time counts two one-minute hops before midnight", splitDay1?.activeMs === 120_000, JSON.stringify(splitDay1));
check("active time splits midnight and ignores the eight-minute idle gap", splitDay2?.activeMs === 180_000, JSON.stringify(splitDay2));
check("total active time = five counted minutes", durRender.totalActiveMs === 300_000, String(durRender.totalActiveMs));
check("duration-only days are rendered with zero tokens", splitDay1?.tokens === 0 && splitDay2?.tokens === 0);
const cappedMs = usage.renderUsage(new Map([[usage.dayKey(t0), { totals: usage.zeroBuckets(), models: new Map(), activeMs: 40 * 3600 * 1000 }]]), 1).days[0].activeMs;
check("parallel-session active time is capped at 24 hours per day", cappedMs === usage.MAX_ACTIVE_MS_PER_DAY && usage.MAX_ACTIVE_MS_PER_DAY === 86_400_000, String(cappedMs));
const gapBoundary = usage.foldUsage([{ type: "x", time: t0 }, { type: "x", time: t0 + usage.ACTIVE_GAP_MS }]);
check("a gap equal to the five-minute threshold still counts across midnight", [...gapBoundary.values()].reduce((sum, day) => sum + day.activeMs, 0) === usage.ACTIVE_GAP_MS);
const resetDur = usage.createUsageState(); usage.applyUsageDelta(resetDur, durEvents.slice(0, 2)); resetDur.lastEventTime = null; resetDur.days = new Map();
usage.applyUsageDelta(resetDur, [{ type: "x", time: t0 + 10_000 }]);
check("a fresh fold slice with no prior timestamp adds no duration", [...resetDur.days.values()].every((day) => day.activeMs === 0));

// ---------------------------------------------------------------- client.js
console.log("client.js");
globalThis.window = {};
let loaded = null;
globalThis.window.__ModuleLoader__ = { load: (spec) => { loaded = spec; } };
// react may live in the DSH profiles dir (local dev on a host that still ships
// it in node_modules — 0.2.0 bundles React into the web frontend dist, so that
// junction is dangling there) or in this repo's node_modules (CI installs it).
// Try both so the smoke test runs anywhere.
const reactCandidates = [
	join(process.env.USERPROFILE ?? os.homedir(), ".dsh", "profiles", "node_modules", "react", "package.json"),
	join(root, "node_modules", "react", "package.json")
].filter(existsSync);
if (reactCandidates.length === 0) {
	console.error("react not found (looked in DSH profiles and repo node_modules); run: npm install --no-save --no-package-lock react@18.3.1 react-dom@18.3.1");
	process.exit(1);
}
const requireFromProfile = createRequire(pathToFileURL(reactCandidates[0]));
// Resolve an optional peer from ANY of the candidate trees: react may live in
// the DSH profiles dir while react-dom sits in the repo's node_modules (or the
// other way round), and the settings panel's portal needs react-dom.
const requireOptional = (name) => {
	const candidates = [
		...reactCandidates.map((entry) => join(dirname(entry), "..")),
		join(root, "node_modules")
	];
	for (const base of candidates) {
		try {
			return createRequire(pathToFileURL(join(base, "package.json")))(name);
		} catch { /* try the next tree */ }
	}
	return undefined;
};
const optionalReactDom = requireOptional("react-dom");
const fakeRequire = (name) => {
	if (name === "react") return requireFromProfile("react");
	if (name === "react/jsx-runtime") return requireFromProfile("react/jsx-runtime");
	if (name === "react-dom" && optionalReactDom !== undefined) return optionalReactDom;
	throw new Error(`unexpected require: ${name}`);
};
await import(pathToFileURL(join(root, "lib/client.js")).href);
check("module loader captured", loaded !== null && loaded.id === "@yuanarcsin/dsh-token-tide");
const exports = loaded.factory(fakeRequire);
check("factory exports buildGrid/levelOf", typeof exports.buildGrid === "function" && typeof exports.levelOf === "function");
check("apply/inject exported", typeof exports.apply === "function" && Array.isArray(exports.inject));
check("settings page exported", typeof exports.TokenTideSettings === "function");
check("cell tooltip exported", typeof exports.CellTooltip === "function");
check("per-day detail folded in one pass", (() => {
	const now = new Date(2026, 10, 23, 12, 0, 0).getTime();
	const days = [
		{ date: "2025-12-31", tokens: 10, costCny: 0.0001, activeMs: 1000, inputTokens: 4, outputTokens: 6, cacheReadTokens: 0, cacheWriteTokens: 0, models: [{ model: "m1", tokens: 10 }] },
		{ date: "2026-11-02", tokens: 30, costCny: 0.2, activeMs: 5000, inputTokens: 10, outputTokens: 20, cacheReadTokens: 0, cacheWriteTokens: 0, models: [{ model: "m2", tokens: 30 }] },
		{ date: "2026-11-23", tokens: 100, costCny: 0.8, activeMs: 9000, inputTokens: 40, outputTokens: 60, cacheReadTokens: 0, cacheWriteTokens: 0, models: [{ model: "m2", tokens: 70 }, { model: "m1", tokens: 30 }] }
	];
	const info = exports.buildDayDetails(days, now);
	const empty = exports.buildDayDetails(undefined, now);
	return info.minYear === 2025
		&& info.minMonth === "2025-12"
		&& info.totalTokens === 140
		&& Math.abs(info.totalCostCny - 1.0001) < 1e-9
		&& info.totalActiveMs === 15000
		&& info.activeDays === 3
		&& info.peakDay?.date === "2026-11-23"
		&& info.topModel?.name === "m2" && info.topModel.tokens === 100
		&& info.rollingGrid?.monthStarts.length === 12
		&& info.tokensByDay.get("2026-11-02") === 30
		&& info.details.get("2025-12-31").tokens === 10
		&& empty.peakDay === null && empty.topModel === null && empty.activeDays === 0 && empty.rollingGrid === null;
})());
check("tooltip model rows: sorted, junk dropped", (() => {
	const rows = exports.modelRows({ tokens: 50, models: [
		{ model: "small", tokens: 10 },
		{ model: "big", tokens: 40 },
		{ model: "", tokens: 99 },
		{ nope: true },
		null
	] });
	return rows.length === 2
		&& rows[0].name === "big"
		&& rows[0].tokens === 40
		&& rows[1].name === "small"
		&& rows[1].tokens === 10
		&& !Object.hasOwn(rows[0], "share");
})());
check("tooltip header carries the year and day", (() => {
	const label = exports.dateFullLabel("2026-11-23");
	return label.includes("2026") && label.includes("23");
})());
check("all six palettes: 5 cells, shared level-0 gray", (() => {
	const names = ["green", "blue", "orange", "red", "purple", "teal"];
	if (Object.keys(exports.COLOR_SCHEMES).length !== names.length) return false;
	const base = exports.COLOR_SCHEMES.green[0];
	for (const name of names) {
		const palette = exports.COLOR_SCHEMES[name];
		if (!Array.isArray(palette) || palette.length !== 5) return false;
		if (palette[0] !== base) return false;
	}
	return true;
})());
check("palettes are pairwise distinct", (() => {
	const names = Object.keys(exports.COLOR_SCHEMES);
	for (let i = 0; i < names.length; i += 1) {
		for (let j = i + 1; j < names.length; j += 1) {
			if (exports.COLOR_SCHEMES[names[i]].join() === exports.COLOR_SCHEMES[names[j]].join()) return false;
		}
	}
	return true;
})());
// ---- revised display formatting and rolling home backdrop ----------------
const zhProbe = (key) => ({ tokenUnit: "zh", tokenWan: "万", tokenYi: "亿", currency: "CNY" }[key] ?? key);
const enProbe = (key) => ({ tokenUnit: "compact", tokenWan: "wan", tokenYi: "yi", currency: "USD" }[key] ?? key);
check("Chinese token readouts use 亿 for cumulative usage", exports.fmtTokenCount(9_200_000_000, zhProbe) === "92 亿", exports.fmtTokenCount(9_200_000_000, zhProbe));
check("Chinese token readouts keep useful hundred-million decimals", exports.fmtTokenCount(591_000_000, zhProbe) === "5.91 亿" && exports.fmtTokenCount(111_000_000, zhProbe) === "1.11 亿", exports.fmtTokenCount(591_000_000, zhProbe) + " / " + exports.fmtTokenCount(111_000_000, zhProbe));
check("Chinese token readouts use 万 below one 亿 and exact digits below one 万", exports.fmtTokenCount(328_000, zhProbe) === "32.8 万" && exports.fmtTokenCount(99_000, zhProbe) === "9.9 万" && exports.fmtTokenCount(999, zhProbe) === "999", exports.fmtTokenCount(328_000, zhProbe) + " / " + exports.fmtTokenCount(99_000, zhProbe));
check("English token readouts remain compact", exports.fmtTokenCount(9_200_000_000, enProbe) === "9.2b" && exports.fmtTokenCount(111_000_000, enProbe) === "111m");
check("equivalent spend stays in CNY for Chinese", exports.fmtCost(12.2, zhProbe) === "¥12.20" && exports.fmtCostCompact(365.8, zhProbe) === "¥365.8");
check("equivalent spend converts to USD for English", exports.CNY_PER_USD === 7.2 && exports.fmtCost(12.2, enProbe) === "$1.69" && exports.fmtCostCompact(365.8, enProbe) === "$50.81", exports.fmtCost(12.2, enProbe) + " / " + exports.fmtCostCompact(365.8, enProbe));
check("zero spend keeps the active currency symbol", exports.fmtCost(0, zhProbe) === "¥0.00" && exports.fmtCost(0, enProbe) === "$0.00");
const srcClient = readFileSync(join(root, "lib/client.js"), "utf8");
check("display helpers strip provider prefixes only", exports.shortModelName("deepseek-account/deepseek-flash") === "deepseek-flash" && exports.shortModelName("gmi-cloud/MiniMaxAI/MiniMax-M3") === "MiniMaxAI/MiniMax-M3" && exports.shortModelName("bare-model") === "bare-model");
check("client UI contains no approximation signs or 约-numeric wording", !srcClient.includes("≈") && !srcClient.includes("tipApprox") && !/约\s*[0-9¥]/.test(srcClient));

// Rolling hero: twelve full natural months ending at the latest month with
// usage. The old home compaction now belongs only to the right-sidebar compact
// year view; the home must never trim months or anchor to January.
const rollingNow = new Date(2026, 11, 20, 12, 0, 0).getTime();
const rollingSparse = new Map([["2026-03-05", 100], ["2026-11-20", 200]]);
check("latest usage month ignores empty later days", exports.latestUsageMonth(rollingSparse) === "2026-11" && exports.latestUsageMonth(new Map([["2026-03-01", 0], ["2026-03-02", 5]])) === "2026-03" && exports.latestUsageMonth(new Map()) === null);
const rolling = exports.buildRollingYearGrid(rollingSparse, rollingNow, "2026-11");
check("rolling home spans twelve natural months ending at the latest used month", rolling?.monthStarts.length === 12 && rolling.monthStarts[0].month === "2025-12" && rolling.monthStarts[6].month === "2026-06" && rolling.monthStarts[11].month === "2026-11", rolling?.monthStarts.map((entry) => entry.month).join(","));
check("rolling home carries the full year's days, not just active weeks", (() => { const filled = rolling.columns.flatMap((column) => column.cells.filter((cell) => cell !== null)); return filled.length === 365 && filled[0].key === "2025-12-01" && filled.at(-1).key === "2026-11-30" && filled.some((cell) => cell.key === "2026-03-05" && cell.tokens === 100) && filled.some((cell) => cell.key === "2026-11-20" && cell.tokens === 200); })(), String(rolling?.columns.flatMap((column) => column.cells.filter((cell) => cell !== null)).length));
check("rolling home keeps blank months inside the annual range", rolling.columns.filter((column) => column.cells.some((cell) => cell !== null && cell.key.startsWith("2026-01"))).length >= 4);
check("rolling home crosses a calendar-year boundary when needed", exports.latestUsageMonth(new Map([["2027-03-10", 1]])) === "2027-03" && exports.buildRollingYearGrid(new Map(), rollingNow, "2026-09").monthStarts[0].month === "2025-10");
check("rolling home ending in December is Jan..Dec of that year", exports.buildRollingYearGrid(new Map(), rollingNow, "2026-12").monthStarts.map((entry) => entry.month).join(",") === "2026-01,2026-02,2026-03,2026-04,2026-05,2026-06,2026-07,2026-08,2026-09,2026-10,2026-11,2026-12");
check("rolling home rejects malformed endpoints", exports.buildRollingYearGrid(new Map(), rollingNow, "nope") === null && exports.buildRollingYearGrid(new Map(), rollingNow, "2026-13") === null);
const optionalServer = requireOptional("react-dom/server");
if (optionalServer !== undefined) {
	const html = optionalServer.renderToStaticMarkup(requireFromProfile("react").createElement(exports.RollingYearBackdrop, { grid: rolling, palette: exports.COLOR_SCHEMES.orange }));
	check("home backdrop is a decorative aria-hidden SVG", html.startsWith("<svg") && html.includes('aria-hidden="true"') && html.includes('class="thm_backdrop"') && !html.includes("tabindex") && !html.includes("data-day") && !html.includes('role="img"') && !html.includes("<title") && !html.includes("title="));
	check("home backdrop paints twelve month labels and only in-range day rects", (html.match(/class="thm_bgMonth"/g) ?? []).length === 12 && (html.match(/<rect /g) ?? []).length === 365 && (html.match(/class="thm_bgWeekday"/g) ?? []).length === 7);
	check("home backdrop uses the selected palette", html.includes('fill="' + exports.COLOR_SCHEMES.orange[exports.levelOf(100)] + '"') && html.includes('fill="' + exports.COLOR_SCHEMES.orange[exports.levelOf(200)] + '"'));
	check("home backdrop receives the live locale so memoized month labels refresh", srcClient.includes("RollingYearBackdrop({ grid, palette, locale: localeProp })") && srcClient.includes("jsx(RollingYearBackdrop, { grid, palette, locale })"));
} else {
	check("react-dom/server available for backdrop markup test", false);
}

// ---- createConfigStore (settings-scope backed) -------------------------
function createMockScope(initial) {
	const listeners = new Set();
	let snapshot = initial;
	return {
		getSnapshot: () => snapshot,
		subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
		set: async (field, value) => {
			snapshot = { ...snapshot, value: { ...(snapshot.value ?? {}), [field]: value } };
			for (const l of listeners) l();
		},
		publish: (next) => { snapshot = next; for (const l of listeners) l(); }
	};
}
const mock = createMockScope({ status: "loading", value: void 0, writable: false, mode: "host" });
const store = exports.createConfigStore(mock);
check("store loading → defaults", store.getSnapshot().colorScheme === "green" && store.getSnapshot().defaultView === "year" && store.getSnapshot().language === "auto" && store.getSnapshot().showOnHome === true && store.getSnapshot().showInLeftSidebar === true && store.getSnapshot().showInRightSidebar === true, JSON.stringify(store.getSnapshot()));
mock.publish({ status: "ready", value: { enabled: false, colorScheme: "purple", defaultView: "month" }, writable: true, mode: "host" });
check("store ready → resolved values", store.getSnapshot().colorScheme === "purple" && store.getSnapshot().defaultView === "month" && store.getSnapshot().language === "auto" && store.getSnapshot().showOnHome === true, JSON.stringify(store.getSnapshot()));
mock.publish({ status: "ready", value: { colorScheme: "teal", showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false }, writable: true, mode: "host" });
check("store ready → independent placement flags", store.getSnapshot().showOnHome === false && store.getSnapshot().showInLeftSidebar === false && store.getSnapshot().showInRightSidebar === false, JSON.stringify(store.getSnapshot()));
// The retired display switch is not part of the snapshot any more, so no
// renderer can gate on it.
check("store snapshot has no enabled flag", !Object.hasOwn(store.getSnapshot(), "enabled"), JSON.stringify(store.getSnapshot()));
mock.publish({ status: "unavailable", value: void 0, writable: false, mode: "host" });
check("store unavailable → defaults", store.getSnapshot().colorScheme === "green" && store.getSnapshot().defaultView === "year" && store.getSnapshot().language === "auto", JSON.stringify(store.getSnapshot()));
mock.publish({ status: "ready", value: { enabled: true, colorScheme: "green", defaultView: "year" }, writable: true, mode: "host" });
await store.set({ enabled: false });
check("store ignores a legacy enabled write", mock.getSnapshot().value.enabled !== false);
await store.set({ colorScheme: "blue" });
check("store set writes scheme through the scope", mock.getSnapshot().value.colorScheme === "blue");
await store.set({ colorScheme: "   " });
check("blank scheme sanitized to default", mock.getSnapshot().value.colorScheme === "green");
await store.set({ defaultView: "month" });
check("store set writes the default view through the scope", mock.getSnapshot().value.defaultView === "month");
await store.set({ defaultView: "week" });
check("unknown view sanitized to year", mock.getSnapshot().value.defaultView === "year");
mock.publish({ status: "ready", value: { enabled: true, colorScheme: "green", defaultView: "week" }, writable: true, mode: "host" });
check("unknown view from the wire → year fallback", store.getSnapshot().defaultView === "year" && store.getSnapshot().language === "auto", JSON.stringify(store.getSnapshot()));
await store.set({ language: "en" });
check("store set writes plugin language through the scope", mock.getSnapshot().value.language === "en" && store.getSnapshot().language === "en", JSON.stringify(store.getSnapshot()));
await store.set({ language: "zh" });
check("store switches explicit plugin language back to Chinese", mock.getSnapshot().value.language === "zh" && store.getSnapshot().language === "zh");
await store.set({ language: "fr" });
check("unknown plugin language sanitized to auto", mock.getSnapshot().value.language === "auto" && store.getSnapshot().language === "auto");
await store.set({ language: "en" });
mock.publish({ status: "ready", value: { colorScheme: "green", defaultView: "year", showOnHome: true, showInLeftSidebar: true, showInRightSidebar: true }, writable: true, mode: "host" });
await store.set({ showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false });
check("store writes all three visibility flags through the scope", mock.getSnapshot().value.showOnHome === false && mock.getSnapshot().value.showInLeftSidebar === false && mock.getSnapshot().value.showInRightSidebar === false, JSON.stringify(mock.getSnapshot().value));
check("store snapshot reflects the confirmed false flags", store.getSnapshot().showOnHome === false && store.getSnapshot().showInLeftSidebar === false && store.getSnapshot().showInRightSidebar === false, JSON.stringify(store.getSnapshot()));
await store.set({ showOnHome: true, showInLeftSidebar: "yes" });
check("store accepts true and bounds invalid visibility to default", mock.getSnapshot().value.showOnHome === true && mock.getSnapshot().value.showInLeftSidebar === true, JSON.stringify(mock.getSnapshot().value));
store.dispose();

// Absolute color thresholds (per-day tokens).
check("levelOf absolute buckets", exports.levelOf(0) === 0 && exports.levelOf(5e5) === 1 && exports.levelOf(5e6) === 2 && exports.levelOf(61e6) === 3 && exports.levelOf(2e8) === 4, `got ${exports.levelOf(61e6)}`);

// buildGrid over the current calendar year (Jan 1 – Dec 31).
const now = new Date();
const dayMap = new Map();
for (let i = 0; i < 365; i += 1) {
	const d = new Date(now.getTime() - i * 86400000);
	const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
	dayMap.set(key, i % 5 === 0 ? 0 : (i + 1) * 1000000);
}
const grid = exports.buildGrid(dayMap, now.getTime());
const yearDays = (new Date(now.getFullYear(), 11, 31).getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 86400000 + 1;
check("year grid has 52..54 columns", grid.columns.length >= 52 && grid.columns.length <= 54, `got ${grid.columns.length}`);
check("every column has 7 cells", grid.columns.every((column) => column.cells.length === 7));
const filled = grid.columns.flatMap((column) => column.cells.filter((cell) => cell !== null));
check(`filled cells = ${yearDays} (calendar year)`, filled.length === yearDays, `got ${filled.length}`);
check("all 12 months present in month labels", grid.monthStarts.length === 12, `got ${grid.monthStarts.length}: ${grid.monthStarts.map((e) => e.month).join(",")}`);
const yearStr = String(now.getFullYear());
check("months run Jan..Dec", grid.monthStarts[0].month === `${yearStr}-01` && grid.monthStarts[11].month === `${yearStr}-12`);
// Month-label boundaries must align with column boundaries: with a 16px row
// label column and 12px per column (10px cell + 2px gap), label i must start
// at 16 + 12 * columnIndex — no cumulative drift (a 2px-short box per month
// would drift left by 2px × months).
check("month labels align with columns", (() => {
	let cumulative = 0;
	for (let i = 0; i < grid.monthStarts.length; i += 1) {
		const entry = grid.monthStarts[i];
		if (cumulative !== 12 * entry.index) return false;
		const span = i + 1 < grid.monthStarts.length ? grid.monthStarts[i + 1].index - entry.index : grid.columns.length - entry.index;
		cumulative += span * 12;
	}
	return cumulative === 12 * grid.columns.length;
})());
check("levels within 0..4", filled.every((cell) => cell.level >= 0 && cell.level <= 4));
check("level monotonic with tokens", (() => {
	const nonzero = filled.filter((cell) => cell.tokens > 0).map((cell) => cell.level);
	const tokens = filled.filter((cell) => cell.tokens > 0).map((cell) => cell.tokens);
	for (let i = 1; i < tokens.length; i += 1) {
		if (tokens[i] > tokens[i - 1] && nonzero[i] < nonzero[i - 1]) return false;
	}
	return true;
})());
check("zero days level 0", filled.filter((cell) => cell.tokens === 0).every((cell) => cell.level === 0));
check("today present in grid", filled.some((cell) => cell.key === `${yearStr}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`));

// Quiet-hero compaction: trim completely empty weeks at both ends, but keep
// real calendar spacing for any zero-usage months inside the active span.
const compactNow = new Date(2026, 11, 20, 12, 0, 0).getTime();
const sparse = new Map([["2026-03-05", 100], ["2026-11-20", 200]]);
const sparseFull = exports.buildGrid(sparse, compactNow, 2026);
const compact = exports.compactYearGrid(sparseFull);
check("compact grid drops leading and trailing blank weeks", compact !== null && compact.trimmedStart > 0 && compact.trimmedEnd > 0 && compact.columns.length < sparseFull.columns.length, JSON.stringify({ trimmedStart: compact?.trimmedStart, trimmedEnd: compact?.trimmedEnd, cols: compact?.columns.length }));
check("compact grid starts and ends on weeks with data", compact?.columns[0].cells.some((cell) => cell?.tokens === 100) && compact?.columns.at(-1).cells.some((cell) => cell?.tokens === 200));
check("compact grid keeps zero months inside the active span", compact?.monthStarts[0].month === "2026-03" && compact?.monthStarts.at(-1).month === "2026-11" && compact?.monthStarts.length === 9, compact?.monthStarts.map((entry) => entry.month).join(","));
check("compact grid monthStarts are rebased", compact?.monthStarts[0].index === 0);
check("compact grid returns null when nothing was used", exports.compactYearGrid(exports.buildGrid(new Map(), compactNow, 2026)) === null);

// Explicit year parameter: a past year with no data renders the full
// calendar as empty level-0 cells with Jan..Dec labels for THAT year.
const pastYear = now.getFullYear() - 3;
const pastGrid = exports.buildGrid(new Map(), now.getTime(), pastYear);
const pastDays = (new Date(pastYear, 11, 31).getTime() - new Date(pastYear, 0, 1).getTime()) / 86400000 + 1;
const pastFilled = pastGrid.columns.flatMap((column) => column.cells.filter((cell) => cell !== null));
check(`past-year grid filled = ${pastDays} days`, pastFilled.length === pastDays, `got ${pastFilled.length}`);
check("past-year cells all level 0", pastFilled.every((cell) => cell.level === 0));
check("past-year months Jan..Dec of that year", pastGrid.monthStarts.length === 12 && pastGrid.monthStarts[0].month === `${pastYear}-01` && pastGrid.monthStarts[11].month === `${pastYear}-12`);

// buildMonthGrid: the ‹年/月› toggle's month view. Monday-first weeks, one
// row per week the month spans (5 or 6), hard boundaries (leading/trailing
// cells null so they never paint), day numbers for the calendar face.
check("buildMonthGrid/月 label exported", typeof exports.buildMonthGrid === "function" && typeof exports.monthLabelFull === "function" && typeof exports.shiftMonthKey === "function");
const monthGrid = exports.buildMonthGrid(dayMap, now.getTime());
const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
check("month grid targets the current month", monthGrid.month === monthPrefix, `got ${monthGrid.month}`);
check("month grid has 5..6 weeks of 7 cells", monthGrid.weeks.length >= 5 && monthGrid.weeks.length <= 6 && monthGrid.weeks.every((week) => week.length === 7), `got ${monthGrid.weeks.length} weeks`);
const monthCells = monthGrid.weeks.flat().filter((cell) => cell !== null);
const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
check(`month grid filled cells = ${daysInMonth}`, monthCells.length === daysInMonth, `got ${monthCells.length}`);
check("month cells all belong to the month", monthCells.every((cell) => cell.key.startsWith(monthPrefix)));
check("month cells carry a day number", monthCells.every((cell) => cell.day >= 1 && cell.day <= daysInMonth));
check("month grid day numbers run 1..N in order", monthCells.map((cell) => cell.day).join(",") === Array.from({ length: daysInMonth }, (_, i) => i + 1).join(","));
// Monday-first: a cell's COLUMN within its week must be (getDay()+6)%7, so
// Monday sits in the first column and Sunday in the last.
check("month grid columns are Mon-first", (() => {
	const first = monthCells[0];
	const firstColumn = monthGrid.weeks[0].indexOf(first);
	if (firstColumn !== (new Date(first.key + "T00:00:00").getDay() + 6) % 7) return false;
	return monthGrid.weeks.every((week) => week.every((cell, column) => cell === null || (new Date(cell.key + "T00:00:00").getDay() + 6) % 7 === column));
})());
check("month grid leading days before the 1st are null", (() => {
	const firstIndex = monthGrid.weeks[0].findIndex((cell) => cell !== null);
	return monthGrid.weeks[0].slice(0, firstIndex).every((cell) => cell === null);
})());
check("month grid trailing days after the last are null", (() => {
	const lastWeek = monthGrid.weeks[monthGrid.weeks.length - 1];
	const lastIndex = lastWeek.map((cell) => cell !== null).lastIndexOf(true);
	return lastWeek.slice(lastIndex + 1).every((cell) => cell === null);
})());
check("month grid levels within 0..4 and match levelOf", monthCells.every((cell) => cell.level === exports.levelOf(cell.tokens)));
// Days after today render as empty level-0 cells (today itself keeps data).
const future = monthCells.filter((cell) => cell.key > `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
check("future month days are empty level 0", future.every((cell) => cell.level === 0 && cell.tokens === 0));
const explicitMonth = exports.buildMonthGrid(dayMap, now.getTime(), "2026-02");
check("explicit month honoured", explicitMonth.month === "2026-02");
check("February 2026 spans 4 week rows + padding", explicitMonth.weeks.length === 5, `got ${explicitMonth.weeks.length}`);
check("February 2026 has 28 filled cells", explicitMonth.weeks.flat().filter((cell) => cell !== null).length === 28);
const emptyMonth = exports.buildMonthGrid(new Map(), now.getTime(), "1999-12");
check("month with no data fills the calendar at level 0", emptyMonth.weeks.flat().filter((cell) => cell !== null).length === 31 && emptyMonth.weeks.flat().filter((cell) => cell !== null).every((cell) => cell.level === 0));
// Month cursor arithmetic across year boundaries.
check("shiftMonthKey steps months", exports.shiftMonthKey("2026-08", -1) === "2026-07" && exports.shiftMonthKey("2026-08", 1) === "2026-09");
check("shiftMonthKey crosses years", exports.shiftMonthKey("2026-01", -1) === "2025-12" && exports.shiftMonthKey("2026-12", 1) === "2027-01");
check("shiftMonthKey is a no-op on junk", exports.shiftMonthKey("nope", 1) === "nope");
// Display labels: zh uses "2026年8月", en uses "Aug 2026". The locale probe
// reads `navigator.languages`, so drive both explicitly — CI runs an English
// locale, where the zh-shaped template used to leak a "年" into the en label.
const withNavigator = (languages, run) => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, "navigator");
	// Node exposes `navigator` as a getter-only global, so replace the whole
	// property descriptor rather than assigning to it.
	Object.defineProperty(globalThis, "navigator", {
		configurable: true,
		writable: true,
		value: { languages, language: languages[0] }
	});
	try {
		return run();
	} finally {
		if (previous === void 0) delete globalThis.navigator;
		else Object.defineProperty(globalThis, "navigator", previous);
	}
};
const zhLabels = withNavigator(["zh-CN"], () => ({ month: exports.monthLabelFull("2026-08"), date: exports.dateLabel("2026-08-13") }));
const enLabels = withNavigator(["en-US"], () => ({ month: exports.monthLabelFull("2026-08"), date: exports.dateLabel("2026-08-13") }));
check("monthLabelFull zh = 2026年8月", zhLabels.month === "2026年8月", zhLabels.month);
check("monthLabelFull en = Aug 2026", enLabels.month === "Aug 2026", enLabels.month);
check("dateLabel zh = 8月13日", zhLabels.date === "8月13日", zhLabels.date);
check("dateLabel en = Aug 13", enLabels.date === "Aug 13", enLabels.date);

// ---- client apply(): slot registrations and live placement switches --------
console.log("client apply()");
const activeSlots = [];
const injectedSlots = [];
const requestedForms = [];
const activeRightbarTabs = [];
const closedRightbarTabs = [];
const localeRegistrations = new Map();
const localeListeners = new Set();
let hostLocale = "zh";
let localeRevision = 0;
const localeSnapshot = () => ({ active: hostLocale, locales: [{ id: "zh", label: "中文", fallback: "en" }, { id: "en", label: "English" }], revision: localeRevision });
const publishLocale = () => { localeRevision += 1; for (const listener of [...localeListeners]) listener(); };
const setHostLocale = (next) => { hostLocale = next; publishLocale(); };
const formScope = createMockScope({ status: "ready", value: { colorScheme: "green", defaultView: "year", language: "auto", showOnHome: true, showInLeftSidebar: true, showInRightSidebar: true }, writable: true, mode: "host" });
const openRightTabs = [];
const applyContext = {
	configForms: {
		get: (entryId) => {
			requestedForms.push(entryId);
			return formScope;
		}
	},
	locale: {
		getLocale: localeSnapshot,
		getSnapshot: localeSnapshot,
		subscribe: (listener) => { localeListeners.add(listener); return () => localeListeners.delete(listener); },
		register: (ns, dictionaries) => {
			if (localeRegistrations.has(ns)) throw new Error("locale namespace already registered: " + ns);
			localeRegistrations.set(ns, dictionaries);
			publishLocale();
			return () => { if (localeRegistrations.get(ns) === dictionaries) { localeRegistrations.delete(ns); publishLocale(); } };
		},
		bind: (ns) => (key) => localeRegistrations.get(ns)?.[hostLocale]?.[key] ?? localeRegistrations.get(ns)?.en?.[key] ?? key
	},
	slots: {
		inject: (name, callback) => { injectedSlots.push(name); return callback(); },
		register: (options) => { activeSlots.push(options); return () => { const at = activeSlots.indexOf(options); if (at >= 0) activeSlots.splice(at, 1); }; }
	},
	sidebarRightTabs: {
		register: (definition) => { activeRightbarTabs.push(definition); return () => { const at = activeRightbarTabs.indexOf(definition); if (at >= 0) activeRightbarTabs.splice(at, 1); }; }
	},
	sidebarRight: {
		openTabs: { getSnapshot: () => openRightTabs },
		closeIn: (sessionId, tabId) => { closedRightbarTabs.push([sessionId, tabId]); const at = openRightTabs.findIndex((tab) => tab.sessionId === sessionId && tab.tabId === tabId); if (at >= 0) openRightTabs.splice(at, 1); }
	},
	effect: (fn) => {
		const dispose = fn();
		let finished = false;
		const wrapped = () => {
			if (finished) return;
			finished = true;
			if (typeof dispose === "function") dispose();
		};
		ctxDisposers.push(wrapped);
		return wrapped;
	}
};
const ctxDisposers = [];
exports.apply(applyContext);
const bySlot = (name) => activeSlots.filter((options) => options.name === name);
check("config form keyed by the profile entry id", requestedForms.length === 1 && requestedForms[0] === "token-tide", JSON.stringify(requestedForms));
check("client injects slots, locale, config form and right-sidebar services", JSON.stringify(exports.inject) === JSON.stringify(["slots", "locale", "configForms", "sidebarRight", "sidebarRightTabs"]), JSON.stringify(exports.inject));
check("locale registers the effective Chinese dictionaries while auto follows a Chinese DSH locale", localeRegistrations.get("tokenTide")?.zh?.title === "词潮" && localeRegistrations.get("tokenTide")?.en?.title === "词潮" && localeRegistrations.get("tokenTide")?.zh?.tokenUnit === "zh");
check("input dock registers exactly one hero component", bySlot("conversation.input.dock").length === 1 && bySlot("conversation.input.dock")[0].id === "token-tide" && bySlot("conversation.input.dock")[0].locale === "tokenTide" && bySlot("conversation.input.dock")[0].order === 10, JSON.stringify(bySlot("conversation.input.dock")));
check("conversation.view registers the always-available Token Tide tab", bySlot("conversation.view").length === 1 && bySlot("conversation.view")[0].id === "token-tide" && bySlot("conversation.view")[0].label() === "词潮" && typeof bySlot("conversation.view")[0].order === "number", JSON.stringify(bySlot("conversation.view")));
check("settings.section registers Token Tide as a real section", bySlot("settings.section").length === 1 && bySlot("settings.section")[0].id === "token-tide" && bySlot("settings.section")[0].label() === "词潮" && bySlot("settings.section")[0].inject().surface === "section", JSON.stringify(bySlot("settings.section")));
check("settings.section.icon uses the same section id", bySlot("settings.section.icon").length === 1 && bySlot("settings.section.icon")[0].id === "token-tide");
check("legacy settings.plugin.item is not claimed", bySlot("settings.plugin.item").length === 0);
check("left sidebar row and main page register as a pair", bySlot("sidebar.panellist").length === 1 && bySlot("sidebar.panellist")[0].id === "token-tide" && bySlot("main").length === 1 && bySlot("main")[0].key === "token-tide", JSON.stringify({ sidebar: bySlot("sidebar.panellist"), main: bySlot("main") }));
check("right-sidebar tab type has a guide card and body registration", activeRightbarTabs.length === 1 && activeRightbarTabs[0].kind === "token-tide" && activeRightbarTabs[0].guide?.[0]?.title() === "词潮" && typeof activeRightbarTabs[0].guide[0].icon === "function" && bySlot("sidebar.right.pane.tab").length === 1 && bySlot("sidebar.right.pane.tab")[0].key === activeRightbarTabs[0].id, JSON.stringify({ tab: activeRightbarTabs[0], bodies: bySlot("sidebar.right.pane.tab") }));

// ---- plugin language: explicit override or follow DSH General → Language ----
console.log("client language switching");
const boundTide = applyContext.locale.bind("tokenTide");
check("auto starts in the active DSH Chinese locale with Chinese units", localeRegistrations.get("tokenTide")?.zh?.title === "词潮" && bySlot("conversation.view")[0].label() === "词潮" && exports.dateLabel("2026-08-13") === "8月13日" && exports.fmtTokenCount(9_200_000_000, boundTide) === "92 亿", JSON.stringify({ label: bySlot("conversation.view")[0].label(), date: exports.dateLabel("2026-08-13"), amount: exports.fmtTokenCount(9_200_000_000, boundTide) }));
let observedEnDictionary = null;
setHostLocale("en");
observedEnDictionary = localeRegistrations.get("tokenTide")?.en;
check("auto follows a DSH General switch to English: labels, dates, and units all change", bySlot("conversation.view")[0].label() === "Token Tide" && bySlot("settings.section")[0].label() === "Token Tide" && exports.dateLabel("2026-08-13") === "Aug 13" && exports.dateFullLabel("2026-09-13") === "Sep 13, 2026" && exports.fmtTokenCount(9_200_000_000, boundTide) === "9.2b" && exports.fmtTokenCount(111_000_000, boundTide) === "111m", JSON.stringify({ label: bySlot("conversation.view")[0].label(), date: exports.dateLabel("2026-08-13"), big: exports.fmtTokenCount(9_200_000_000, boundTide), small: exports.fmtTokenCount(111_000_000, boundTide) }));
check("English interface switches equivalent spend to USD", observedEnDictionary?.currency === "USD" && observedEnDictionary?.equivalentSpendHint.includes("USD") && exports.fmtCost(12.2, boundTide) === "$1.69" && exports.fmtCostCompact(365.8, boundTide) === "$50.81", exports.fmtCost(12.2, boundTide) + " / " + exports.fmtCostCompact(365.8, boundTide));
setHostLocale("zh");
check("auto follows DSH General back to Chinese: units return to 亿/万 and CNY", bySlot("settings.section")[0].label() === "词潮" && exports.dateLabel("2026-08-13") === "8月13日" && exports.fmtTokenCount(9_200_000_000, boundTide) === "92 亿" && exports.fmtTokenCount(328_000, boundTide) === "32.8 万" && exports.fmtCost(12.2, boundTide) === "¥12.20");
await formScope.set("language", "en");
check("explicit English overrides a Chinese DSH locale for labels, dates, and units", bySlot("conversation.view")[0].label() === "Token Tide" && bySlot("sidebar.panellist")[0].label() === "Token Tide" && activeRightbarTabs[0].guide[0].title() === "Token Tide" && exports.dateLabel("2026-08-13") === "Aug 13" && exports.fmtTokenCount(9_200_000_000, boundTide) === "9.2b", JSON.stringify({ tab: bySlot("conversation.view")[0].label(), guide: activeRightbarTabs[0].guide[0].title(), amount: exports.fmtTokenCount(9_200_000_000, boundTide) }));
setHostLocale("en");
check("explicit English remains English when system locale also changes", bySlot("conversation.view")[0].label() === "Token Tide" && exports.fmtTokenCount(591_000_000, boundTide) === "591m");
await formScope.set("language", "zh");
check("explicit Chinese overrides an English DSH locale and restores 亿/万 units", bySlot("conversation.view")[0].label() === "词潮" && activeRightbarTabs[0].guide[0].title() === "词潮" && exports.dateLabel("2026-08-13") === "8月13日" && exports.fmtTokenCount(9_200_000_000, boundTide) === "92 亿" && exports.fmtTokenCount(591_000_000, boundTide) === "5.91 亿", JSON.stringify({ tab: bySlot("conversation.view")[0].label(), amount: exports.fmtTokenCount(591_000_000, boundTide) }));
await formScope.set("language", "auto");
check("returning to follow-system immediately adopts the current English DSH locale", bySlot("conversation.view")[0].label() === "Token Tide" && exports.dateLabel("2026-08-13") === "Aug 13" && exports.fmtTokenCount(591_000_000, boundTide) === "591m");
setHostLocale("zh");
await formScope.set("language", "auto");
check("auto ends synchronized with the Chinese DSH locale before placement tests", bySlot("conversation.view")[0].label() === "词潮" && exports.fmtTokenCount(9_200_000_000, boundTide) === "92 亿" && localeRegistrations.get("tokenTide")?.zh?.title === "词潮" && localeRegistrations.get("tokenTide")?.en?.title === "词潮");

// ---- metric placement: top volume/time row vs bottom primary-only row ------
const statsAt = srcClient.indexOf("const stats = [");
const statsBlock = srcClient.slice(statsAt, srcClient.indexOf('content.push(jsx("section", {', statsAt));
const statsKeys = [...statsBlock.matchAll(/\{ key: "([^"]+)"/g)].map((m) => m[1]);
const insightsAt = srcClient.indexOf("const insights = [");
const insightsBlock = srcClient.slice(insightsAt, srcClient.indexOf('content.push(jsx("section", {', insightsAt));
const insightKeys = [...insightsBlock.matchAll(/\{ key: "([^"]+)"/g)].map((m) => m[1]);
check("top row order is equivalent spend → total tokens → daily average → active time", JSON.stringify(statsKeys) === JSON.stringify(["spend", "tokens", "average", "time"]), JSON.stringify(statsKeys));
check("bottom row order is peak day → active days → top model", JSON.stringify(insightKeys) === JSON.stringify(["peak", "activeDays", "model"]), JSON.stringify(insightKeys));
const registeredZh = localeRegistrations.get("tokenTide")?.zh ?? {};
check("daily average is a plain value with no hint or tokens suffix, matching the other top cards", statsBlock.includes('{ key: "average", label: dict("dailyAverage"), value: fmtTokenCount(average, dict), title: fmt(average), accent: false }') && !statsBlock.includes("hint:") && !statsBlock.includes('fmtTokenCount(average, dict) + " tokens"') && !statsBlock.includes("activeDaysHint") && !srcClient.includes("dailyAverageHint") && !srcClient.includes("thm_statHint"), statsBlock.slice(-750));
check("active days is a primary-only bottom item with no hint/detail or leftover dictionary key", insightsBlock.includes('{ key: "activeDays", label: dict("activeDaysLabel"), value: String(dayInfo.activeDays) }') && !insightsBlock.includes("hint:") && !insightsBlock.includes("detail:") && !srcClient.includes("activeDaysHint"));
check("dashboard mast restores the localized plugin description beside the mark and refresh action", srcClient.includes('className: "thm_brand"') && srcClient.includes('className: "thm_brandSub", children: dict("brandSub")') && registeredZh.brandSub === "计量DeepSeek Harness中的token用量。" && observedEnDictionary?.brandSub === "Measures token usage inside DeepSeek Harness." && srcClient.includes('dict("refresh")'));
check("settings exposes all three language modes", ["auto", "zh", "en"].every((mode) => srcClient.includes('data-language') && localeRegistrations.get("tokenTide")?.zh?.["settingsLanguage" + (mode === "zh" ? "Zh" : mode === "en" ? "En" : "Auto")]) && typeof exports.sanitizeLanguage === "function");


// Turning a placement off removes its real registrations; it must not leave a
// blank clickable row, main panel or guide card behind. Turning it back on
// restores them without re-running apply or reading the config namespace again.
await formScope.set("showInLeftSidebar", false);
check("left switch off removes sidebar row and main page", bySlot("sidebar.panellist").length === 0 && bySlot("main").length === 0, JSON.stringify(activeSlots.map((options) => options.name)));
openRightTabs.push({ sessionId: "s1", tabId: "tab-1", kind: "token-tide" }, { sessionId: "s2", tabId: "tab-2", kind: "files" });
await formScope.set("showInRightSidebar", false);
check("right switch off closes open Token Tide tabs", closedRightbarTabs.length === 1 && closedRightbarTabs[0][0] === "s1" && closedRightbarTabs[0][1] === "tab-1", JSON.stringify(closedRightbarTabs));
check("right switch off unregisters tab type and body", activeRightbarTabs.length === 0 && bySlot("sidebar.right.pane.tab").length === 0, JSON.stringify({ tabs: activeRightbarTabs, bodies: bySlot("sidebar.right.pane.tab") }));
await formScope.set("showOnHome", false);
check("home switch off keeps the always-registered gated hero and other static seats", bySlot("conversation.input.dock").length === 1 && bySlot("conversation.view").length === 1 && bySlot("settings.section").length === 1, JSON.stringify(activeSlots.map((options) => options.name)));
await formScope.set("showOnHome", true);
await formScope.set("showInLeftSidebar", true);
await formScope.set("showInRightSidebar", true);
check("switches back on restore left and right registrations", bySlot("sidebar.panellist").length === 1 && bySlot("main").length === 1 && activeRightbarTabs.length === 1 && bySlot("sidebar.right.pane.tab").length === 1, JSON.stringify(activeSlots.map((options) => options.name)));
check("placement changes reuse the one config form", requestedForms.length === 1, JSON.stringify(requestedForms));

// Simulate the page-side hot-reload path: Cordis disposes the old plugin ctx
// while the right-sidebar registry and slot tables stay alive. Every
// registration must be released, then a fresh apply must succeed without a
// duplicate-id/kind error (the old failure left the right sidebar unusable
// until a full page reload).
openRightTabs.push({ sessionId: "s9", tabId: "tab-9", kind: "token-tide" });
const closedBeforeTeardown = closedRightbarTabs.length;
for (let i = ctxDisposers.length - 1; i >= 0; i -= 1) ctxDisposers[i]();
check("HMR teardown closes our open right tabs and releases every registration", closedRightbarTabs.length === closedBeforeTeardown + 1 && closedRightbarTabs.at(-1)[0] === "s9" && activeSlots.length === 0 && activeRightbarTabs.length === 0 && localeRegistrations.size === 0, JSON.stringify({ closed: closedRightbarTabs.slice(closedBeforeTeardown), slots: activeSlots.length, right: activeRightbarTabs.length }));
ctxDisposers.length = 0;
exports.apply(applyContext);
check("fresh apply after HMR teardown re-registers the right sidebar cleanly", activeRightbarTabs.length === 1 && activeRightbarTabs[0].kind === "token-tide" && bySlot("sidebar.right.pane.tab").length === 1 && bySlot("sidebar.right.pane.tab")[0].key === activeRightbarTabs[0].id && bySlot("conversation.view").length === 1 && bySlot("sidebar.panellist").length === 1, JSON.stringify({ right: activeRightbarTabs.length, bodies: bySlot("sidebar.right.pane.tab").length, slots: activeSlots.map((options) => options.name) }));
check("rightbar registration disposer is effect-owned, not orphaned in the registry", srcClient.includes('ctx.effect(() => ctx.sidebarRightTabs.register') && srcClient.includes('"token-tide: right sidebar lifecycle"') && srcClient.includes('ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab"'));

// ----------------------------------------------------------- usage route
console.log("usage route");
const dshHome = mkdtempSync(join(os.tmpdir(), "thm-route-"));
process.env.DSH_HOME = dshHome;
const server = await import(pathToFileURL(join(root, "lib/index.js")).href);
const routes = [];
const serverCtx = {
	logger: { warn: () => {}, info: () => {} },
	effect: (fn) => fn(),
	on: () => () => {},
	get: () => void 0,
	webServer: { register: (route) => { routes.push(route); return () => {}; } }
};
server.apply(serverCtx);
const usageRoute = routes.find((route) => route.path === server.USAGE_PATH);
check("only the usage route is registered", routes.length === 1 && usageRoute !== void 0 && routes[0].kind === "exact", JSON.stringify(routes.map((route) => route.path)));
function makeReq(method, peer = "127.0.0.1", host = "localhost") {
	const req = new EventEmitter();
	req.method = method;
	req.socket = { remoteAddress: peer };
	req.headers = { host };
	return req;
}
function makeRes() {
	return { status: null, writeHead(status) { this.status = status; }, end(body) { this.body = body; } };
}
let res = makeRes();
await usageRoute.handler(makeReq("GET"), res);
const usageBody = JSON.parse(res.body);
check("GET usage returns the empty cached shape", res.status === 200 && usageBody.ok === true && usageBody.total === 0 && Array.isArray(usageBody.days) && usageBody.days.length === 0, res.body.slice(0, 200));
res = makeRes();
await usageRoute.handler(makeReq("DELETE"), res);
check("usage route rejects non-GET methods", res.status === 405);
res = makeRes();
await usageRoute.handler(makeReq("GET", "10.0.0.5", "evil.example"), res);
check("usage route rejects foreign callers", res.status === 403);
check("config route export is gone", server.CONFIG_PATH === void 0 && !routes.some((route) => route.path === "/api/token-tide/config"));

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
