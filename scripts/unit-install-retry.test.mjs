import test from "node:test";
import assert from "node:assert/strict";
import { isTransientNetworkError, installRetryDelays, runWithNetworkRetry, buildPluginInstallArgs } from "../lib/index.js";

function netError(code, text) {
  const err = new Error(text || code);
  err.code = code;
  if (text) err.stderr = text;
  return err;
}

test("issue #46: 网络类瞬时错误被识别（ECONNRESET 等）", () => {
  for (const code of ["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "ECONNREFUSED", "ERR_SOCKET_TIMEOUT"]) {
    assert.equal(isTransientNetworkError(netError(code)), true, code);
  }
  assert.equal(
    isTransientNetworkError(new Error("npm error network Invalid response body while trying to fetch https://registry.npmjs.org/x: read ECONNRESET")),
    true
  );
  assert.equal(isTransientNetworkError(netError("ECONNRESET", "npm error code ECONNRESET")), true);
});

test("issue #46: 非网络错误不重试（ETARGET / 证书 / 构建失败 / lefthook）", () => {
  assert.equal(isTransientNetworkError(netError("ETARGET")), false);
  assert.equal(isTransientNetworkError(netError("CERT_HAS_EXPIRED")), false);
  assert.equal(isTransientNetworkError(new Error("'lefthook' is not recognized as an internal or external command")), false);
  assert.equal(isTransientNetworkError(new Error("npm error code 1")), false);
  assert.equal(isTransientNetworkError(null), false);
});

test("issue #46: 有界重试在第 3 次成功，并记录退避与次数", async () => {
  const delays = [];
  let calls = 0;
  const result = await runWithNetworkRetry(
    async () => {
      calls += 1;
      if (calls < 3) throw netError("ECONNRESET", "read ECONNRESET");
      return "installed";
    },
    {
      delays: [10, 20, 30],
      sleep: async (ms) => {
        delays.push(ms);
      },
      onRetry: async (info) => {
        assert.equal(info.maxAttempts, 4);
      },
    }
  );
  assert.equal(result.ok, true);
  assert.equal(result.result, "installed");
  assert.equal(result.attempts, 3);
  assert.equal(calls, 3);
  assert.equal(delays.length, 2);
  assert.ok(delays[0] >= 8 && delays[0] <= 12, `first delay close to 10ms, got ${delays[0]}`);
  assert.ok(delays[1] >= 17 && delays[1] <= 23, `second delay close to 20ms, got ${delays[1]}`);
});

test("issue #46: 重试耗尽后返回最后一次错误（不无限重试）", async () => {
  let calls = 0;
  const result = await runWithNetworkRetry(
    async () => {
      calls += 1;
      throw netError("ECONNRESET", "read ECONNRESET");
    },
    { delays: [1, 1], sleep: async () => {} }
  );
  assert.equal(result.ok, false);
  assert.equal(result.attempts, 3);
  assert.equal(calls, 3);
  assert.equal(result.error.code, "ECONNRESET");
});

test("issue #46: 非网络错误一次就停（不浪费用户时间）", async () => {
  let calls = 0;
  const result = await runWithNetworkRetry(
    async () => {
      calls += 1;
      throw netError("ETARGET");
    },
    { delays: [1, 1, 1], sleep: async () => {} }
  );
  assert.equal(result.ok, false);
  assert.equal(calls, 1);
  assert.equal(result.attempts, 1);
});

test("issue #46: 默认退避 2s/5s/15s，可用环境变量覆盖", () => {
  assert.deepEqual(installRetryDelays({}), [2000, 5000, 15000]);
  assert.deepEqual(installRetryDelays({ DSH_UC_INSTALL_RETRY_DELAYS: "0,1,2" }), [0, 1, 2]);
  assert.deepEqual(installRetryDelays({ DSH_UC_INSTALL_RETRY_DELAYS: "oops" }), [2000, 5000, 15000]);
});

test("issue #46: npm 安装参数带上 fetch 重试配置", () => {
  const args = buildPluginInstallArgs("/tmp/x", "pkg@1.0.0");
  assert.ok(args.includes("--fetch-retries=3"));
  assert.ok(args.includes("--fetch-retry-maxtimeout=60000"));
});
