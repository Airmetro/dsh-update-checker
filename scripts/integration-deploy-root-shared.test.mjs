import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const isWin = process.platform === "win32";

let base;
let npxRoot;
let profilesRoot;
let pluginNodeModules;
let mod;

async function seedPackage(root, name, version) {
  const dir = join(root, "node_modules", name);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "package.json"), JSON.stringify({ name, version }), "utf8");
}

test.before(async () => {
  base = await mkdtemp(join(tmpdir(), "duc-anchor-"));
  npxRoot = join(base, "npm-cache", "_npx", "1e7f6d9597241db0");
  profilesRoot = join(base, "profiles");
  pluginNodeModules = join(profilesRoot, "desktop", "node_modules");

  await seedPackage(npxRoot, "@deepseek-ai/dsh", "0.2.2-rc.1");
  await seedPackage(join(profilesRoot, "desktop"), "@deepseek-ai/cosmokit", "1.0.0");
  await mkdir(join(profilesRoot, "desktop", "node_modules", "dsh-update-checker"), { recursive: true });
  await writeFile(
    join(profilesRoot, "desktop", "node_modules", "dsh-update-checker", "package.json"),
    JSON.stringify({ name: "dsh-update-checker", version: "1.7.3" }),
    "utf8"
  );

  await mkdir(join(profilesRoot, "node_modules", "@deepseek-ai"), { recursive: true });
  await symlink(
    join(npxRoot, "node_modules", "@deepseek-ai", "dsh"),
    join(profilesRoot, "node_modules", "@deepseek-ai", "dsh"),
    isWin ? "junction" : "dir"
  );

  process.env.DSH_UC_PROFILE_NODE_MODULES = pluginNodeModules;
  delete process.env.DSH_DEPLOY_ROOT;
  mod = await import("../lib/index.js");
});

test.after(async () => {
  await rm(base, { recursive: true, force: true });
});

test("issue #48: 插件装在各 profile node_modules 时，仍能通过共用锚点找到部署根", async () => {
  assert.equal(existsSync(join(pluginNodeModules, "@deepseek-ai", "dsh")), false, "本 profile 里没有 @deepseek-ai/dsh");
  assert.equal(await mod.findDeployRoot(), npxRoot);
});

test("issue #48: 该布局下 installed 不再为 null，且被判定为 npx 缓存（layoutBlocked）", async () => {
  const root = await mod.findDeployRoot();
  assert.equal(mod.isNpxCacheRoot(root), true);
  assert.equal(await mod.readInstalledVersion(), "0.2.2-rc.1");
});

test("issue #48: 共用锚点缺失时退回模块解析（不依赖锚点路径知识）", async () => {
  const resolvedRoot = join(base, "resolved-root");
  const profileNm = join(base, "solo-profile", "node_modules");
  await seedPackage(resolvedRoot, "@deepseek-ai/dsh", "0.3.0");
  await mkdir(join(profileNm, "@deepseek-ai"), { recursive: true });
  await symlink(
    join(resolvedRoot, "node_modules", "@deepseek-ai", "dsh"),
    join(profileNm, "@deepseek-ai", "dsh"),
    isWin ? "junction" : "dir"
  );
  const saved = {
    nm: process.env.DSH_UC_PROFILE_NODE_MODULES,
    global: process.env.DSH_UC_NPM_GLOBAL_ROOT,
  };
  try {
    process.env.DSH_UC_PROFILE_NODE_MODULES = profileNm;
    process.env.DSH_UC_NPM_GLOBAL_ROOT = join(base, "no-global-here", "lib", "node_modules");
    const fresh = await import(`../lib/index.js?resolve=${Date.now()}`);
    assert.equal(await fresh.findDeployRoot(), resolvedRoot);
  } finally {
    if (saved.nm === undefined) delete process.env.DSH_UC_PROFILE_NODE_MODULES;
    else process.env.DSH_UC_PROFILE_NODE_MODULES = saved.nm;
    if (saved.global === undefined) delete process.env.DSH_UC_NPM_GLOBAL_ROOT;
    else process.env.DSH_UC_NPM_GLOBAL_ROOT = saved.global;
  }
});
