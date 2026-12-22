/**
 * Identity and metadata smoke: keep the independent Token Tide naming,
 * localized inventory labels, and attribution anchors in sync.
 *
 *   node scripts/identity-smoke.mjs
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const text = (path) => readFileSync(join(root, path), "utf8");
const json = (path) => JSON.parse(text(path));
const pkg = json("package.json");
const lock = json("package-lock.json");

assert.equal(pkg.name, "@yuanarcsin/dsh-token-tide", "package name");
assert.match(pkg.version, /^\d+\.\d+\.\d+$/, "semantic package version");
assert.equal(lock.name, pkg.name, "lockfile name");
assert.equal(lock.version, pkg.version, "lockfile version");
assert.equal(lock.packages[""].name, pkg.name, "lockfile root name");
assert.equal(lock.packages[""].version, pkg.version, "lockfile root version");
assert.equal(pkg.license, "MIT");
assert.equal(pkg.repository.url, "git+https://github.com/yuanarcsin/dsh-token-tide.git");
assert.equal(pkg.homepage, "https://github.com/yuanarcsin/dsh-token-tide#readme");
assert.equal(pkg.bugs.url, "https://github.com/yuanarcsin/dsh-token-tide/issues");
assert.equal(pkg.exports["./locale/*.json"], "./locale/*.json");
for (const required of ["locale", "lib", "cordis.patch.yml", "LICENSE"]) {
	assert.ok(pkg.files.includes(required), `package files include ${required}`);
}
assert.ok(!pkg.files.includes("THIRD_PARTY_NOTICES.md"), "secondary notice file is not shipped");

const en = json("locale/en.json");
const zh = json("locale/zh.json");
assert.equal(en.meta.title, "Token Tide", "English inventory title");
assert.equal(zh.meta.title, "词潮", "Chinese inventory title");
assert.ok(en.meta.description.length > 20 && zh.meta.description.length > 15, "inventory descriptions are present");
assert.ok(!("detail" in en.meta) && !("detail" in zh.meta), "no missing-detail declaration");

const patch = text("cordis.patch.yml");
assert.match(patch, /^\s*- id: token-tide\s*$/m, "bundle patch entry id");
assert.match(patch, /^\s*name: '@yuanarcsin\/dsh-token-tide'\s*$/m, "bundle patch package name");

const host = await import(pathToFileURL(join(root, "lib/index.js")).href);
assert.equal(host.name, "token-tide", "Host plugin name");
assert.equal(host.SETTINGS_NAMESPACE, "token-tide", "Host settings namespace");
assert.equal(host.USAGE_PATH, "/api/token-tide/usage");
assert.equal(host.CONFIG_PATH, void 0, "the unused legacy config route is removed");

const client = text("lib/client.js");
assert.ok(client.includes('id: "@yuanarcsin/dsh-token-tide"'), "client loader id matches the package");
assert.ok(client.includes('const SETTINGS_NS = "token-tide";'), "client config key matches the Host");
assert.ok(client.includes('id: "token-tide"'), "client slot id matches the namespace");
assert.ok(client.includes('const NS = "tokenTide";'), "client locale namespace");
for (const runtimeFile of ["lib/index.js", "lib/client.js", "lib/usage.js", "lib/config.js"]) {
	assert.ok(!text(runtimeFile).includes("token-heatmap"), `${runtimeFile} has no old runtime namespace`);
	assert.ok(!text(runtimeFile).includes("@kidli1412"), `${runtimeFile} has no old package id`);
}

const readme = text("README.md");
assert.ok(readme.includes("## 致谢"), "README has the single acknowledgement section");
assert.ok(readme.includes("https://github.com/KIDLi1412/dsh-token-heatmap"), "README credits upstream");
assert.ok(!readme.includes("Ychris") && !readme.includes("dsh-usage-stats"), "README keeps only the one upstream acknowledgement");
assert.ok(!existsSync(join(root, "THIRD_PARTY_NOTICES.md")), "secondary contributor notice is removed");
assert.ok(text("LICENSE").includes("Copyright (c) 2026 dsh-token-heatmap contributors"), "upstream copyright is retained");
assert.ok(!text("LICENSE").includes("Token Tide contributors"), "LICENSE carries only the original copyright line");
assert.ok(!existsSync(join(root, ".github/workflows/publish.yml")), "upstream auto-publish workflow is not carried over");

console.log("identity and localized metadata smoke passed");
