import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { parseDesktopUpdateSource, parseDesktopFeed, desktopStagingState, desktopStagingBucket } = await import(
  "../lib/index.js"
);

const GITHUB_APP_UPDATE = [
  "owner: anywhere-labs",
  "repo: deepseek-harness-desktop",
  "provider: github",
  "updaterCacheDirName: dsh-desktop-next-updater",
  "",
].join("\n");

test("issue #44/#45: provider: github 的 app-update.yml 不要求 url，owner/repo 被读出", () => {
  const src = parseDesktopUpdateSource(GITHUB_APP_UPDATE);
  assert.equal(src.provider, "github");
  assert.equal(src.owner, "anywhere-labs");
  assert.equal(src.repo, "deepseek-harness-desktop");
  assert.equal(src.url, null);
  assert.equal(src.updaterCacheDirName, "dsh-desktop-next-updater");
});

test("issue #44/#45: 缺 url 时源码判定 app 自管更新（不再当成检查失败）", async () => {
  const dir = await mkdtemp(join(tmpdir(), "duc-managed-"));
  const saved = {
    force: process.env.DSH_UC_FORCE_PLATFORM,
    resources: process.env.DSH_UC_RESOURCES_DIR,
    feed: process.env.DSH_UC_FEED_URL,
  };
  try {
    await writeFile(join(dir, "app-update.yml"), GITHUB_APP_UPDATE, "utf8");
    process.env.DSH_UC_FORCE_PLATFORM = "desktop";
    process.env.DSH_UC_RESOURCES_DIR = dir;
    delete process.env.DSH_UC_FEED_URL;
    const mod = await import(`../lib/index.js?managed=${Date.now()}`);
    const err = await mod
      .readDesktopFeed(true, {
        readText: async (p) => (await import("node:fs/promises")).readFile(p, "utf8"),
        fetchImpl: async () => {
          throw new Error("feed must not be fetched for a self-managed provider");
        },
      })
      .then(() => null)
      .catch((e) => e);
    assert.ok(err, "github 源不应该返回 feed");
    assert.equal(err.code, "E_DESKTOP_MANAGED", String(err && err.message));
    assert.equal(err.provider, "github");
    assert.equal(err.owner, "anywhere-labs");
    assert.equal(err.repo, "deepseek-harness-desktop");
  } finally {
    for (const [key, envKey] of [
      [saved.force, "DSH_UC_FORCE_PLATFORM"],
      [saved.resources, "DSH_UC_RESOURCES_DIR"],
      [saved.feed, "DSH_UC_FEED_URL"],
    ]) {
      if (key === undefined) delete process.env[envKey];
      else process.env[envKey] = key;
    }
    await rm(dir, { recursive: true, force: true });
  }
});

test("issue #44/#45: generic 缺 url 仍然是真实配置错误（保留 E_DESKTOP_SOURCE）", async () => {
  const dir = await mkdtemp(join(tmpdir(), "duc-generic-"));
  const saved = {
    force: process.env.DSH_UC_FORCE_PLATFORM,
    resources: process.env.DSH_UC_RESOURCES_DIR,
    feed: process.env.DSH_UC_FEED_URL,
  };
  try {
    await writeFile(join(dir, "app-update.yml"), "provider: generic\nchannel: latest\n", "utf8");
    process.env.DSH_UC_FORCE_PLATFORM = "desktop";
    process.env.DSH_UC_RESOURCES_DIR = dir;
    delete process.env.DSH_UC_FEED_URL;
    const mod = await import(`../lib/index.js?generic=${Date.now()}`);
    const err = await mod
      .readDesktopFeed(true, {
        readText: async (p) => (await import("node:fs/promises")).readFile(p, "utf8"),
        fetchImpl: async () => {
          throw new Error("no feed");
        },
      })
      .then(() => null)
      .catch((e) => e);
    assert.equal(err.code, "E_DESKTOP_SOURCE", String(err && err.message));
  } finally {
    for (const [key, envKey] of [
      [saved.force, "DSH_UC_FORCE_PLATFORM"],
      [saved.resources, "DSH_UC_RESOURCES_DIR"],
      [saved.feed, "DSH_UC_FEED_URL"],
    ]) {
      if (key === undefined) delete process.env[envKey];
      else process.env[envKey] = key;
    }
    await rm(dir, { recursive: true, force: true });
  }
});

test("issue #45: provider: github 且发版带 electron-updater 清单时，从 releases/latest/download 推导并解析", async () => {
  const { createServer } = await import("node:http");
  const dir = await mkdtemp(join(tmpdir(), "duc-ghfeed-"));
  const saved = {
    force: process.env.DSH_UC_FORCE_PLATFORM,
    resources: process.env.DSH_UC_RESOURCES_DIR,
    feed: process.env.DSH_UC_FEED_URL,
    base: process.env.DSH_UC_DESKTOP_GH_FEED_BASE,
  };
  const server = createServer((req, res) => {
    if (/\/latest(?:-mac|-linux)?\.yml$/.test(String(req.url))) {
      res.writeHead(200, { "content-type": "text/yaml" });
      res.end("version: 2.0.22-next\npath: http://127.0.0.1/x.exe\nsha512: abc\nreleaseDate: '2026-11-01T00:00:00.000Z'\n");
      return;
    }
    res.writeHead(404);
    res.end("nope");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const base = `http://127.0.0.1:${server.address().port}/releases/latest/download/`;
    await writeFile(join(dir, "app-update.yml"), GITHUB_APP_UPDATE, "utf8");
    await writeFile(join(dir, "app.asar.package.json"), JSON.stringify({ name: "@deepseek-ai/dsh-desktop", version: "2.0.21-next" }), "utf8");
    process.env.DSH_UC_FORCE_PLATFORM = "desktop";
    process.env.DSH_UC_RESOURCES_DIR = dir;
    process.env.DSH_UC_DESKTOP_GH_FEED_BASE = base;
    delete process.env.DSH_UC_FEED_URL;
    const mod = await import(`../lib/index.js?ghfeed=${Date.now()}`);
    const feed = await mod.readDesktopFeed(true, {
      readText: async (p) => (await import("node:fs/promises")).readFile(p, "utf8"),
    });
    assert.equal(feed.provider, "github");
    assert.equal(feed.version, "2.0.22-next");
    assert.match(feed.feedUrl, /\/latest(-mac|-linux)?\.yml$/);
    assert.match(feed.baseUrl, /^http:\/\/127\.0\.0\.1:\d+\/releases\/latest\/download\/$/);
  } finally {
    await new Promise((r) => server.close(r));
    for (const [key, envKey] of [
      [saved.force, "DSH_UC_FORCE_PLATFORM"],
      [saved.resources, "DSH_UC_RESOURCES_DIR"],
      [saved.feed, "DSH_UC_FEED_URL"],
      [saved.base, "DSH_UC_DESKTOP_GH_FEED_BASE"],
    ]) {
      if (key === undefined) delete process.env[envKey];
      else process.env[envKey] = key;
    }
    await rm(dir, { recursive: true, force: true });
  }
});

test("issue #44/#45: provider: github 但仓库不发清单 → 静默降级（E_DESKTOP_MANAGED，带推导证据）", async () => {
  const dir = await mkdtemp(join(tmpdir(), "duc-gh404-"));
  const saved = {
    force: process.env.DSH_UC_FORCE_PLATFORM,
    resources: process.env.DSH_UC_RESOURCES_DIR,
    feed: process.env.DSH_UC_FEED_URL,
    base: process.env.DSH_UC_DESKTOP_GH_FEED_BASE,
  };
  try {
    await writeFile(join(dir, "app-update.yml"), GITHUB_APP_UPDATE, "utf8");
    process.env.DSH_UC_FORCE_PLATFORM = "desktop";
    process.env.DSH_UC_RESOURCES_DIR = dir;
    process.env.DSH_UC_DESKTOP_GH_FEED_BASE = "http://127.0.0.1:1/releases/latest/download/";
    delete process.env.DSH_UC_FEED_URL;
    const mod = await import(`../lib/index.js?gh404=${Date.now()}`);
    const err = await mod
      .readDesktopFeed(true, {
        readText: async (p) => (await import("node:fs/promises")).readFile(p, "utf8"),
      })
      .then(() => null)
      .catch((e) => e);
    assert.ok(err);
    assert.equal(err.code, "E_DESKTOP_MANAGED");
    assert.equal(err.derived, true);
    assert.equal(err.owner, "anywhere-labs");
    assert.equal(err.repo, "deepseek-harness-desktop");
  } finally {
    for (const [key, envKey] of [
      [saved.force, "DSH_UC_FORCE_PLATFORM"],
      [saved.resources, "DSH_UC_RESOURCES_DIR"],
      [saved.feed, "DSH_UC_FEED_URL"],
      [saved.base, "DSH_UC_DESKTOP_GH_FEED_BASE"],
    ]) {
      if (key === undefined) delete process.env[envKey];
      else process.env[envKey] = key;
    }
    await rm(dir, { recursive: true, force: true });
  }
});

test("issue #50: feed 解析出 stagingPercentage（整数与字符串两种写法）", () => {
  assert.equal(parseDesktopFeed("version: 1.2.3\nstagingPercentage: 10\n").stagingPercentage, 10);
  assert.equal(parseDesktopFeed("version: 1.2.3\nstagingPercentage: '25'\n").stagingPercentage, 25);
  assert.equal(parseDesktopFeed("version: 1.2.3\n").stagingPercentage, null);
  assert.equal(parseDesktopFeed("version: 1.2.3\nstagingUserId: abc\n").stagingUserId, "abc");
});

test("issue #50: 没有灰度字段 → 视为全量，不隐藏更新", () => {
  const state = desktopStagingState({ stagingPercentage: null });
  assert.equal(state.gated, false);
  assert.equal(state.inRollout, true);
  const state2 = desktopStagingState({ stagingPercentage: 100 });
  assert.equal(state2.gated, false);
  assert.equal(state2.inRollout, true);
});

test("issue #50: 灰度桶算法与 electron-updater 一致（同 guid 稳定，跨桶可区分）", () => {
  const low = desktopStagingBucket("00000000-0000-0000-0000-000000000001");
  const high = desktopStagingBucket("ffffffff-ffff-ffff-ffff-ffffffffffff");
  assert.ok(low && high);
  assert.ok(low.ratio < 0.01, `low bucket ${low.ratio}`);
  assert.ok(high.ratio > 0.99, `high bucket ${high.ratio}`);
  assert.ok(low.wideRatio <= high.wideRatio);
  assert.equal(desktopStagingBucket("not-a-guid"), null);
});

test("issue #50: 本机在灰度桶外 → inRollout=false，且说明文案给出百分比", async () => {
  const dir = await mkdtemp(join(tmpdir(), "duc-stage-"));
  const previous = process.env.DSH_UC_UPDATER_ID_PATH;
  try {
    const idFile = join(dir, ".updaterId");
    await mkdir(dir, { recursive: true });
    await writeFile(idFile, "ffffffff-ffff-ffff-ffff-ffffffffffff", "utf8");
    process.env.DSH_UC_UPDATER_ID_PATH = idFile;
    const state = desktopStagingState({ stagingPercentage: 10 });
    assert.equal(state.gated, true);
    assert.equal(state.inRollout, false);
    assert.ok(state.computedPercent > 90, String(state.computedPercent));
    assert.match(state.note, /不在灰度桶内/);
  } finally {
    if (previous === undefined) delete process.env.DSH_UC_UPDATER_ID_PATH;
    else process.env.DSH_UC_UPDATER_ID_PATH = previous;
    await rm(dir, { recursive: true, force: true });
  }
});

test("issue #50: 本机在灰度桶内 → inRollout=true（更新照常提示）", async () => {
  const dir = await mkdtemp(join(tmpdir(), "duc-stage-"));
  const previous = process.env.DSH_UC_UPDATER_ID_PATH;
  try {
    const idFile = join(dir, ".updaterId");
    await mkdir(dir, { recursive: true });
    await writeFile(idFile, "00000000-0000-0000-0000-000000000001", "utf8");
    process.env.DSH_UC_UPDATER_ID_PATH = idFile;
    const state = desktopStagingState({ stagingPercentage: 50 });
    assert.equal(state.inRollout, true);
    assert.match(state.note, /位于灰度桶内/);
  } finally {
    if (previous === undefined) delete process.env.DSH_UC_UPDATER_ID_PATH;
    else process.env.DSH_UC_UPDATER_ID_PATH = previous;
    await rm(dir, { recursive: true, force: true });
  }
});

test("issue #50: 找不到 .updaterId 时保守处理（不隐藏更新）", async () => {
  const previous = process.env.DSH_UC_UPDATER_ID_PATH;
  try {
    process.env.DSH_UC_UPDATER_ID_PATH = join(tmpdir(), "definitely-missing-updater-id-file");
    const state = desktopStagingState({ stagingPercentage: 10 });
    assert.equal(state.gated, true);
    assert.equal(state.inRollout, null);
    assert.match(state.note, /无法复刻灰度判定|仍按有新版本提示/);
  } finally {
    if (previous === undefined) delete process.env.DSH_UC_UPDATER_ID_PATH;
    else process.env.DSH_UC_UPDATER_ID_PATH = previous;
  }
});
