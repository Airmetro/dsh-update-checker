import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findRootLifecycleScript, isGhFallbackable, buildStageInstallArgs } from "../lib/index.js";

const source = readFileSync(new URL("../lib/index.js", import.meta.url), "utf8");

test("issue #41: 仓库根的 prepare / install / postinstall 生命周期脚本都能识别", () => {
  assert.deepEqual(findRootLifecycleScript({ scripts: { prepare: "lefthook install" } }), {
    name: "prepare",
    command: "lefthook install",
  });
  assert.equal(findRootLifecycleScript({ scripts: { postinstall: "node scripts/x.mjs" } }).name, "postinstall");
  assert.equal(findRootLifecycleScript({ scripts: { preinstall: "node -e 0" } }).name, "preinstall");
  assert.equal(findRootLifecycleScript({ scripts: { prepublishOnly: "npm run build" } }).name, "prepublishOnly");
});

test("issue #41: 普通脚本与空字符串不触发（build / test / dev 不是安装期脚本）", () => {
  assert.equal(findRootLifecycleScript({ scripts: { build: "tsc", test: "node --test" } }), null);
  assert.equal(findRootLifecycleScript({ scripts: { prepare: "   " } }), null);
  assert.equal(findRootLifecycleScript({ scripts: {} }), null);
  assert.equal(findRootLifecycleScript(null), null);
  assert.equal(findRootLifecycleScript({}), null);
});

test("issue #41: 源码需要构建 → ENOBUILD，且 ENOBUILD 会回落 npm", () => {
  assert.equal(isGhFallbackable(Object.assign(new Error("root prepare script"), { code: "ENOBUILD" })), true);
});

test("issue #41: GitHub 源码安装仍用 --omit=dev（并说明为何根 prepare 必然失败）", () => {
  const args = buildStageInstallArgs("C:\\tmp\\pkg");
  assert.ok(args.includes("--omit=dev"));
  assert.match(source, /declares a root/);
  assert.match(source, /DSH_UC_GH_ALLOW_ROOT_SCRIPTS/, "提供显式逃生开关");
  assert.match(source, /plugin-update-gh-root-script/, "命中时写 ops log");
});
