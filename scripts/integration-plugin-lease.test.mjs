import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Readable } from "node:stream";
import { readFileSync } from "node:fs";

const dir = await mkdtemp(join(tmpdir(), "duc-lease-"));
process.env.DSH_UC_PROFILE_NODE_MODULES = join(dir, "profile", "node_modules");
process.env.DSH_UC_NPM_GLOBAL_ROOT = join(dir, "no-global", "lib", "node_modules");
process.env.DSH_HOME = dir;
delete process.env.DSH_DEPLOY_ROOT;
delete process.env.DSH_UC_FORCE_PLATFORM;
delete process.env.DSH_UC_FEED_URL;

const mod = await import("../lib/index.js");
const plugin = mod.default;

function makeReq(url, body) {
  const req = body === undefined ? Readable.from([]) : Readable.from([Buffer.from(JSON.stringify(body), "utf8")]);
  req.url = url;
  req.method = body === undefined ? "GET" : "POST";
  req.socket = { remoteAddress: "127.0.0.1" };
  return req;
}

function makeRes() {
  return {
    statusCode: 0,
    headers: null,
    body: "",
    writeHead(status, headers) {
      this.statusCode = status;
      this.headers = headers;
    },
    end(chunk) {
      this.body += chunk === undefined ? "" : String(chunk);
    },
  };
}

const registrations = [];
plugin.apply({
  inject(names, cb) {
    if (names.includes("webServer")) {
      cb({
        webServer: {
          port: 19411,
          register(route) {
            registrations.push(route);
            return () => {};
          },
        },
      });
    }
    return () => {};
  },
  get() {
    return undefined;
  },
});

async function call(path, body) {
  const route = registrations.find((r) => r.path === path);
  assert.ok(route, `route registered: ${path}`);
  const res = makeRes();
  await route.handler(makeReq(path, body), res);
  return { status: res.statusCode, json: JSON.parse(res.body || "{}") };
}

test.after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("issue #43: 没有在途更新时 lease 为空", () => {
  assert.equal(mod.pluginUpdateBusyInfo(), null);
});

test("issue #43: 心跳租约期间第二次点击返回 409 + running 明细（可据此显示谁在跑）", async () => {
  mod.beginPluginUpdate("some-plugin", "update");
  try {
    const info = mod.pluginUpdateBusyInfo();
    assert.equal(info.name, "some-plugin");
    assert.equal(info.kind, "update");
    assert.equal(info.stale, false);
    assert.ok(info.leaseMs > 0);
    const res = await call("/dsh-update-checker/plugin-update", { name: "another-plugin", confirm: true });
    assert.equal(res.status, 409);
    assert.equal(res.json.code, "EPLUGINBUSY");
    assert.equal(res.json.running.name, "some-plugin");
    assert.equal(res.json.retryable, true);
  } finally {
    mod.endPluginUpdate();
  }
});

test("issue #43: 租约超过 90s 无心跳即视为陈旧 —— 不会被旧的 10 分钟布尔锁挡住", async () => {
  mod.beginPluginUpdate("stuck-plugin", "update", Date.now() - 91 * 1000);
  try {
    const info = mod.pluginUpdateBusyInfo();
    assert.equal(info.stale, true, "超过 lease 窗口且无心跳即陈旧");
    const res = await call("/dsh-update-checker/plugin-update", { name: "another-plugin", confirm: true });
    assert.notEqual(res.status, 409, "陈旧租约必须允许新请求进入，而不是再等 10 分钟");
    assert.notEqual(res.json.code, "EPLUGINBUSY");
  } finally {
    mod.endPluginUpdate();
  }
});

test("issue #43: 处理函数异常返回后租约立即释放（finally 清理）", async () => {
  const res = await call("/dsh-update-checker/plugin-update", { name: "missing-plugin", confirm: true });
  assert.notEqual(res.status, 409);
  assert.equal(mod.pluginUpdateBusyInfo(), null);
});

test("issue #43: rollback 使用同一套租约（不再各自一套锁）", async () => {
  mod.beginPluginUpdate("x", "rollback");
  try {
    const res = await call("/dsh-update-checker/plugin-rollback", {
      id: "2020-01-01T00:00:00.000Z",
      confirm: true,
    });
    assert.equal(res.status, 409);
    assert.equal(res.json.running.kind, "rollback");
  } finally {
    mod.endPluginUpdate();
  }
  assert.equal(mod.pluginUpdateBusyInfo(), null);
});

test("issue #49: 部署根找不到时返回 500，且不会再污染 3 分钟的重启锁（后续请求不是 409）", async () => {
  const first = await call("/dsh-update-checker/restart", { confirm: true });
  assert.equal(first.status, 500);
  assert.equal(first.json.error, "deployment root not found");
  const second = await call("/dsh-update-checker/restart", { confirm: true });
  assert.notEqual(second.status, 409, "失败的尝试不得留下 restart already scheduled");
});

test("issue #49: 重启标志只在校验通过后才置位（源码顺序断言）", () => {
  const source = readFileSync(new URL("../lib/index.js", import.meta.url), "utf8");
  const rootAt = source.indexOf("const root = await findDeployRoot();");
  const claimAt = source.indexOf("restartScheduled = true;", rootAt);
  assert.ok(rootAt > 0, "找到部署根校验");
  assert.ok(claimAt > rootAt, "restartScheduled 必须在 findDeployRoot 之后置位");
  const between = source.slice(rootAt, claimAt);
  assert.match(between, /deployment root not found/, "两次之间就是 500 早退分支");
});
