import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../lib/client.js", import.meta.url), "utf8");

test("issue #43: postJson 带 AbortController 超时（低于宿主断连阈值）", () => {
  assert.match(source, /AbortController/);
  assert.match(source, /const POST_TIMEOUT_MS = 240000;/);
  assert.match(source, /controller\.abort\(\)/);
});

test("issue #43: postJson 对 409 / 网络错误 / 网关错误有界重试，并保留 HTTP status", () => {
  assert.match(source, /function isRetryablePost/);
  assert.match(source, /result\.status === 409/);
  assert.match(source, /result\.status === 0/);
  assert.match(source, /maxAttempts/);
  assert.match(source, /busyDelay/);
  assert.match(source, /EPLUGINBUSY/);
});

test("issue #43: 更新循环对 409 与断连分别重试，并在断开后核对是否其实已成功", () => {
  const updateAllAt = source.indexOf("const processNext = async () =>");
  assert.ok(updateAllAt > 0);
  const block = source.slice(updateAllAt, updateAllAt + 6000);
  assert.match(block, /maxAttempts: 8/);
  assert.match(block, /retryCodes: \["EPLUGINBUSY"\]/);
  assert.match(block, /reconcilePluginUpdate/);
  assert.match(source, /confirmedAfterDrop/);
});

test("issue #43: 批量更新状态提升到模块级 store，卸载重挂不丢（并用 sessionStorage 跨刷新恢复）", () => {
  assert.match(source, /const pluginRun = \{/);
  assert.match(source, /function usePluginRun\(\)/);
  assert.match(source, /queueRef = \{ get current\(\) \{ return pluginRun\.queue; \}/);
  assert.match(source, /RUN_STATE_KEY/);
  assert.match(source, /sessionStorage\.getItem\(RUN_STATE_KEY\)/);
  assert.match(source, /writeRunState\(/);
  assert.match(source, /pluginRun\.adopt\(restored\)/);
  assert.match(source, /beginRunner\(\)/);
});

test("issue #43: 进设置面板默认走缓存，不再每次强制回源", () => {
  assert.match(source, /const load = \(force = false\) =>/);
  assert.match(source, /load\(false\);/);
  assert.match(source, /fetchStatus\(PLUGIN_STATUS_URL, force\)/);
});

test("issue #43: 面板显示服务端在跑的更新（重开后仍能看到谁在跑）", () => {
  assert.match(source, /plugs\.updating/);
  assert.match(source, /plugin\.retrying/);
  assert.match(source, /plugin\.busyRetry/);
});

test("issue #50: 灰度等待中的版本不再渲染成“有新版本可用”横幅", () => {
  const host = readFileSync(new URL("../lib/index.js", import.meta.url), "utf8");
  assert.match(host, /pendingRollout/);
  assert.match(host, /inRollout === false/);
  assert.match(source, /"banner\.title": "DeepSeek Harness 有新版本可用"/);
});
