// Contract smoke for the Host Config schema and the lean apply() body.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Config, SETTINGS_NAMESPACE, USAGE_PATH, apply, inject } from "../lib/index.js";

const VOLATILE_WRITE = Symbol.for("cosmokit.volatile.write");
const isVolatile = (value) => typeof value === "object" && value !== null && VOLATILE_WRITE in value;
const served = (schema) => schema.meta.volatile === true || (schema.type === "object" && Object.values(schema.dict ?? {}).some(served));
const servedFields = (schema) => Object.entries(schema.dict ?? {}).filter(([, child]) => served(child)).map(([key]) => key);
const isVolatilePath = (schema, path) => {
	if (schema.meta.volatile) return true;
	const [key, ...rest] = path;
	const child = key === undefined ? void 0 : schema.dict?.[key];
	return child !== void 0 && isVolatilePath(child, rest);
};
const plain = (value) => {
	if (isVolatile(value)) return plain(value.get());
	if (Array.isArray(value)) return value.map(plain);
	if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, plain(child)]));
	return value;
};

assert.equal(typeof SETTINGS_NAMESPACE, "string");
assert.equal(SETTINGS_NAMESPACE, "token-tide");
assert.equal(served(Config), true, "DSH drops entries without a volatile field");
assert.deepEqual(servedFields(Config).sort(), ["colorScheme", "defaultView", "language", "showInLeftSidebar", "showInRightSidebar", "showOnHome"]);
for (const field of servedFields(Config)) assert.equal(isVolatilePath(Config, [field]), true, field + " must stay volatile");
assert.equal(isVolatilePath(Config, ["enabled"]), false);
assert.equal(isVolatilePath(Config, []), false);

const defaultConfig = { colorScheme: "green", defaultView: "year", language: "auto", showOnHome: true, showInLeftSidebar: true, showInRightSidebar: true };
assert.deepEqual(plain(Config({})), defaultConfig);
assert.deepEqual(plain(Config({ colorScheme: "blue", defaultView: "month", language: "en", showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false })), {
	colorScheme: "blue", defaultView: "month", language: "en", showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false
});
for (const field of servedFields(Config)) assert.equal(isVolatile(Config({ colorScheme: "blue", defaultView: "month", language: "en", showOnHome: false, showInLeftSidebar: false, showInRightSidebar: false })[field]), true);
assert.equal(plain(Config({ colorScheme: "rainbow" })).colorScheme, "rainbow", "unknown schemes survive for newer clients");
assert.throws(() => Config({ colorScheme: "" }), /colorScheme/);
assert.throws(() => Config({ colorScheme: "x".repeat(40) }), /colorScheme/);
assert.throws(() => Config({ defaultView: "week" }), /defaultView/);
assert.throws(() => Config({ language: "fr" }), /language/);
assert.throws(() => Config({ showOnHome: "yes" }), /showOnHome/);
assert.equal(plain(Config({ showOnHome: null })).showOnHome, true);

const patch = readFileSync(new URL("../cordis.patch.yml", import.meta.url), "utf8");
assert.match(patch, new RegExp(`id:\\s*${SETTINGS_NAMESPACE}\\s*$`, "m"));
assert.deepEqual(inject, ["webServer", "sessions", "sessionPersistence"], "the Host only injects services it actually uses");

const routes = [];
let listener = null;
const ctx = {
	logger: { warn: () => {}, info: () => {} },
	effect: (fn) => { fn(); return () => {}; },
	on: (name, handler) => { listener = name === "session/event" ? handler : listener; return () => {}; },
	get: () => void 0,
	webServer: { register: (route) => { routes.push(route); return () => {}; } }
};
apply(ctx);
assert.equal(listener !== null, true, "session/event listener is still registered");
assert.deepEqual(routes.map((route) => [route.kind, route.path]), [["exact", USAGE_PATH]], "only the usage route is registered");

console.log("settings schema contract smoke passed");
