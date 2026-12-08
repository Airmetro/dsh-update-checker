







































import { readFile, writeFile, mkdir, copyFile, cp, readdir, realpath, lstat, stat, rm, mkdtemp, rename, appendFile, symlink } from "node:fs/promises";
import { resolve, join, basename, dirname, sep, delimiter } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir, tmpdir } from "node:os";
import { gunzipSync } from "node:zlib";
import { mkdirSync, writeFileSync, readFileSync, existsSync, realpathSync, openSync, closeSync } from "node:fs";
import { createRequire } from "node:module";
import { exec, spawn, spawnSync } from "node:child_process";
import { promisify } from "node:util";
import http from "node:http";
import https from "node:https";
import net from "node:net";

const execP = promisify(exec);

const REGISTRY = "https://registry.npmjs.org";
const NPM_FETCH_RETRY_ARGS = ["--fetch-retries=3", "--fetch-retry-maxtimeout=60000"];
const PACKAGE = "@deepseek-ai/dsh";
const SELF = "dsh-update-checker";
const CHECK_TTL_MS = 5 * 60 * 1000;
const MAX_BODY_BYTES = 1024 * 1024;          
const MAX_GH_JSON_BYTES = 4 * 1024 * 1024;   
const MAX_TARBALL_BYTES = 200 * 1024 * 1024;

const IS_WIN32 = process.platform === "win32";
const POWERSHELL_EXE = "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe";
const TASKKILL_EXE = "C:\\Windows\\System32\\taskkill.exe";
const CMD_EXE = "C:\\Windows\\System32\\cmd.exe"; 

const GH_INSECURE_HOST_RE = /(^|\.)(github\.com|githubusercontent\.com|githubassets\.com)$/i;



const GH_TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";




const SELF_LIB_DIR = dirname(fileURLToPath(import.meta.url));


function findNodeModulesDir(from) {
  let cur = from;
  for (let i = 0; i < 8; i++) {
    if (basename(cur) === "node_modules") return cur;
    const p = dirname(cur);
    if (p === cur) break;
    cur = p;
  }
  return null;
}

function escapePnpmStore(nodeModules) {
  let cur = typeof nodeModules === "string" ? nodeModules : "";
  if (!cur) return cur;
  for (let i = 0; i < 8; i++) {
    const parts = cur.split(/[\\/]+/);
    const seps = cur.match(/[\\/]+/g) || [];
    const idx = parts.lastIndexOf(".pnpm");
    if (idx <= 0 || idx - 1 >= parts.length) break;
    if (parts[idx - 1] !== "node_modules") break;
    const glue = seps.length ? seps[0] : sep;
    cur = parts.slice(0, idx).join(glue);
  }
  return cur;
}

function findProfileNodeModules(from) {
  const found = findNodeModulesDir(from);
  return found ? escapePnpmStore(found) : null;
}

function dshHomeFromEnv(env = process.env) {
  const raw = typeof env.DSH_HOME === "string" ? env.DSH_HOME.trim() : "";
  return raw ? resolve(raw) : join(homedir(), ".dsh");
}

function runningProfileNodeModules(env = process.env, selfNodeModules = null) {
  const explicitDir = typeof env.DSH_PROFILE_DIR === "string" ? env.DSH_PROFILE_DIR.trim() : "";
  if (explicitDir) {
    const nm = join(resolve(explicitDir), "node_modules");
    try {
      if (existsSync(nm)) return nm;
    } catch {
      
    }
  }
  const name = typeof env.DSH_PROFILE === "string" ? env.DSH_PROFILE.trim() : "";
  if (!name) return null;
  let home;
  try {
    const profilesRoot = selfNodeModules ? pickProfilesRoot(selfNodeModules) : null;
    home =
      profilesRoot && basename(profilesRoot).toLowerCase() === "profiles"
        ? dirname(profilesRoot)
        : dshHomeFromEnv(env);
  } catch {
    home = dshHomeFromEnv(env);
  }
  const nm = join(home, "profiles", name, "node_modules");
  try {
    return existsSync(nm) ? nm : null;
  } catch {
    return null;
  }
}

function resolveProfileNodeModules(env = process.env, selfLibDir = SELF_LIB_DIR) {
  const explicit = typeof env.DSH_UC_PROFILE_NODE_MODULES === "string" ? env.DSH_UC_PROFILE_NODE_MODULES.trim() : "";
  if (explicit) return resolve(explicit);
  const selfNodeModules = findProfileNodeModules(selfLibDir);
  if (!selfNodeModules) return join(homedir(), ".dsh", "profiles", "node_modules");
  let root;
  try {
    root = pickProfilesRoot(selfNodeModules);
  } catch {
    root = null;
  }
  if (root && basename(root).toLowerCase() === "profiles") return selfNodeModules;
  return runningProfileNodeModules(env, selfNodeModules) || selfNodeModules;
}




function pickProfilesRoot(profileNodeModules) {
  const owner = dirname(profileNodeModules);
  if (basename(owner).toLowerCase() === "profiles") return owner;
  const grand = dirname(owner);
  if (basename(grand).toLowerCase() === "profiles") return grand;
  return owner;
}


function pickDshHome(envHome, profileNodeModules) {
  const profilesRoot = pickProfilesRoot(profileNodeModules);
  if (basename(profilesRoot).toLowerCase() === "profiles") return dirname(profilesRoot);
  const raw = typeof envHome === "string" ? envHome.trim() : "";
  if (raw) return resolve(raw);
  return join(homedir(), ".dsh");
}

const PROFILE_NODE_MODULES = resolveProfileNodeModules(process.env, SELF_LIB_DIR);
const PROFILES_ROOT = pickProfilesRoot(PROFILE_NODE_MODULES);

const DSH_HOME = pickDshHome(process.env.DSH_HOME, PROFILE_NODE_MODULES);


const STATE_FILE = join(DSH_HOME, "dsh-update-checker-state.json");


const BACKUP_DIR_DEFAULT = join(DSH_HOME, "dsh-update-checker-backups");

const LEGACY_PLUGIN_BACKUP_ROOT = join(PROFILE_NODE_MODULES, ".dsh-plugin-backups");

const RESTART_LOG = join(DSH_HOME, "dsh-update-checker-restart.log");
const RESTART_RESULT = join(DSH_HOME, "dsh-update-checker-restart-result.json");
const RESTART_RELAUNCH_OUT = join(DSH_HOME, "dsh-update-checker-relaunch.out.log");
const RESTART_RELAUNCH_ERR = join(DSH_HOME, "dsh-update-checker-relaunch.err.log");

const OPS_LOG = join(DSH_HOME, "dsh-update-checker-ops.log");

const UPDATE_PROGRESS_FILE = join(DSH_HOME, "dsh-update-checker-update-progress.json");

const UPDATE_LOCK_FILE = join(DSH_HOME, "dsh-update-checker-update.lock");

const PROGRESS_STALE_MS = 10 * 60 * 1000;

const LOCK_GRACE_MS = 120000;

const WORKER_START_GRACE_MS = 25000;

const UC_TMP_PREFIX = ".dsh-uc-";

const INSTANCE_ID = `${process.pid}-${Date.now().toString(36)}`;

const INSTANCE_STARTED_AT = Date.now();

let lastMountReport = null;

const DESKTOP_FEED_TIMEOUT_MS = 15000;

const DESKTOP_RESTART_GUIDE_WIN = "桌面端由 Electron 管理：请从任务栏托盘菜单选择「退出 DeepSeek Harness」，再重新打开应用；插件更新在重启后生效。";

const DESKTOP_RESTART_GUIDE_POSIX = "桌面端由 Electron 管理：请退出 DeepSeek Harness 应用后重新打开；插件更新在重启后生效。";

function yamlBlockScalar(lines, startIndex, folded) {
  const collected = [];
  let indent = null;
  for (let i = startIndex; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim() === "") {
      collected.push("");
      continue;
    }
    const lead = /^(\s+)/.exec(line);
    if (!lead) break;
    if (indent === null) indent = lead[1].length;
    if (lead[1].length < indent) break;
    collected.push(line.slice(indent));
  }
  while (collected.length && collected[collected.length - 1] === "") collected.pop();
  return folded ? collected.join(" ").trim() : collected.join("\n");
}

function yamlScalarAt(lines, index) {
  const m = /^([A-Za-z0-9_.-]+):\s*(.*)?$/.exec(lines[index]);
  if (!m) return null;
  const raw = String(m[2] === undefined ? "" : m[2]).trim();
  if (raw === "" ) return "";
  if (raw === ">" || raw === ">-" || raw === ">+") return yamlBlockScalar(lines, index + 1, true);
  if (raw === "|" || raw === "|-" || raw === "|+") return yamlBlockScalar(lines, index + 1, false);
  if (raw.length >= 2) {
    const first = raw[0];
    const last = raw[raw.length - 1];
    if ((first === "'" && last === "'") || (first === '"' && last === '"')) return raw.slice(1, -1);
  }
  return raw;
}

function yamlTopLevelMap(text) {
  const lines = String(text === null || text === undefined ? "" : text).split(/\r?\n/);
  const map = {};
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim() === "" || /^\s/.test(line) || line.trimStart().startsWith("#")) continue;
    const m = /^([A-Za-z0-9_.-]+):/.exec(line);
    if (!m) continue;
    const value = yamlScalarAt(lines, i);
    if (value === null) continue;
    map[m[1]] = value;
  }
  return map;
}

function parseDesktopUpdateSource(text) {
  const map = yamlTopLevelMap(text);
  return {
    provider: typeof map.provider === "string" && map.provider ? map.provider : null,
    url: typeof map.url === "string" && map.url ? map.url : null,
    channel: typeof map.channel === "string" && map.channel ? map.channel : null,
    owner: typeof map.owner === "string" && map.owner ? map.owner : null,
    repo: typeof map.repo === "string" && map.repo ? map.repo : null,
    updaterCacheDirName:
      typeof map.updaterCacheDirName === "string" && map.updaterCacheDirName ? map.updaterCacheDirName : null,
  };
}

function parseDesktopFeed(text) {
  const map = yamlTopLevelMap(text);
  if (!map.version) {
    const m = /(^|\n)\s*version:\s*([^\n]+)/.exec(String(text === null || text === undefined ? "" : text));
    if (m) map.version = m[2].trim().replace(/^['"]|['"]$/g, "");
  }
  const version = typeof map.version === "string" ? map.version.trim() : "";
  const stagingRaw = typeof map.stagingPercentage === "string" ? Number(map.stagingPercentage.trim()) : NaN;
  return {
    version: version || null,
    releaseDate: typeof map.releaseDate === "string" && map.releaseDate ? map.releaseDate : null,
    url: typeof map.path === "string" && map.path ? map.path : null,
    sha512: typeof map.sha512 === "string" && map.sha512 ? map.sha512 : null,
    stagingPercentage: Number.isFinite(stagingRaw) ? stagingRaw : null,
    stagingUserId: typeof map.stagingUserId === "string" && map.stagingUserId ? map.stagingUserId : null,
  };
}

function desktopStagingBucket(guid) {
  const hex = String(guid || "").replace(/[^0-9a-fA-F]/g, "");
  if (hex.length < 26) return null;
  const hi = Number.parseInt(hex.slice(24, 26), 16);
  if (!Number.isFinite(hi)) return null;
  const wide = Number.parseInt(hex.slice(24, 32) || "0", 16);
  return {
    ratio: hi / 255,
    wideRatio: Number.isFinite(wide) ? wide / 0xffffffff : null,
  };
}

function desktopStagingState(feed) {
  const raw = feed ? feed.stagingPercentage : null;
  const hasRaw = raw !== null && raw !== undefined && String(raw).trim() !== "";
  const numeric = hasRaw ? Number(raw) : NaN;
  const percentage = Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : 100;
  const state = {
    percentage,
    gated: percentage < 100,
    inRollout: true,
    computedPercent: null,
    userId: null,
    source: null,
    note: null,
  };
  if (!state.gated) return state;
  const userId = readDesktopStagingUserId(feed);
  if (!userId) {
    state.inRollout = null;
    state.note = `该版本为灰度发布（${percentage}%），本机没有 .updaterId，无法复刻灰度判定；仍按有新版本提示`;
    return state;
  }
  state.userId = userId;
  state.source = userId === (feed && feed.stagingUserId ? feed.stagingUserId : null) ? "feed" : "file";
  const bucket = desktopStagingBucket(userId);
  if (!bucket) {
    state.inRollout = null;
    state.note = `该版本为灰度发布（${percentage}%），.updaterId 无法解析；仍按有新版本提示`;
    return state;
  }
  state.computedPercent = Math.round(bucket.ratio * 1000) / 10;
  const primary = bucket.ratio < percentage / 100;
  const secondary = bucket.wideRatio === null ? null : bucket.wideRatio < percentage / 100;
  if (secondary === null || secondary === primary) {
    state.inRollout = primary;
    state.note = primary
      ? `该版本为灰度发布（${percentage}%），本机位于灰度桶内（${state.computedPercent}%）`
      : `该版本为灰度发布（${percentage}%），本机不在灰度桶内（${state.computedPercent}%），桌面端不会推送`;
    return state;
  }
  state.inRollout = null;
  state.note = `该版本为灰度发布（${percentage}%），两种灰度算法结论不一致，无法确定本机是否在灰度桶内`;
  return state;
}

function desktopFeedName(channel, platform = process.platform) {
  const name = String(channel || "").trim() || "latest";
  if (platform === "darwin") return `${name}-mac`;
  if (platform === "linux") return `${name}-linux`;
  return name;
}

function desktopFeedUrl(baseUrl, channel, platform = process.platform) {
  const base = String(baseUrl || "").trim();
  if (!base) return null;
  const normalized = base.endsWith("/") ? base : base + "/";
  return new URL(`${desktopFeedName(channel, platform)}.yml`, normalized).href;
}

function desktopFeedUrlCandidates(baseUrl, channel, platform = process.platform) {
  const preferred = desktopFeedUrl(baseUrl, channel, platform);
  if (!preferred) return [];
  const bare = desktopFeedUrl(baseUrl, channel, "win32");
  return bare && bare !== preferred ? [preferred, bare] : [preferred];
}

function detectDesktopRuntime(facts = {}) {
  const env = facts.env || {};
  const versions = facts.versions || {};
  const argv = facts.argv || [];
  const exists = typeof facts.exists === "function" ? facts.exists : () => false;
  const explicitResources = typeof facts.resourcesPath === "string" && facts.resourcesPath ? facts.resourcesPath : null;
  const electron = typeof versions.electron === "string" && versions.electron ? versions.electron : null;
  const entry = typeof argv[1] === "string" && argv[1] ? argv[1] : null;
  const hostEntry = entry && /[\\/]dsh-desktop-host[\\/]lib[\\/]index\.js$/i.test(entry) ? entry : null;
  const forced = String(env.DSH_UC_FORCE_PLATFORM || "").trim().toLowerCase();
  const envRuntimeDir = String(env.DSH_UC_RUNTIME_DIR || "").trim();
  const envResourcesDir = String(env.DSH_UC_RESOURCES_DIR || "").trim();
  let runtimeDir = null;
  if (hostEntry) runtimeDir = hostEntry.split(/[\\/]node_modules[\\/]/)[0] || null;
  if (!runtimeDir && envRuntimeDir) runtimeDir = resolve(envRuntimeDir);
  let resourcesDir = explicitResources || envResourcesDir || null;
  if (!resourcesDir && runtimeDir) {
    const idx = runtimeDir.toLowerCase().lastIndexOf("app.asar");
    if (idx > 0) resourcesDir = runtimeDir.slice(0, idx).replace(/[\\/]+$/, "");
  }
  const desktopHosted = electron !== null || hostEntry !== null;
  const isDesktop = forced === "desktop" || (forced !== "web" && desktopHosted);
  const appUpdateFile = resourcesDir ? join(resourcesDir, "app-update.yml") : null;
  const appPackageFiles = [];
  if (resourcesDir) {
    appPackageFiles.push(join(resourcesDir, "app.asar", "package.json"));
    appPackageFiles.push(join(resourcesDir, "app", "package.json"));
  }
  if (runtimeDir) {
    appPackageFiles.push(join(runtimeDir, "package.json"));
    appPackageFiles.push(resolve(runtimeDir, "..", "package.json"));
  }
  return {
    platform: isDesktop ? "desktop" : "web",
    desktop: isDesktop,
    electron,
    electronVersion: electron,
    runAsNode: String(env.ELECTRON_RUN_AS_NODE || "") === "1",
    desktopHost: hostEntry !== null,
    entry: hostEntry || entry,
    runtimeDir,
    resourcesDir,
    appRoot: resourcesDir ? dirname(resourcesDir) : null,
    appPackageFiles,
    appUpdateFile,
    updateSourceAvailable: Boolean(appUpdateFile && exists(appUpdateFile)),
  };
}

const RUNTIME = detectDesktopRuntime({
  env: process.env,
  versions: process.versions,
  argv: process.argv,
  resourcesPath: process.resourcesPath,
  exists: existsSync,
});

const IS_DESKTOP = RUNTIME.platform === "desktop";

let desktopVersionCache;

function readDesktopAppVersion() {
  const forced = String(process.env.DSH_UC_APP_VERSION || "").trim();
  if (forced) return forced;
  if (desktopVersionCache !== undefined) return desktopVersionCache;
  desktopVersionCache = null;
  for (const file of RUNTIME.appPackageFiles) {
    try {
      const pkg = JSON.parse(stripBom(readFileSync(file, "utf8")));
      if (typeof pkg.version === "string" && pkg.version) {
        desktopVersionCache = pkg.version;
        return desktopVersionCache;
      }
    } catch {
      continue;
    }
  }
  return null;
}

let desktopAppNameCache;

function readDesktopAppName() {
  if (desktopAppNameCache !== undefined) return desktopAppNameCache;
  desktopAppNameCache = null;
  for (const file of RUNTIME.appPackageFiles) {
    try {
      const pkg = JSON.parse(stripBom(readFileSync(file, "utf8")));
      const name = [pkg.productName, pkg.name].find((v) => typeof v === "string" && v.trim());
      if (name) {
        desktopAppNameCache = name.trim();
        return desktopAppNameCache;
      }
    } catch {
      continue;
    }
  }
  return null;
}

function desktopStagingIdPath() {
  const forced = String(process.env.DSH_UC_UPDATER_ID_PATH || "").trim();
  if (forced) return forced;
  const name = readDesktopAppName();
  if (!name) return null;
  if (process.platform === "darwin") {
    return join(homedir(), "Library", "Application Support", name, ".updaterId");
  }
  if (process.platform === "win32") {
    const appData = String(process.env.APPDATA || "").trim() || join(homedir(), "AppData", "Roaming");
    return join(appData, name, ".updaterId");
  }
  const xdg = String(process.env.XDG_CONFIG_HOME || "").trim() || join(homedir(), ".config");
  return join(xdg, name, ".updaterId");
}

function readDesktopStagingUserId(feed) {
  const fromFeed = feed && typeof feed.stagingUserId === "string" ? feed.stagingUserId.trim() : "";
  if (fromFeed) return fromFeed;
  const file = desktopStagingIdPath();
  if (!file) return null;
  try {
    const raw = stripBom(readFileSync(file, "utf8")).trim();
    return raw || null;
  } catch {
    return null;
  }
}

let desktopFeedCache = null;

async function readDesktopFeed(force, deps = {}) {
  const fetchImpl = deps.fetchImpl || fetch;
  const readText = deps.readText || ((p) => readFile(p, "utf8"));
  const now = Date.now();
  if (!force && desktopFeedCache && now - desktopFeedCache.at < CHECK_TTL_MS) return desktopFeedCache;
  const platform = deps.platform || process.platform;
  const overrideUrl = String(process.env.DSH_UC_FEED_URL || "").trim();
  let feedUrl = overrideUrl || null;
  let provider = "generic";
  let channel = null;
  let baseUrl = null;
  let candidates = [];
  let ghDerived = null;
  if (feedUrl) {
    const m = /([^\\/]+)\.ya?ml$/i.exec(feedUrl);
    channel = m ? m[1] : "override";
    provider = "override";
    candidates = [feedUrl];
  } else {
    if (!RUNTIME.appUpdateFile) {
      throw Object.assign(new Error("desktop update source not found (app-update.yml)"), { code: "E_DESKTOP_SOURCE" });
    }
    const src = parseDesktopUpdateSource(await readText(RUNTIME.appUpdateFile));
    const providerName = String(src.provider || "generic").toLowerCase();
    if (!src.url) {
      if (providerName === "github" && src.owner && src.repo) {
        const overrideBase = String(process.env.DSH_UC_DESKTOP_GH_FEED_BASE || "").trim();
        const derivedBase =
          overrideBase || `https://github.com/${src.owner}/${src.repo}/releases/latest/download/`;
        provider = "github";
        channel = "latest";
        baseUrl = derivedBase;
        candidates = desktopFeedUrlCandidates(derivedBase, "latest", platform);
        feedUrl = candidates[0] || null;
        ghDerived = { owner: src.owner, repo: src.repo, base: derivedBase };
      } else {
        const selfManaged =
          ["gitlab", "bitbucket"].includes(providerName) || Boolean(src.owner && src.repo);
        if (selfManaged) {
          throw Object.assign(
            new Error(
              `desktop app-update.yml uses provider "${src.provider || "unknown"}" (owner/repo, no feed url): the Electron app manages its own updates, so there is no feed for this plugin to read`
            ),
            {
              code: "E_DESKTOP_MANAGED",
              provider: src.provider || "unknown",
              owner: src.owner,
              repo: src.repo,
            }
          );
        }
        throw Object.assign(new Error("desktop update source has no url in app-update.yml"), {
          code: "E_DESKTOP_SOURCE",
        });
      }
    } else {
      provider = src.provider || "generic";
      channel = src.channel || "latest";
      baseUrl = src.url;
      candidates = desktopFeedUrlCandidates(src.url, channel, platform);
      feedUrl = candidates[0] || null;
    }
  }
  let feed = null;
  let feedError = null;
  try {
    for (let i = 0; i < candidates.length; i += 1) {
      const candidate = candidates[i];
      try {
        const res = await fetchImpl(candidate, {
          headers: { accept: "text/yaml, text/plain, application/octet-stream, */*" },
          signal: AbortSignal.timeout(DESKTOP_FEED_TIMEOUT_MS),
        });
        if (!res.ok) {
          throw Object.assign(new Error(`desktop update feed HTTP ${res.status}`), {
            status: res.status,
            feedUrl: candidate,
            attempts: candidates.slice(),
            code: "E_DESKTOP_FEED",
          });
        }
        feed = parseDesktopFeed(await res.text());
        feedUrl = candidate;
        break;
      } catch (err) {
        if (!feedError) feedError = err;
        const fallback = candidates[i + 1] || null;
        if (!fallback || !err || err.status !== 404) {
          const reported = feedError || err;
          if (reported !== err && err) {
            reported.attempts = candidates.slice();
            reported.lastError = String((err && err.message) || err);
          }
          throw reported;
        }
        await opsLog({
          op: "main-update-desktop-feed-fallback",
          status: err.status,
          from: candidate,
          to: fallback,
          platform,
        });
      }
    }
  } catch (err) {
    if (!ghDerived) throw err;
    throw Object.assign(
      new Error(
        `desktop app-update.yml uses provider "github" for ${ghDerived.owner}/${ghDerived.repo}, but this app publishes no electron-updater manifest (${err && err.message ? err.message : err}): the Electron app manages its own updates`
      ),
      {
        code: "E_DESKTOP_MANAGED",
        provider: "github",
        owner: ghDerived.owner,
        repo: ghDerived.repo,
        feedUrl,
        derived: true,
        lastError: String((err && err.message) || err),
      }
    );
  }
  if (!feed) throw feedError || new Error("desktop update feed unavailable");
  if (!feed.version) throw new Error("desktop update feed carries no version");
  desktopFeedCache = {
    at: now,
    provider,
    channel,
    feedUrl,
    baseUrl,
    version: feed.version,
    releaseDate: feed.releaseDate,
    downloadUrl: feed.url,
    current: readDesktopAppVersion(),
    stagingPercentage: feed.stagingPercentage,
    stagingUserId: feed.stagingUserId,
    staging: desktopStagingState(feed),
  };
  return desktopFeedCache;
}

function desktopRestartGuide() {
  return process.platform === "win32" ? DESKTOP_RESTART_GUIDE_WIN : DESKTOP_RESTART_GUIDE_POSIX;
}

function desktopPackageManager() {
  if (!IS_DESKTOP) return null;
  const pnpmEntry = typeof process.argv[5] === "string" ? process.argv[5] : null;
  const binDir = typeof process.argv[6] === "string" ? process.argv[6] : null;
  if (!pnpmEntry || !/\.(?:mjs|cjs|js)$/i.test(pnpmEntry)) return null;
  try {
    if (!existsSync(pnpmEntry)) return null;
  } catch {
    return null;
  }
  const nodeExe = process.execPath;
  const env = {
    ELECTRON_RUN_AS_NODE: "1",
    DSH_DESKTOP_NODE_EXECUTABLE: nodeExe,
  };
  if (binDir) env.PATH = `${binDir}${delimiter}${process.env.PATH || ""}`;
  return { pnpmEntry, nodeExe, binDir, env, source: "desktop-bundled" };
}

function desktopNodeEnv(nodeExe) {
  if (!IS_DESKTOP || !nodeExe) return null;
  if (resolve(nodeExe).toLowerCase() !== resolve(process.execPath).toLowerCase()) return null;
  return { ELECTRON_RUN_AS_NODE: "1" };
}

let profileLinkerCache = { dir: null, at: 0, linker: null };

function readProfileLinker(profileDir, ttlMs = 30000, now = Date.now()) {
  if (!profileDir) return null;
  if (profileLinkerCache.dir === profileDir && now - profileLinkerCache.at < ttlMs) {
    return profileLinkerCache.linker;
  }
  let linker = null;
  try {
    const raw = readFileSync(join(profileDir, "node_modules", ".modules.yaml"), "utf8");
    const m = /^\s*nodeLinker\s*:\s*["']?([A-Za-z0-9_-]+)["']?\s*$/m.exec(raw);
    if (m) linker = m[1];
  } catch {
    linker = null;
  }
  profileLinkerCache = { dir: profileDir, at: now, linker };
  return linker;
}

function profileRuntimeWarnings(profileDir, linker) {
  if (linker !== "isolated") return [];
  return [
    {
      code: "profile-isolated-linker",
      profileDir: profileDir || null,
      message:
        "This profile uses pnpm's isolated layout (node_modules/.pnpm): plugin entries are symlinks. The list now resolves them, but a later `pnpm install` in the profile may relink a plugin directory after an update.",
    },
  ];
}

function desktopRuntimeInfo() {
  const profileDir = runningProfileDir();
  const profileLinker = readProfileLinker(profileDir);
  const info = {
    platform: RUNTIME.platform,
    managedBy: IS_DESKTOP ? "electron" : "npm",
    profileDir,
    profileNodeModules: PROFILE_NODE_MODULES,
    profileLinker,
    warnings: profileRuntimeWarnings(profileDir, profileLinker),
  };
  if (!IS_DESKTOP) {
    info.electron = null;
    return info;
  }
  return {
    ...info,
    electron: RUNTIME.electron,
    runAsNode: RUNTIME.runAsNode,
    desktopHost: RUNTIME.desktopHost,
    appVersion: readDesktopAppVersion(),
    appRoot: RUNTIME.appRoot,
    resourcesDir: RUNTIME.resourcesDir,
    runtimeDir: RUNTIME.runtimeDir,
    appUpdateFile: RUNTIME.appUpdateFile,
    updateSourceAvailable: RUNTIME.updateSourceAvailable,
    updateChannel: desktopFeedCache ? desktopFeedCache.channel : null,
    feedUrl: desktopFeedCache ? desktopFeedCache.feedUrl : null,
    restartGuide: desktopRestartGuide(),
  };
}

function desktopOwnedPayload(extra = {}) {
  return {
    ok: false,
    code: "E_DESKTOP_OWNED",
    action: "open-native-update",
    error:
      "桌面端内核随签名应用一起分发（resources/app.asar），不能用 npm 覆盖安装；请在应用内更新：点击「打开更新窗口」或使用应用菜单「检查更新…」。",
    ...extra,
  };
}

function desktopGuardUpdate(res, feed) {
  return json(
    res,
    409,
    desktopOwnedPayload({
      version: feed ? feed.version : null,
      installed: readDesktopAppVersion(),
      channel: feed ? feed.channel : null,
      feedUrl: feed ? feed.feedUrl : null,
    })
  );
}

async function findCompositionFile() {
  const running = runningProfileDir();
  if (running) {
    const own = join(running, "cordis.patch.yml");
    try {
      await readFile(own, "utf8");
      return own;
    } catch {
      
    }
  }
  const defaultFile = join(PROFILES_ROOT, "web", "cordis.patch.yml");
  try {
    await readFile(defaultFile, "utf8");
    return defaultFile;
  } catch {
    
  }
  try {
    const dirs = await readdir(PROFILES_ROOT, { withFileTypes: true });
    for (const d of dirs) {
      if (!d.isDirectory()) continue;
      const f = join(PROFILES_ROOT, d.name, "cordis.patch.yml");
      try {
        const raw = await readFile(f, "utf8");
        if (raw.includes(SELF)) return f;
      } catch {
        
      }
    }
  } catch {
    
  }
  return defaultFile;
}









const DEPLOY_ROOT_CANDIDATES = [process.cwd()];


















let nodeExeCache = null;
let npmCliCache = null;







function buildNodeExeCandidates(execPath, env) {
  const e = env || process.env;
  const exeBase = String(execPath || "").split(/[\\/]/).pop().toLowerCase();
  const looksNode =
    /^node(\.exe)?$/.test(exeBase) ||
    (exeBase.includes("node") && !exeBase.includes("electron") && !exeBase.includes("chrome"));
  const cands = [];
  if (looksNode && execPath) cands.push(execPath);
  if (execPath) {
    const dir = dirname(execPath);
    cands.push(join(dir, "node.exe"));
    cands.push(join(dir, "..", "node.exe"));
  }
  if (e.NODE) cands.push(e.NODE);
  if (e.npm_node_execpath) cands.push(e.npm_node_execpath);
  const pf = e.ProgramFiles || "C:\\Program Files";
  const pf86 = e["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  cands.push(join(pf, "nodejs", "node.exe"));
  cands.push(join(pf86, "nodejs", "node.exe"));
  if (e.LOCALAPPDATA) cands.push(join(e.LOCALAPPDATA, "Programs", "nodejs", "node.exe"));
  cands.push("C:\\nodejs\\node.exe");
  const seen = new Set();
  return cands.filter((c) => (seen.has(c) ? false : (seen.add(c), true)));
}




function npmCliCandidates(exeDir, opts = {}) {
  const platform = opts.platform || process.platform;
  const major = opts.nodeMajor || String(process.versions.node || "").split(".")[0];
  const prefix = opts.prefix || process.env.npm_config_prefix || process.env.NPM_CONFIG_PREFIX || "";
  const dirs = [
    join(exeDir, "node_modules"),
    join(exeDir, "..", "node_modules"),
    join(exeDir, "..", "lib", "node_modules"),
    join(exeDir, "..", "libexec", "lib", "node_modules"),
  ];
  if (major) {
    dirs.push(join(exeDir, "..", "lib", `node_modules_${major}`));
    dirs.push(join(exeDir, "..", `node_modules_${major}`));
  }
  if (platform !== "win32") {
    for (const base of ["/usr/lib", "/usr/local/lib", "/opt/homebrew/lib", "/usr/local/opt/npm/lib"]) {
      dirs.push(join(base, "node_modules"));
      if (major) dirs.push(join(base, `node_modules_${major}`));
    }
  }
  const out = dirs.map((d) => join(d, "npm", "bin", "npm-cli.js"));
  if (prefix) {
    out.push(join(prefix, "node_modules", "npm", "bin", "npm-cli.js"));
    out.push(join(prefix, "lib", "node_modules", "npm", "bin", "npm-cli.js"));
    if (major) out.push(join(prefix, "lib", `node_modules_${major}`, "npm", "bin", "npm-cli.js"));
  }
  const seen = new Set();
  return out.filter((p) => (seen.has(p) ? false : (seen.add(p), true)));
}

function npmShimCandidates(exeDir, env = process.env, platform = process.platform) {
  const win = platform === "win32";
  const out = [];
  for (const d of String(env.PATH || "").split(delimiter).filter(Boolean)) {
    out.push(join(d, win ? "npm.cmd" : "npm"));
  }
  out.push(join(exeDir, win ? "npm.cmd" : "npm"));
  const seen = new Set();
  return out.filter((p) => (seen.has(p) ? false : (seen.add(p), true)));
}

function npmCliFromShim(shimPath) {
  const candidates = [
    join(dirname(shimPath), "node_modules", "npm", "bin", "npm-cli.js"),
    join(dirname(shimPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
  ];
  const major = String(process.versions.node || "").split(".")[0];
  if (major) candidates.push(join(dirname(shimPath), "..", "lib", `node_modules_${major}`, "npm", "bin", "npm-cli.js"));
  return candidates.find((p) => {
    try {
      return existsSync(p);
    } catch {
      return false;
    }
  }) || null;
}

function realNodeFromExecPath(nodePath) {
  try {
    const isBatch = process.platform === "win32" && /\.(cmd|bat)$/i.test(nodePath);
    const r = isBatch
      ? spawnSync(process.env.ComSpec || "cmd.exe", ["/c", nodePath, "-p", "process.execPath"], {
          encoding: "utf8",
          timeout: 8000,
          windowsHide: true,
        })
      : spawnSync(nodePath, ["-p", "process.execPath"], { encoding: "utf8", timeout: 8000, windowsHide: true });
    if (r.status === 0 && r.stdout) {
      const real = String(r.stdout).trim();
      if (real && real !== nodePath && existsSync(real)) return real;
    }
  } catch {
    
  }
  return null;
}

function resolveRealNode(candidate) {
  const exeDir = dirname(candidate);
  const hasNpmBeside = npmCliCandidates(exeDir).some((p) => existsSync(p));
  if (!hasNpmBeside) {
    const real = realNodeFromExecPath(candidate);
    if (real) return real;
  }
  return candidate;
}

function resolveNodeExe() {
  if (nodeExeCache) return nodeExeCache;
  const override = process.env.DSH_UC_NODE_EXE;
  if (override && existsSync(override)) {
    nodeExeCache = resolveRealNode(override);
    return nodeExeCache;
  }
  for (const c of buildNodeExeCandidates(process.execPath, process.env)) {
    try {
      if (existsSync(c)) {
        nodeExeCache = resolveRealNode(c);
        return nodeExeCache;
      }
    } catch {
      
    }
  }
  
  const isWin = process.platform === "win32";
  const names = isWin ? ["node.exe", "node.cmd"] : ["node"];
  for (const d of String(process.env.PATH || "").split(delimiter).filter(Boolean)) {
    for (const nm of names) {
      const p = join(d, nm);
      try {
        if (existsSync(p)) {
          nodeExeCache = resolveRealNode(p);
          return nodeExeCache;
        }
      } catch {
        
      }
    }
  }
  nodeExeCache = process.execPath; 
  return nodeExeCache;
}


function locateNpmCli(exeDir, env = process.env) {
  const hit = npmCliCandidates(exeDir).find((p) => existsSync(p));
  if (hit) return hit;
  for (const shim of npmShimCandidates(exeDir, env)) {
    try {
      if (!existsSync(shim)) continue;
    } catch {
      continue;
    }
    const viaShim = npmCliFromShim(shim);
    if (viaShim) return viaShim;
    try {
      const target = realpathSync(shim);
      const viaReal = npmCliFromShim(target);
      if (viaReal) return viaReal;
    } catch {
      
    }
  }
  const err = new Error(
    `npm-cli.js not found beside Node (${exeDir}). ` +
      `Looked beside the binary, in the distro layout (node_modules, node_modules_<major>, /usr/lib, /usr/local/lib, /opt/homebrew/lib), ` +
      `and through every npm on PATH. If your Node is managed by mise/asdf/nvm, set DSH_UC_NODE_EXE to the real Node binary ` +
      `(e.g. 'mise which node'); in a packaged desktop app there is no npm at all — install Node/npm or set DSH_UC_NODE_EXE.`
  );
  err.code = "ENPMCLI";
  throw err;
}

function getNpmCli() {
  if (npmCliCache) return npmCliCache;
  const exeDir = dirname(resolveNodeExe());
  npmCliCache = locateNpmCli(exeDir);
  return npmCliCache;
}

function safeGetNpmCli() {
  try {
    return getNpmCli();
  } catch {
    return null;
  }
}

const ALLOW_SCRIPTS = "@deepseek-ai/dsh-subprocess-local,koffi,node-pty,@google/genai,protobufjs";

let updateInFlight = false;
let restartScheduled = false;
let restartStartedAt = 0;

let updateStartedAt = 0;

const PLUGIN_UPDATE_LEASE_MS = 90000;
const PLUGIN_UPDATE_BEAT_MS = 15000;

let pluginUpdateLease = null;
let pluginUpdateHeartbeat = null;

function pluginUpdateBusyInfo(now = Date.now()) {
  if (!pluginUpdateLease) return null;
  const silentMs = now - Number(pluginUpdateLease.at || 0);
  const stale = silentMs >= PLUGIN_UPDATE_LEASE_MS;
  return {
    name: pluginUpdateLease.name || null,
    kind: pluginUpdateLease.kind || "update",
    since: Number(pluginUpdateLease.since || 0) || null,
    elapsedMs: Number(pluginUpdateLease.since || 0) ? now - Number(pluginUpdateLease.since) : null,
    leaseMs: PLUGIN_UPDATE_LEASE_MS,
    silentMs,
    stale,
  };
}

function beginPluginUpdate(name, kind, startedAt) {
  if (pluginUpdateHeartbeat) {
    clearInterval(pluginUpdateHeartbeat);
    pluginUpdateHeartbeat = null;
  }
  const since = Number.isFinite(startedAt) ? startedAt : Date.now();
  pluginUpdateLease = { name: name || null, kind: kind || "update", since, at: since };
  pluginUpdateHeartbeat = setInterval(() => {
    if (pluginUpdateLease) pluginUpdateLease.at = Date.now();
  }, PLUGIN_UPDATE_BEAT_MS);
  if (pluginUpdateHeartbeat.unref) pluginUpdateHeartbeat.unref();
}

function endPluginUpdate() {
  if (pluginUpdateHeartbeat) {
    clearInterval(pluginUpdateHeartbeat);
    pluginUpdateHeartbeat = null;
  }
  pluginUpdateLease = null;
}

async function pluginUpdateGate(res, name, kind) {
  const busy = pluginUpdateBusyInfo();
  if (busy && !busy.stale) {
    json(res, 409, {
      ok: false,
      code: "EPLUGINBUSY",
      error: `plugin ${busy.kind} already running: ${busy.name || "?"}`,
      running: busy,
      name,
      retryable: true,
    });
    return true;
  }
  if (busy && busy.stale) {
    await opsLog({
      op: "plugin-update-lease-stale",
      previous: busy.name,
      silentMs: busy.silentMs,
      leaseMs: busy.leaseMs,
    }).catch(() => {});
  }
  beginPluginUpdate(name, kind);
  return false;
}


async function readState() {
  try {
    const data = JSON.parse(await readFile(STATE_FILE, "utf8"));
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

async function writeState(patch) {
  try {
    const cur = await readState();
    await mkdir(DSH_HOME, { recursive: true });
    await writeFile(STATE_FILE, JSON.stringify({ ...cur, ...patch }, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}


async function readSettings() {
  const s = await readState();
  const ds = s.downloadSource;
  return {
    floatingEnabled: s.floatingEnabled !== false,
    notifyEnabled: s.notifyEnabled !== false,
    suppressUpToDate: s.suppressUpToDate === true,
    suppressPluginBanner: s.suppressPluginBanner === true,
    allowPrerelease: s.allowPrerelease === true,
    excludedPlugins: normalizeExcludedPlugins(s.excludedPlugins),
    downloadSource: ds === "npm" || ds === "smart" ? ds : "github",
  };
}

function normalizeExcludedPlugins(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  const seen = new Set();
  for (const x of v) {
    if (typeof x !== "string") continue;
    const t = x.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

async function readExcludedPlugins() {
  return new Set(normalizeExcludedPlugins((await readState()).excludedPlugins));
}

async function writeExcludedPlugin(name, excluded) {
  const cur = normalizeExcludedPlugins((await readState()).excludedPlugins);
  const set = new Set(cur);
  if (excluded) set.add(name);
  else set.delete(name);
  return writeState({ excludedPlugins: Array.from(set) });
}

async function readSuppressUpToDate() {
  return (await readState()).suppressUpToDate === true;
}
async function writeSuppressUpToDate(value) {
  return writeState({ suppressUpToDate: !!value });
}

async function readSuppressPluginBanner() {
  return (await readState()).suppressPluginBanner === true;
}
async function writeSuppressPluginBanner(value) {
  return writeState({ suppressPluginBanner: !!value });
}


function parseVersion(v) {
  const m = String(v || "").trim().match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!m) return null;
  return { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split(".") : [] };
}

function isPrerelease(v) {
  const p = parseVersion(v);
  return !!p && p.pre.length > 0;
}

function releaseChannel(v) {
  const p = parseVersion(v);
  if (!p) return "unknown";
  if (p.pre.length === 0) return "stable";
  const identifier = String(p.pre[0] || "").trim().toLowerCase();
  return identifier || "unknown";
}

function prereleaseGate(installedVersion, targetVersion, allowPrerelease) {
  const from = releaseChannel(installedVersion);
  const to = releaseChannel(targetVersion);
  if (allowPrerelease === true) return { blocked: false, code: null, from, to };
  if (to === "stable" || to === "unknown" || from === "unknown") return { blocked: false, code: null, from, to };
  if (from === to) return { blocked: false, code: null, from, to };
  return { blocked: true, code: "E_PRERELEASE", from, to };
}



function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) {
    if (pa.core[i] !== pb.core[i]) return pa.core[i] > pb.core[i] ? 1 : -1;
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const n = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < n; i++) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    const nx = /^\d+$/.test(x);
    const ny = /^\d+$/.test(y);
    if (nx && ny) return Number(x) > Number(y) ? 1 : -1;
    if (nx) return -1; 
    if (ny) return 1;
    return x > y ? 1 : -1;
  }
  return 0;
}






function satisfies(version, range) {
  const ver = String(version || "").trim();
  const v = parseVersion(ver);
  if (!v) return false;
  const r = String(range || "").trim();
  if (!r) return true;
  return String(r)
    .split("||")
    .some((part) => satisfiesAnd(v, ver, part.trim()));
}

function satisfiesAnd(v, ver, r) {
  
  const hy = r.match(/^(\S+)\s+-\s+(\S+)$/);
  if (hy) {
    const loRaw = hy[1].trim();
    const hiRaw = hy[2].trim();
    const allowPre = [loRaw, hiRaw].some((p) => {
      const ps = parseVersion(String(p).replace(/^[<>=^~]+/, ""));
      return !!ps && ps.pre.length > 0 && ps.core[0] === v.core[0] && ps.core[1] === v.core[1] && ps.core[2] === v.core[2];
    });
    const lo = expandPartial(loRaw);
    const loOk = satisfiesSingle(v, ver, ">=" + lo, allowPre);
    let hiOk = false;
    if (/^\d+$/.test(hiRaw)) hiOk = satisfiesSingle(v, ver, "<" + (Number(hiRaw) + 1) + ".0.0", allowPre);
    else if (/^\d+\.\d+$/.test(hiRaw)) {
      const [a, b] = hiRaw.split(".");
      hiOk = satisfiesSingle(v, ver, "<" + a + "." + (Number(b) + 1) + ".0", allowPre);
    } else hiOk = satisfiesSingle(v, ver, "<=" + expandPartial(hiRaw), allowPre);
    return loOk && hiOk;
  }
  const parts = r.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return true;
  
  const allowPre = parts.some((p) => {
    const ps = parseVersion(String(p).replace(/^[<>=^~]+/, ""));
    return !!ps && ps.pre.length > 0 && ps.core[0] === v.core[0] && ps.core[1] === v.core[1] && ps.core[2] === v.core[2];
  });
  return parts.every((p) => satisfiesSingle(v, ver, p, allowPre));
}


function expandPartial(spec) {
  const m = String(spec || "").trim().match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/);
  if (!m) return spec;
  if (m[3] !== undefined) return spec;
  return m[2] === undefined ? `${m[1]}.x` : `${m[1]}.${m[2]}.x`;
}


function preAllowed(v, spec) {
  if (v.pre.length === 0) return true;
  const ps = parseVersion(String(spec || "").replace(/^[<>=^~]+/, ""));
  if (!ps) return false;
  if (ps.pre.length === 0) return false;
  return ps.core[0] === v.core[0] && ps.core[1] === v.core[1] && ps.core[2] === v.core[2];
}

function matchesPartial(v, spec, allowPre) {
  if (!allowPre && !preAllowed(v, spec)) return false;
  if (spec === "*" || spec === "x" || spec === "X" || spec === "") return true;
  const m = String(spec).match(/^(\d+)\.?(\d+)?\.?(\d+)?[xX*]?$/);
  if (!m) return false;
  if (m[1] !== undefined && Number(m[1]) !== v.core[0]) return false;
  if (m[2] !== undefined && Number(m[2]) !== v.core[1]) return false;
  if (m[3] !== undefined && Number(m[3]) !== v.core[2]) return false;
  return true;
}

function satisfiesSingle(v, ver, compRaw, allowPre) {
  const comp = String(compRaw || "").trim().replace(/^v/i, "");
  if (!comp || comp === "*" || comp === "x" || comp === "X") {
    return allowPre ? true : preAllowed(v, comp);
  }
  const m = comp.match(/^(<=|>=|<|>|=|~|\^)?(.*)$/);
  let op = m[1] || "=";
  let spec = m[2].trim();
  if (!spec) {
    if (op === "=" || op === "") return true;
    return false;
  }
  
  if (!/^[<>=^~]/.test(comp)) {
    if (/[xX*]/.test(comp)) return matchesPartial(v, comp, allowPre);
    const mm = comp.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/);
    if (mm) return matchesPartial(v, comp, allowPre);
  }
  
  const mm2 = spec.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?$/);
  const specHadMinor = !!(mm2 && mm2[2] !== undefined);
  if (mm2 && mm2[3] === undefined) {
    const a = mm2[1];
    const b = mm2[2] === undefined ? "0" : mm2[2];
    if (op === ">" && mm2[2] !== undefined) {
      op = ">=";
      spec = `${a}.${Number(b) + 1}.0`;
    } else if (op === ">" && mm2[2] === undefined) {
      op = ">=";
      spec = `${Number(a) + 1}.0.0`;
    } else {
      spec = `${a}.${b}.0`;
    }
  }
  if (/[xX*]/.test(spec)) return matchesPartial(v, spec, allowPre);
  const target = parseVersion(spec);
  if (!target) return false;
  if (!allowPre && !preAllowed(v, spec)) return false;
  const c = compareVersions(ver, spec);
  switch (op) {
    case "=":
      return c === 0;
    case "<":
      return c < 0;
    case ">":
      return c > 0;
    case "<=":
      return c <= 0;
    case ">=":
      return c >= 0;
    case "~": {
      
      const [mj, mn] = target.core;
      if (!specHadMinor) return c >= 0 && v.core[0] === mj;
      return c >= 0 && v.core[0] === mj && v.core[1] === mn;
    }
    case "^": {
      
      const [mj, mn, pt] = target.core;
      if (mj > 0) return c >= 0 && v.core[0] === mj;
      if (mn > 0) return c >= 0 && v.core[0] === 0 && v.core[1] === mn;
      return c >= 0 && v.core[0] === 0 && v.core[1] === 0 && v.core[2] === pt;
    }
    default:
      return false;
  }
}



function pickNpmLatest(doc) {
  const tags = (doc && doc["dist-tags"]) || {};
  const versions = Object.keys((doc && doc.versions) || {});
  if (!versions.length) return null;
  const stable = versions.filter((v) => !isPrerelease(v)).sort((a, b) => compareVersions(b, a));
  if (stable.length) return stable[0];
  const tagged = tags.latest;
  if (tagged && versions.includes(tagged)) return tagged;
  return versions.slice().sort((a, b) => compareVersions(b, a))[0];
}





function pickMainLatest(doc, allowPre) {
  const versions = Object.keys((doc && doc.versions) || {});
  if (!versions.length) return null;
  if (allowPre) return versions.slice().sort((a, b) => compareVersions(b, a))[0];
  const stable = versions.filter((v) => !isPrerelease(v)).sort((a, b) => compareVersions(b, a));
  if (stable.length) return stable[0];
  return versions.slice().sort((a, b) => compareVersions(b, a))[0];
}



function mainTagToVersion(tag) {
  const s = String(tag || "").trim().replace(/^dsh-?/i, "").replace(/^v/i, "");
  return /^\d+\.\d+\.\d+/.test(s) ? s : null;
}


function deriveRisk(from, to) {
  const p = parseVersion(from);
  const q = parseVersion(to);
  if (!p || !q) return "unknown";
  const c = compareVersions(from, to);
  if (c === 0) return "same";
  if (q.pre.length > 0 && q.core[0] === p.core[0] && q.core[1] === p.core[1] && q.core[2] === p.core[2]) return "pre";
  if (q.core[0] !== p.core[0]) return "major";
  if (q.core[1] !== p.core[1]) return "minor";
  return "patch";
}







function deriveStatus(installed, target, hasSource) {
  if (!hasSource || !target) return "error";
  if (!installed) return "latest";
  const c = compareVersions(installed, target);
  if (c > 0) return "rollback";
  if (c < 0) return "update";
  return "latest";
}


function tagToVersion(tag) {
  const s = String(tag || "").trim().replace(/^v/i, "");
  return /^\d+\.\d+\.\d+/.test(s) ? s : null;
}







let npmGlobalRootCache = null;
let npmGlobalRootProbeAt = 0;
async function probeNpmGlobalRoot() {
  const now = Date.now();
  if (now - npmGlobalRootProbeAt < 60000) return npmGlobalRootCache; 
  npmGlobalRootProbeAt = now;
  if (process.env.DSH_UC_NPM_GLOBAL_ROOT) {
    npmGlobalRootCache = dirname(process.env.DSH_UC_NPM_GLOBAL_ROOT);
    return npmGlobalRootCache;
  }
  try {
    const { stdout } = await runNpm(["root", "-g"], { timeout: 15000, maxBuffer: 1024 * 1024 });
    const line = String(stdout || "").trim().split(/\r?\n/)[0];
    npmGlobalRootCache = line ? dirname(line) : null;
  } catch {
    npmGlobalRootCache = null;
  }
  return npmGlobalRootCache;
}







async function deployRootFromLink(link) {
  try {
    const st = await lstat(link);
    if (!st.isSymbolicLink()) return null;
    const rp = await realpath(link);
    const candidate = resolve(rp, "..", "..", "..");
    await readFile(resolve(candidate, "node_modules", PACKAGE, "package.json"), "utf8");
    return candidate;
  } catch {
    return null;
  }
}

async function deployRootFromResolution(bases) {
  for (const base of bases) {
    if (!base) continue;
    try {
      const req = createRequire(join(base, "noop.js"));
      const pkgFile = req.resolve(`${PACKAGE}/package.json`);
      const rp = await realpath(pkgFile);
      const candidate = resolve(dirname(rp), "..", "..", "..");
      await readFile(resolve(candidate, "node_modules", PACKAGE, "package.json"), "utf8");
      return candidate;
    } catch {
      continue;
    }
  }
  return null;
}

function sharedProfileNodeModules() {
  try {
    if (basename(PROFILES_ROOT).toLowerCase() !== "profiles") return null;
    const shared = join(PROFILES_ROOT, "node_modules");
    return resolve(shared) === resolve(PROFILE_NODE_MODULES) ? null : shared;
  } catch {
    return null;
  }
}

async function findDeployRoot() {
  const own = await deployRootFromLink(join(PROFILE_NODE_MODULES, "@deepseek-ai", "dsh"));
  if (own) return own;
  const shared = sharedProfileNodeModules();
  if (shared) {
    const viaAnchor = await deployRootFromLink(join(shared, "@deepseek-ai", "dsh"));
    if (viaAnchor) return viaAnchor;
  }
  const extra = process.env.DSH_DEPLOY_ROOT ? [process.env.DSH_DEPLOY_ROOT] : [];
  const npmGlobalRoot = await probeNpmGlobalRoot();
  for (const root of [...extra, ...DEPLOY_ROOT_CANDIDATES, ...(npmGlobalRoot ? [npmGlobalRoot] : [])]) {
    try {
      await readFile(resolve(root, `node_modules/${PACKAGE}/package.json`), "utf8");
      return root;
    } catch {
      
    }
  }
  const viaResolve = await deployRootFromResolution([
    ...(shared ? [shared] : []),
    PROFILE_NODE_MODULES,
    dirname(PROFILE_NODE_MODULES),
  ]);
  if (viaResolve) return viaResolve;
  return null;
}



async function readLogTail(file, maxBytes = 2000) {
  try {
    const raw = await readFile(file, "utf8");
    const text = raw.trim();
    if (!text) return "";
    return text.length > maxBytes ? text.slice(-maxBytes) : text;
  } catch {
    return "";
  }
}

function isNpxCacheRoot(root) {
  return /(^|[\\/])_npx([\\/]|$)/i.test(String(root || ""));
}

async function restartResultMtime() {
  try {
    const st = await stat(RESTART_RESULT);
    return Number(st.mtimeMs) || 0;
  } catch {
    return 0;
  }
}



function deployType(root) {
  try {
    const pj = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
    if (pj && (pj.name || pj.dependencies || pj.devDependencies || pj.optionalDependencies)) return "local";
  } catch {
    
  }
  return "global";
}


function stripBom(text) {
  const s = String(text == null ? "" : text);
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

function readNpmMajor() {
  try {
    const pj = JSON.parse(readFileSync(join(dirname(dirname(getNpmCli())), "package.json"), "utf8"));
    const n = Number(String(pj.version || "").split(".")[0]);
    return Number.isInteger(n) ? n : null;
  } catch {
    return null;
  }
}


function buildNpmInstallArgs(root, spec) {
  const type = deployType(root);
  const args = ["install"];
  if (type === "global") args.push("-g");
  args.push(spec, "--no-audit", "--no-fund");
  const npmMajor = readNpmMajor();
  if (npmMajor !== null && npmMajor >= 12) args.push(`--allow-scripts=${ALLOW_SCRIPTS}`);
  return { args, type, npmMajor };
}


async function runNpm(args, opts = {}) {
  const nodeExe = resolveNodeExe();
  const cmd = `"${nodeExe}" "${getNpmCli()}" ${args.map((a) => `"${a}"`).join(" ")}`;
  const nodeEnv = desktopNodeEnv(nodeExe);
  return execP(cmd, {
    cwd: opts.cwd,
    timeout: opts.timeout || 600000,
    maxBuffer: opts.maxBuffer || 8 * 1024 * 1024,
    windowsHide: true,
    ...(nodeEnv ? { env: { ...process.env, ...nodeEnv } } : {}),
  });
}







function parseNpmRemoveList(text) {
  const out = [];
  const seen = new Set();
  for (const raw of String(text || "").split(/\r?\n/)) {
    const m = /^remove\s+(\S+?)(?:\s+(\S+))?\s*$/.exec(raw.trim());
    if (!m || !m[1]) continue;
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push({ name: m[1], version: m[2] || null });
  }
  return out;
}

function parseNpmRemoveCount(text) {
  const m = /removed\s+(\d+)\s+packages?/i.exec(String(text || ""));
  return m ? Number(m[1]) : 0;
}

function formatRemovedPackages(list) {
  return (list || []).map((r) => (r && r.version ? `${r.name}@${r.version}` : String((r && r.name) || r)));
}

function assessDryRunRemovals({ text, directDeps, allowRemove } = {}) {
  const removed = parseNpmRemoveList(text);
  const count = parseNpmRemoveCount(text);
  const total = count || removed.length;
  const direct = new Set(directDeps || []);
  const unsafe = removed.filter((r) => direct.has(r.name));
  const summary = formatRemovedPackages(removed);
  if (total === 0) {
    return { plannedRemovals: false, count: 0, removed, unsafe, summary, allowed: true, override: false, reason: null };
  }
  if (allowRemove) {
    return { plannedRemovals: true, count: total, removed, unsafe, summary, allowed: true, override: true, reason: "allowRemove" };
  }
  if (removed.length > 0 && unsafe.length === 0) {
    return { plannedRemovals: true, count: total, removed, unsafe, summary, allowed: true, override: false, reason: "transitive-only" };
  }
  return { plannedRemovals: true, count: total, removed, unsafe, summary, allowed: false, override: false, reason: removed.length === 0 ? "removals-not-listed" : "declared-packages-removed" };
}

async function readDeployDirectDeps(root) {
  const names = new Set();
  try {
    const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
    for (const section of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
      for (const name of Object.keys((pkg && pkg[section]) || {})) names.add(name);
    }
  } catch {
    return names;
  }
  return names;
}

async function dryRunGuard(root, spec, opts = {}) {
  const { args } = buildNpmInstallArgs(root, spec);
  const text = await runNpmWithTimeout([...args, "--dry-run"], root, 45000);
  if (text === null) {
    const warn = "npm dry-run timed out (large dependency tree) — skipped dry-run guard, continuing with backup+verify";
    await opsLog({ op: "main-dryrun-skipped", root, spec, warn });
    return { ok: true, skipped: true, text: warn, removed: [], removals: { count: 0, allowed: true, skipped: true, packages: [] } };
  }
  const directDeps = await readDeployDirectDeps(root);
  const assess = assessDryRunRemovals({ text, directDeps, allowRemove: opts.allowRemove === true });
  const removals = {
    count: assess.count,
    allowed: !!assess.allowed,
    override: !!assess.override,
    reason: assess.reason || null,
    packages: assess.summary,
    declared: formatRemovedPackages(assess.unsafe),
  };
  if (!assess.plannedRemovals) return { ok: true, skipped: false, text, removed: [], removals };
  if (assess.allowed) {
    await opsLog({
      op: assess.override ? "main-dryrun-remove-overridden" : "main-dryrun-remove-transitive",
      root,
      spec,
      count: assess.count,
      reason: assess.reason,
      removed: assess.summary.slice(0, 80),
    });
    return { ok: true, skipped: false, text, removed: assess.removed, removals };
  }
  const listed = assess.summary.length ? assess.summary : [`${assess.count} package(s) (npm did not name them)`];
  const declaredNote = assess.unsafe.length
    ? `\n这些包由部署根的 package.json 直接声明，不是更新目标的传递依赖：${formatRemovedPackages(assess.unsafe).join(", ")}`
    : "";
  const err = new Error(
    `npm dry-run plans to REMOVE ${assess.count} packages — aborting to protect the deployment.\n` +
      `将被移除：${truncate(listed.join(", "), 2000)}${declaredNote}\n` +
      `如确认可以移除，请带 allowRemove 重试：POST /dsh-update-checker/update {"confirm":true,"allowRemove":true}（dry 预览同样支持）`
  );
  err.code = "EDRYREMOVE";
  err.removed = listed;
  err.removals = removals;
  throw err;
}


async function runNpmWithTimeout(args, cwd, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(resolveNodeExe(), [getNpmCli(), ...args], {
      cwd,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let errOut = "";
    child.stdout.on("data", (c) => { out += String(c); });
    child.stderr.on("data", (c) => { errOut += String(c); });
    const timer = setTimeout(() => {
      try { child.kill(); } catch {  }
    }, timeoutMs);
    child.on("error", () => {
      clearTimeout(timer);
      resolve(null);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === null) return resolve(null); 
      resolve(out + errOut);
    });
  });
}






export async function forceReifyMain(root, latestVersion, onProgress) {
  const pkgDir = join(root, "node_modules", ...PACKAGE.split("/"));
  const bak = `${pkgDir}.bak-pre-reify-${Date.now()}`;
  let renamed = false;
  try {
    await rename(pkgDir, bak);
    renamed = true;
  } catch {
    
  }
  try {
    const spec = `${PACKAGE}@${latestVersion}`;
    const args = buildNpmInstallArgs(root, spec).args;
    args.push("--loglevel=http");
    const { stdout, stderr } = await runNpmProgress(args, { cwd: root, timeout: 600000 }, onProgress);
    const installed = await readInstalledVersion();
    const ok = installed && compareVersions(installed, latestVersion) === 0;
    if (renamed && ok) {
      
      await rm(bak, { recursive: true, force: true }).catch(() => {});
    }
    return {
      ok: !!ok,
      installed,
      output: truncate((stdout || "") + (stderr || ""), 2000),
      backupDir: renamed && !ok ? bak : null,
    };
  } catch (err) {
    
    if (renamed) {
      await rm(pkgDir, { recursive: true, force: true }).catch(() => {});
      await rename(bak, pkgDir).catch(() => {});
    }
    throw err;
  }
}


async function findLauncher(root) {
  const candidates = [
    "start-dsh.cmd",
    "启动 dsh.bat",
    "start-dsh.bat",
    "start dsh.cmd",
    "dsh.cmd",
    "dsh.bat",
  ];
  for (const name of candidates) {
    const p = join(root, name);
    try {
      await readFile(p, "utf8");
      return p;
    } catch {
      
    }
  }
  return join(root, "start-dsh.cmd"); 
}



function deriveLauncher() {
  const args = process.argv.slice(1);
  if (!args.length || !process.execPath) return null;
  return { file: process.execPath, args, cwd: process.cwd() };
}


async function readInstalledVersion() {
  if (IS_DESKTOP) {
    const desktopVersion = readDesktopAppVersion();
    if (desktopVersion) return desktopVersion;
  }
  const root = await findDeployRoot();
  if (root) {
    try {
      const pkg = JSON.parse(
        await readFile(resolve(root, `node_modules/${PACKAGE}/package.json`), "utf8")
      );
      if (typeof pkg.version === "string" && pkg.version) return pkg.version;
    } catch {
      
    }
  }
  try {
    const pkg = JSON.parse(
      await readFile(join(PROFILE_NODE_MODULES, PACKAGE, "package.json"), "utf8")
    );
    return typeof pkg.version === "string" && pkg.version ? pkg.version : null;
  } catch {
    return null;
  }
}




async function readEcoVersions(baseDir) {
  const map = {};
  const root = join(baseDir, "@deepseek-ai");
  try {
    const names = await readdir(root, { withFileTypes: true });
    for (const n of names) {
      try {
        const pj = JSON.parse(await readFile(join(root, n.name, "package.json"), "utf8"));
        if (typeof pj.version === "string" && pj.version) map[n.name] = pj.version;
      } catch {
        
      }
    }
  } catch {
    
  }
  return map;
}



async function backupForUpdate(deployRoot) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = join((await backupDirs()).main, stamp);
  await mkdir(dir, { recursive: true });
  for (const f of ["package.json", "package-lock.json"]) {
    try {
      await copyFile(join(deployRoot, f), join(dir, f));
    } catch {
      
    }
  }
  let snapshotOk = false;
  const snapshotRoot = join(dir, "main-snapshot");
  try {
    const fwSrc = join(deployRoot, "node_modules", "@deepseek-ai");
    const fwDst = join(snapshotRoot, "node_modules", "@deepseek-ai");
    await mkdir(join(snapshotRoot, "node_modules"), { recursive: true });
    await cp(fwSrc, fwDst, { recursive: true });
    snapshotOk = true;
  } catch {
    
  }
  await writeFile(
    join(dir, "versions-deploy.json"),
    JSON.stringify(await readEcoVersions(join(deployRoot, "node_modules")), null, 2),
    "utf8"
  );
  await writeFile(
    join(dir, "versions-profile.json"),
    JSON.stringify(await readEcoVersions(PROFILE_NODE_MODULES), null, 2),
    "utf8"
  );
  const installed = await readInstalledVersion();
  await writeFile(
    join(dir, "backup-meta.json"),
    JSON.stringify(
      { installed, type: deployType(deployRoot), createdAt: new Date().toISOString(), snapshot: snapshotOk ? "main-snapshot" : null },
      null,
      2
    ),
    "utf8"
  );
  return dir;
}













async function executeMainUpdate({
  deployRoot,
  targetVersion,
  backupDir,
  dryRunOnly = false,
  allowRemove = false,
  installTimeoutMs = 600000,
}) {
  const step = (phase, label, percent, extra = {}) =>
    writeProgress({ phase, label, percent, ...extra });
  const fail = async (msg, code, extra = {}) => {
    await writeProgress({
      phase: "error",
      running: false,
      percent: null,
      label: "更新失败",
      error: truncate(msg, 3000),
      code,
    });
    await opsLog({ op: "main-update-error", error: truncate(msg, 3000), code, ...extra });
    return { ok: false, error: msg, code };
  };
  try {
    if (dryRunOnly) {
      
      await step("dry-run", "dry 预览（不执行安装）…", 5);
      const plan = await planSync(deployRoot);
      const spec = `${PACKAGE}@${targetVersion}`;
      let dryRunOut;
      let removals = null;
      try {
        const guard = await dryRunGuard(deployRoot, spec, { allowRemove });
        removals = guard.removals || null;
        dryRunOut = guard.skipped
          ? { skipped: true, note: guard.text, removals }
          : { ok: true, removals, text: truncate(guard.text, 2000) };
      } catch (e) {
        removals = (e && e.removals) || null;
        dryRunOut = { error: String(e && e.message ? e.message : e), code: e && e.code, removals };
      }
      await opsLog({ op: "main-dryrun-preview", spec, allowRemove: allowRemove === true, removals });
      await clearProgress();
      return { ok: true, dry: true, plan, dryRun: dryRunOut, removals };
    }

    
    await step("stop", "停止 dsh 服务（避免文件占用）…", 8);
    await opsLog({ op: "main-update-stop-service", root: deployRoot });
    const stopResult = await stopDshService(deployRoot);
    if (!stopResult.ok) {
      return await fail(
        `failed to stop dsh service: ${stopResult.error}`,
        "E_STOP",
        { stopResult }
      );
    }

    
    await step("install", "正在安装新版本…", packageProgressPercent(0, totalPackages) ?? 10);
    const spec = `${PACKAGE}@${targetVersion}`;
    const { args, type } = buildNpmInstallArgs(deployRoot, spec);
    args.push("--loglevel=http");
    const lockPkgCount = await countLockfilePackages(deployRoot);
    const totalPackages = lockPkgCount > 0 ? lockPkgCount : null;
    let installedOutput = "";
    let lastInstallPercent = packageProgressPercent(0, totalPackages) ?? 10;
    try {
      const { stdout, stderr } = await runNpmProgress(
        args,
        { cwd: deployRoot, timeout: installTimeoutMs },
        (p) => {
          const fetched = totalPackages ? Math.min(p.tarballs || 0, totalPackages) : (p.tarballs || 0);
          const percent = packageProgressPercent(fetched, totalPackages) ?? lastInstallPercent;
          lastInstallPercent = Math.max(lastInstallPercent, percent);
          step("install", "正在安装新版本（约 2-4 分钟，可安全离开此页面）…", lastInstallPercent, {
            detail: totalPackages
              ? `已下载 ${fetched}/${totalPackages} 个包（${lastInstallPercent}%）`
              : `已下载 ${fetched} 个包`,
            count: { done: fetched, total: totalPackages },
          });
        }
      );
      installedOutput = truncate((stdout || "") + (stderr || ""), 3000);
    } catch (err) {
      
      await opsLog({
        op: "main-install-failed",
        error: String(err && err.message ? err.message : err),
        stderr: err && err.stderr ? truncate(err.stderr, 2000) : null,
        code: err && err.code,
        backupDir,
      });
      const rollback = await rollbackMainFrom(backupDir, deployRoot);
      await opsLog({
        op: "main-update-rollback-after-install-fail",
        ok: rollback.ok,
        error: rollback.error || null,
      });
      return await fail(
        `install failed (${err && err.code ? err.code : "unknown"}): ${
          err && err.message ? err.message : err
        }${rollback.ok ? " — restored from backup" : " — ROLLBACK ALSO FAILED"}`,
        (err && err.code) || "E_INSTALL",
        { stderr: err && err.stderr ? truncate(err.stderr, 2000) : null, rollbackOk: rollback.ok }
      );
    }

    
    let installed = await readInstalledVersion();
    let upToDate = installed && compareVersions(installed, targetVersion) === 0;
    let forced = false;
    if (!upToDate) {
      await step("force-install", "检测到 npm 跳过实际替换，正在强制安装…", 72);
      await opsLog({
        op: "main-update-reify-skip",
        from: installed,
        to: targetVersion,
        output: installedOutput,
      });
      const forceInfo = await forceReifyMain(deployRoot, targetVersion, () => {});
      installed = forceInfo.installed;
      upToDate = installed && compareVersions(installed, targetVersion) === 0;
      forced = !!forceInfo;
    }
    if (!upToDate) {
      const rollback = await rollbackMainFrom(backupDir, deployRoot);
      await opsLog({
        op: "main-update-rollback-after-version-mismatch",
        ok: rollback.ok,
        error: rollback.error || null,
        installed,
        target: targetVersion,
      });
      return await fail(
        `update did not reach ${targetVersion} (installed=${installed || "?"})${
          rollback.ok ? " — restored from backup" : " — ROLLBACK ALSO FAILED"
        }`,
        "E_VERSION",
        { rollbackOk: rollback.ok }
      );
    }

    
    await step("verify", "校验安装完整性…", 82);
    const verify = await verifyDeployTree(deployRoot, targetVersion);
    if (!verify.ok) {
      const rollback = await rollbackMainFrom(backupDir, deployRoot);
      await opsLog({
        op: "main-update-rollback-after-verify-fail",
        ok: rollback.ok,
        error: rollback.error || null,
        problems: verify.problems,
      });
      return await fail(
        `integrity check failed: ${verify.problems.join("; ")}` +
          (rollback.ok ? " — restored from backup" : " — ROLLBACK ALSO FAILED"),
        "E_INTEGRITY",
        { problems: verify.problems, rollbackOk: rollback.ok }
      );
    }

    
    await step("sync-decl", "同步 package.json 声明…", 90);
    await syncDeployDeclaration(deployRoot, targetVersion);

    
    await step("restart", "重启 dsh 服务…", 94);
    const restartResult = await startDshService(deployRoot);
    await step("health", "健康检查…", 97);
    const health = await healthCheckDsh();
    if (!restartResult.ok || !health.ok) {
      await opsLog({
        op: "main-update-restart-fail",
        restartOk: restartResult.ok,
        restartError: restartResult.error || null,
        healthOk: health.ok,
        healthProblems: health.problems || null,
      });
      return await fail(
        `update installed ${targetVersion} but service restart/health check failed: ${
          restartResult.error || health.error || "unknown"
        }`,
        "E_RESTART",
        { health: health.problems || null }
      );
    }

    await writeSuppressUpToDate(false);
    await opsLog({
      op: "main-update-ok",
      from: null,
      to: targetVersion,
      type,
      backupDir,
      forced,
      syncFailed: 0,
    });
    await step("done", "更新完成", 100, {
      running: false,
      result: { ok: true, installed, latest: targetVersion },
    });
    return { ok: true, installed, latest: targetVersion, type, backupDir, forced };
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    const code = err && err.code;
    
    try {
      const rs = await startDshService(deployRoot);
      await opsLog({ op: "main-update-crash-recovery", startOk: rs.ok, error: rs.error || null });
    } catch {
      
    }
    return await fail(msg, code || "E_UNKNOWN");
  }
}



function parsePidList(text) {
  const out = new Set();
  for (const line of String(text == null ? "" : text).split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    if (/^\d+$/.test(t)) {
      out.add(Number(t));
      continue;
    }
    for (const m of t.matchAll(/pid=(\d+)/g)) out.add(Number(m[1]));
  }
  return [...out].filter((n) => Number.isInteger(n) && n > 0);
}

function buildPortProbe(platform, port) {
  if (platform === "win32") {
    return {
      file: POWERSHELL_EXE,
      args: [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        `Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique`,
      ],
    };
  }
  return { file: "ss", args: ["-H", "-tlnp", `sport = :${port}`] };
}

function buildPortProbeFallback(platform, port) {
  if (platform === "win32") return null;
  return { file: "lsof", args: [`-tiTCP:${port}`, "-sTCP:LISTEN"] };
}

function runProbeCommand(probe, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let child = null;
    try {
      child = spawn(probe.file, probe.args, {
        windowsHide: true,
        stdio: ["ignore", "pipe", "ignore"],
      });
    } catch {
      resolve("");
      return;
    }
    let out = "";
    let settled = false;
    const finish = (v) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    child.stdout.on("data", (d) => {
      out += d.toString();
    });
    child.on("error", () => finish(""));
    child.on("close", () => finish(out));
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        
      }
      finish(out);
    }, timeoutMs);
    if (timer.unref) timer.unref();
  });
}

async function collectPortPids(port, platform = process.platform) {
  const probes = [buildPortProbe(platform, port), buildPortProbeFallback(platform, port)].filter(Boolean);
  for (const probe of probes) {
    const pids = parsePidList(await runProbeCommand(probe));
    if (pids.length) return pids;
  }
  return [];
}

function probePortOpen(port, host = "127.0.0.1", timeoutMs = 1200) {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    let settled = false;
    const done = (v) => {
      if (settled) return;
      settled = true;
      try {
        sock.destroy();
      } catch {
        
      }
      resolve(v);
    };
    sock.setTimeout(timeoutMs);
    sock.once("connect", () => done(true));
    sock.once("timeout", () => done(false));
    sock.once("error", () => done(false));
    try {
      sock.connect(port, host);
    } catch {
      done(false);
    }
  });
}

async function procCmdline(pid) {
  try {
    return (await readFile("/proc/" + pid + "/cmdline", "utf8")).replace(/\0/g, " ").trim();
  } catch {
    return "";
  }
}

async function isServicePid(pid, platform = process.platform) {
  if (platform === "win32") return true;
  const cmd = await procCmdline(pid);
  if (!cmd) return true;
  return /node/i.test(cmd) || /dsh/i.test(cmd);
}

async function servicePidsOnPort(port, platform = process.platform) {
  const pids = await collectPortPids(port, platform);
  const out = [];
  for (const pid of pids) {
    if (pid === process.pid) continue;
    if (await isServicePid(pid, platform)) out.push(pid);
  }
  return out;
}

async function portAlive(port, platform = process.platform) {
  if (await probePortOpen(port)) return true;
  return (await collectPortPids(port, platform)).length > 0;
}

function killPid(pid, platform = process.platform, opts = {}) {
  if (platform === "win32") {
    const args = opts.tree ? ["/PID", String(pid), "/T", "/F"] : ["/PID", String(pid), "/F"];
    try {
      const c = spawn(TASKKILL_EXE, args, { windowsHide: true, stdio: "ignore" });
      c.on("error", () => {});
      return true;
    } catch {
      return false;
    }
  }
  try {
    process.kill(pid, opts.signal || "SIGKILL");
    return true;
  } catch (err) {
    return Boolean(err && err.code === "ESRCH");
  }
}

function psSingleQuote(value) {
  return `'${String(value == null ? "" : value).replace(/'/g, "''")}'`;
}

function psQuotedArgument(value) {
  const escaped = String(value == null ? "" : value).replace(/'/g, "''").replace(/"/g, '\\"');
  return `'"${escaped}"'`;
}

function buildHiddenStartProcess(filePath, argElements) {
  const list = (argElements || []).map(psQuotedArgument).join(",");
  return `Start-Process -WindowStyle Hidden -FilePath ${psSingleQuote(filePath)} -ArgumentList ${list}`;
}

function buildHiddenStartProcessWithFile(filePath, flagElements, fileValue) {
  const list = (flagElements || []).map(psSingleQuote).join(",");
  return `Start-Process -WindowStyle Hidden -FilePath ${psSingleQuote(filePath)} -ArgumentList ${list},${psQuotedArgument(fileValue)}`;
}

function buildWorkerSpawn(platform, nodeExe, scriptPath) {
  const direct = { file: nodeExe, args: [scriptPath], detached: true };
  if (platform !== "win32") return direct;
  return {
    ...direct,
    fallback: {
      file: POWERSHELL_EXE,
      args: [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        buildHiddenStartProcess(nodeExe, [scriptPath]),
      ],
      detached: false,
    },
  };
}

const LAUNCHER_ENV_KEYS = ["DSH_UC_LAUNCHER", "DSH_RESTART_LAUNCHER"];
const LAUNCHER_NAMES_WIN = ["DeepSeek Harness.cmd", "deepseek-harness.cmd", "start-deepseek-harness.cmd", "start-dsh.cmd", "dsh.cmd"];
const LAUNCHER_NAMES_POSIX = ["DeepSeek Harness.sh", "deepseek-harness.sh", "start-dsh.sh", "dsh-web.sh"];

function launcherCandidates(root, env = process.env, platform = process.platform) {
  const out = [];
  for (const key of LAUNCHER_ENV_KEYS) {
    const v = env[key];
    if (typeof v === "string" && v.trim()) out.push(v.trim());
  }
  if (root) {
    for (const name of platform === "win32" ? LAUNCHER_NAMES_WIN : LAUNCHER_NAMES_POSIX) out.push(join(root, name));
  }
  const seen = new Set();
  return out.filter((p) => {
    const key = String(p).toLowerCase();
    return seen.has(key) ? false : (seen.add(key), true);
  });
}

async function findLauncherFile(root, env = process.env, platform = process.platform) {
  for (const candidate of launcherCandidates(root, env, platform)) {
    try {
      await readFile(candidate, "utf8");
      return candidate;
    } catch {
      
    }
  }
  return null;
}

function buildServiceRelaunch(platform, { deployRoot, nodeExe, launcher, entry }) {
  const cwd = deployRoot || (launcher ? dirname(launcher) : undefined);
  if (launcher) {
    return platform === "win32"
      ? { file: process.env.ComSpec || "cmd.exe", args: ["/c", launcher], cwd, detached: true, windowsHide: false, method: "launcher", launcher }
      : { file: launcher, args: [], cwd, detached: true, windowsHide: false, method: "launcher", launcher };
  }
  if (entry) {
    const shim = platform === "win32" && typeof nodeExe === "string" && /\.(cmd|bat)$/i.test(nodeExe);
    return shim
      ? { file: process.env.ComSpec || "cmd.exe", args: ["/c", nodeExe, entry, "web"], cwd, detached: true, windowsHide: false, method: "node-shim" }
      : { file: nodeExe, args: [entry, "web"], cwd, detached: true, windowsHide: false, method: "node" };
  }
  return null;
}

function countNpmTarballFetches(text) {
  const seen = new Set();
  for (const line of String(text || "").split(/\r?\n/)) {
    const m = /npm http fetch GET (?:200|304)\s+(\S+)/.exec(line);
    if (!m) continue;
    if (!/\.tgz(?:[?#]|$)/.test(m[1])) continue;
    seen.add(m[1]);
  }
  return seen.size;
}

function parseNpmPackageCount(text) {
  let n = 0;
  const re = /(?:added|changed)\s+(\d+)\s+packages?/g;
  let m;
  while ((m = re.exec(String(text || "")))) {
    const v = Number(m[1]);
    if (Number.isFinite(v) && v > n) n = v;
  }
  return n || null;
}

function packageProgressPercent(done, total, bounds = {}) {
  const min = Number.isFinite(bounds.min) ? bounds.min : 10;
  const max = Number.isFinite(bounds.max) ? bounds.max : 99;
  const t = Number(total);
  if (!Number.isFinite(t) || t <= 0) return null;
  const ratio = Math.max(0, Math.min(1, Number(done) / t));
  return Math.max(min, Math.min(max, Math.round(ratio * 100)));
}

function runningProfileDir(env = process.env, profilesRoot = PROFILES_ROOT) {
  const explicit = typeof env.DSH_PROFILE_DIR === "string" ? env.DSH_PROFILE_DIR.trim() : "";
  const name = typeof env.DSH_PROFILE === "string" ? env.DSH_PROFILE.trim() : "";
  const candidates = [];
  if (explicit) candidates.push(resolve(explicit));
  if (name && profilesRoot) candidates.push(join(profilesRoot, name));
  const root = profilesRoot ? resolve(profilesRoot) : null;
  for (const dir of candidates) {
    const d = resolve(dir);
    if (root && d !== root && !d.startsWith(root + sep)) continue;
    try {
      if (existsSync(join(d, "package.json")) || existsSync(join(d, "cordis.patch.yml"))) return d;
    } catch {
      
    }
  }
  return null;
}

function commandExists(name) {
  try {
    const r = spawnSync("sh", ["-c", `command -v ${name} >/dev/null 2>&1`], {
      windowsHide: true,
      timeout: 5000,
      stdio: "ignore",
    });
    return r.status === 0;
  } catch {
    return false;
  }
}

function detectPosixUpdateCaps(platform = process.platform) {
  if (platform === "win32") return { probe: true, systemctl: true };
  return {
    probe: commandExists("ss") || commandExists("lsof"),
    systemctl: commandExists("systemctl"),
  };
}

async function stopDshService(deployRoot) {
  const port = 3080;
  const platform = process.platform;
  const kills = [];
  let pids = [];
  try {
    pids = await servicePidsOnPort(port, platform);
  } catch {
    pids = [];
  }
  for (const pid of pids) {
    kills.push(pid);
    killPid(pid, platform);
  }
  const deadline = Date.now() + 20000;
  let still = true;
  while (Date.now() < deadline) {
    still = await portAlive(port, platform);
    if (!still) break;
    for (const pid of await servicePidsOnPort(port, platform).catch(() => [])) {
      killPid(pid, platform);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return { ok: !still, error: still ? `port ${port} still listening after kill` : null, killed: kills };
}

async function startDshService(deployRoot) {
  const port = 3080;
  const platform = process.platform;
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const nums = await servicePidsOnPort(port, platform);
    if (!nums.length && !(await portAlive(port, platform))) break;
    for (const pid of nums) killPid(pid, platform, { tree: true });
    await new Promise((r) => setTimeout(r, 500));
  }
  const launcherFile = await findLauncherFile(deployRoot);
  const entry = join(deployRoot, "node_modules", "@deepseek-ai", "dsh", "lib", "bin.js");
  const nodeExe = resolveNodeExe();
  let plan = null;
  if (launcherFile) {
    plan = buildServiceRelaunch(platform, { deployRoot, nodeExe, launcher: launcherFile, entry: null });
  } else if (platform === "win32" || existsSync(entry)) {
    plan = buildServiceRelaunch(platform, { deployRoot, nodeExe, launcher: null, entry });
  }
  if (plan) {
    try {
      spawn(plan.file, plan.args, {
        cwd: plan.cwd || deployRoot,
        windowsHide: false,
        detached: true,
        stdio: "ignore",
      }).unref();
      await opsLog({ op: "main-service-relaunch", via: plan.method, launcher: launcherFile || null, visible: true });
    } catch (err) {
      return { ok: false, error: `launcher spawn failed: ${err.message}` };
    }
  } else if (!IS_WIN32 && commandExists("systemctl")) {
    const r = spawnSync("systemctl", ["--user", "restart", "dsh-web.service"], {
      encoding: "utf8",
      timeout: 30000,
    });
    if (r.status !== 0) {
      return { ok: false, error: "no launcher available and systemctl --user restart failed" };
    }
  } else {
    return { ok: false, error: "no launcher available on this host" };
  }
  const deadline2 = Date.now() + 30000;
  let pid = null;
  let up = false;
  while (Date.now() < deadline2) {
    const nums = await collectPortPids(port, platform).catch(() => []);
    if (nums.length || (await probePortOpen(port))) {
      pid = nums[0] || null;
      up = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return { ok: up, pid, error: up ? null : "service did not listen within 30s" };
}


function classifyHealthStatus(status) {
  const n = Number(status);
  if (!Number.isFinite(n) || n <= 0) return "unreachable";
  if (n === 200) return "ok";
  if (n === 401 || n === 403 || n === 407) return "auth-gated";
  return "bad";
}

async function healthCheckDsh() {
  const port = 3080;
  const base = `http://127.0.0.1:${port}`;
  const problems = [];
  const notes = [];
  const fetchOnce = (url) =>
    new Promise((resolve) => {
      const mod = String(url).startsWith("https:") ? https : http;
      const req = mod.get(url, { timeout: 8000 }, (res) => {
        let ct = res.headers["content-type"] || "";
        let body = "";
        res.on("data", (d) => { body += d; if (body.length > 512 * 1024) res.destroy(); });
        res.on("end", () => resolve({ status: res.statusCode, ct, body }));
      });
      req.on("error", () => resolve(null));
      req.on("timeout", () => { req.destroy(); resolve(null); });
    });
  
  const home = await fetchOnce(base + "/");
  const kind = home ? classifyHealthStatus(home.status) : "unreachable";
  if (kind === "unreachable") {
    problems.push(`GET / -> ${home ? home.status : "no response"}`);
    return { ok: false, problems, error: problems.join("; ") };
  }
  if (kind === "auth-gated") {
    notes.push(`GET / -> ${home.status} (auth-gated; the service is listening but serves no frontend on /)`);
    return { ok: true, problems, notes, error: null };
  }
  if (kind === "bad") {
    problems.push(`GET / -> ${home.status}`);
    return { ok: false, problems, error: problems.join("; ") };
  }
  
  const refs = [...home.body.matchAll(/["'](\/(?:assets|plugins)\/[^"']+)["']/g)].map((m) => m[1]);
  for (const ref of refs.slice(0, 30)) {
    const r = await fetchOnce(base + ref);
    if (!r) { problems.push(`${ref} no response`); continue; }
    const isHtml = (r.ct || "").includes("text/html");
    if (r.status !== 200 || isHtml) {
      problems.push(`${ref} -> ${r.status} ${isHtml ? "(text/html SPA fallback)" : r.ct}`);
    }
  }
  return { ok: problems.length === 0, problems, notes, error: problems.length ? problems.join("; ") : null };
}


async function rollbackMainFrom(backupDir, deployRoot) {
  try {
    const meta = JSON.parse(await readFile(join(backupDir, "backup-meta.json"), "utf8"));
    if (!meta.installed) return { ok: false, error: "backup missing installed version" };
    const spec = `${PACKAGE}@${meta.installed}`;
    const { args, type } = buildNpmInstallArgs(deployRoot, spec);
    args.push("--loglevel=error");
    await runNpmProgress(args, { cwd: deployRoot, timeout: 600000 }, () => {});
    const installed = await readInstalledVersion();
    if (installed && compareVersions(installed, meta.installed) === 0) {
      await syncDeployDeclaration(deployRoot, meta.installed);
      return { ok: true, installed };
    }
    return { ok: false, error: `rollback did not reach ${meta.installed} (installed=${installed})` };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}


async function syncDeployDeclaration(deployRoot, version) {
  const pjPath = join(deployRoot, "package.json");
  try {
    const pj = JSON.parse(await readFile(pjPath, "utf8"));
    const scope = pj.dependencies || {};
    if (typeof scope[PACKAGE] === "string") {
      scope[PACKAGE] = version; 
      pj.dependencies = scope;
      await writeFile(pjPath, JSON.stringify(pj, null, 2), "utf8");
      await opsLog({ op: "main-decl-synced", version });
    }
  } catch {
    
  }
}




function planSyncFromMaps(deploy, profile) {
  const todo = [];
  for (const [name, ver] of Object.entries(deploy)) {
    if (profile[name] !== ver) {
      todo.push({ name, from: profile[name] || null, to: ver });
    }
  }
  return todo;
}


async function planSync(deployRoot) {
  const deploy = await readEcoVersions(join(deployRoot, "node_modules"));
  const profile = await readEcoVersions(PROFILE_NODE_MODULES);
  return { deploy, profile, todo: planSyncFromMaps(deploy, profile) };
}




async function readJsonFile(p) {
  try {
    return JSON.parse(await readFile(p, "utf8"));
  } catch {
    return null;
  }
}

async function linkBestEffort(src, dst) {
  const preferred = process.platform === "win32" ? "junction" : "dir";
  try {
    await symlink(src, dst, preferred);
    return preferred;
  } catch (err) {
    if (process.platform !== "win32" || preferred !== "junction") throw err;
    await symlink(src, dst, "dir");
    return "dir";
  }
}

async function linkPackageIntoProfile(src, dst, name, opts = {}) {
  const { expectedName = null } = opts;
  const label = String(name).split("/").pop();
  try {
    const st = await lstat(dst).catch(() => null);
    if (st) {
      const [rpSrc, rpDst] = await Promise.all([
        realpath(src).catch(() => null),
        realpath(dst).catch(() => null),
      ]);
      if (rpSrc && rpDst && rpSrc === rpDst) return { ok: true, skipped: "junction" };
      
      
      let reclaimable = st.isSymbolicLink();
      if (!reclaimable && st.isDirectory()) {
        const want = expectedName || src;
        const [gotDst, wantSrc] = await Promise.all([
          readJsonFile(join(dst, "package.json")),
          readJsonFile(join(src, "package.json")),
        ]);
        reclaimable = Boolean(
          gotDst &&
            gotDst.name &&
            (gotDst.name === want ||
              (wantSrc && wantSrc.name && gotDst.name === wantSrc.name))
        );
        if (
          reclaimable &&
          gotDst &&
          wantSrc &&
          typeof gotDst.version === "string" &&
          gotDst.version &&
          typeof wantSrc.version === "string" &&
          wantSrc.version
        ) {
          const dstVersion = gotDst.version;
          const srcVersion = wantSrc.version;
          if (compareVersions(dstVersion, srcVersion) > 0) {
            reclaimable = false;
            return {
              ok: false,
              conflict: "downgrade",
              installed: dstVersion,
              source: srcVersion,
              error: `${dst} holds a newer real copy of ${label} (${dstVersion}) than the mount source (${srcVersion}); refusing to replace it with a link`,
            };
          }
        }
      }
      if (!reclaimable) {
        return {
          ok: false,
          error: `${dst} exists and is not the deploy copy of ${label}; refusing to replace it`,
        };
      }
      await rm(dst, { recursive: true, force: true });
      await linkBestEffort(src, dst);
      return { ok: true, replaced: st.isSymbolicLink() ? "stale-link" : "real-directory-copy" };
    }
    await mkdir(dirname(dst), { recursive: true });
    await linkBestEffort(src, dst);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

async function runSync(deployRoot, todo) {
  const results = [];
  for (const item of todo) {
    const src = join(deployRoot, "node_modules", "@deepseek-ai", item.name);
    const dst = join(PROFILE_NODE_MODULES, "@deepseek-ai", item.name);
    try {
      if (await exists(dst)) {
        const [rpSrc, rpDst] = await Promise.all([
          realpath(src).catch(() => null),
          realpath(dst).catch(() => null),
        ]);
        if (rpSrc && rpDst && rpSrc === rpDst) {
          results.push({ name: item.name, from: item.to, to: item.to, ok: true, skipped: "same-file (junction)" });
          continue;
        }
      }
      
      
      const link = await linkPackageIntoProfile(src, dst, item.name);
      if (!link.ok) {
        results.push({ name: item.name, from: item.from, to: item.to, ok: false, error: link.error });
        await opsLog({ op: "profile-sync-link-refused", name: item.name, error: link.error });
        continue;
      }
      results.push({
        name: item.name,
        from: item.from,
        to: item.to,
        ok: true,
        ...(link.replaced ? { replaced: link.replaced } : {}),
        ...(link.skipped ? { skipped: link.skipped } : {}),
      });
    } catch (err) {
      results.push({
        name: item.name,
        from: item.from,
        to: item.to,
        ok: false,
        error: String(err && err.message ? err.message : err),
      });
    }
  }
  return results;
}


let npmLatestCache = new Map();
let mainPackumentCache = null;

async function fetchPackument(name, full) {
  const res = await fetch(`${REGISTRY}/${encodeURIComponent(name)}`, {
    headers: full
      ? { accept: "application/json" }
      : { accept: "application/vnd.npm.install-v1+json" },
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 404) {
    throw Object.assign(new Error("package not on npm registry"), { code: "ENOTFOUND" });
  }
  if (!res.ok) throw new Error("npm registry HTTP " + res.status);
  return res.json();
}


async function fetchNpmLatest(name, force) {
  const now = Date.now();
  const hit = npmLatestCache.get(name);
  if (!force && hit && now - hit.at < CHECK_TTL_MS) return hit.value.version;
  const doc = await fetchPackument(name, false);
  const version = pickNpmLatest(doc);
  if (!version) throw new Error("npm registry: no version");
  npmLatestCache.set(name, { value: { version }, at: now });
  return version;
}




async function fetchMainPackument(force) {
  const now = Date.now();
  if (!force && mainPackumentCache && now - mainPackumentCache.at < CHECK_TTL_MS) {
    return mainPackumentCache.value;
  }
  const doc = await fetchPackument(PACKAGE, true);
  const allowPre = (await readSettings()).allowPrerelease === true;
  const version = pickMainLatest(doc, allowPre);
  if (!version) throw new Error("npm registry: no @deepseek-ai/dsh version available");
  const hasStable = Object.keys((doc && doc.versions) || {}).some((v) => !isPrerelease(v));
  const value = {
    version,
    hasStable,
    publishedAt: (doc.time && doc.time[version]) || null,
    ghRepo: parseGhRepo((doc.versions && doc.versions[version] && doc.versions[version].repository) || null) || null,
  };
  mainPackumentCache = { value, at: now };
  return value;
}



function parseGhRepo(r) {
  if (!r) return null;
  if (typeof r === "object" && r.directory) return null;
  const url = (typeof r === "string" ? r : r.url) || "";
  const m =
    url.match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?(?:\/|$)/) ||
    (typeof r === "string" ? r.match(/^([^/]+)\/([^/]+?)(?:\.git)?$/) : null);
  return m ? m[1] + "/" + m[2] : null;
}



function ghRequest(url, opts = {}) {
  const maxBytes = opts.maxBytes || MAX_GH_JSON_BYTES;
  const extraHeaders = opts.headers || {};
  return new Promise((resolve, reject) => {
    const doGet = (u, redirects) => {
      let host = "";
      try {
        host = new URL(u).hostname;
      } catch (err) {
        return reject(err);
      }
      const insecure = GH_INSECURE_HOST_RE.test(host);
      const req = https.get(
        u,
        {
          headers: {
            accept: "application/json",
            "user-agent": "dsh-update-checker",
            
            
            ...(host === "api.github.com" && GH_TOKEN
              ? { authorization: `Bearer ${GH_TOKEN}` }
              : {}),
            ...extraHeaders,
          },
          rejectUnauthorized: insecure ? false : true,
          timeout: 30000,
        },
        (res) => {
          if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
            if (redirects >= 5) {
              res.resume();
              return reject(new Error("too many redirects"));
            }
            const next = new URL(res.headers.location, u).toString();
            res.resume();
            return doGet(next, redirects + 1);
          }
          const chunks = [];
          let size = 0;
          res.on("data", (c) => {
            size += c.length;
            if (size > maxBytes) {
              res.destroy();
              return reject(
                Object.assign(new Error(`download exceeds size cap (${maxBytes} bytes)`), {
                  code: "ETOOBIG",
                })
              );
            }
            chunks.push(c);
          });
          res.on("end", () =>
            resolve({ status: res.statusCode, headers: res.headers, buf: Buffer.concat(chunks) })
          );
        }
      );
      req.on("timeout", () =>
        req.destroy(Object.assign(new Error("github timeout"), { code: "ETIMEDOUT" }))
      );
      req.on("error", reject);
    };
    doGet(url, 0);
  });
}

let ghLatestCache = new Map();
let ghNotesCache = new Map();

let ghPkgNameCache = new Map();



async function fetchGitHubLatest(repo, force) {
  const now = Date.now();
  const hit = ghLatestCache.get(repo);
  if (!force && hit && now - hit.at < CHECK_TTL_MS) {
    if (hit.value && hit.value.error) throw Object.assign(new Error(hit.value.error), { code: "GITHUB" });
    return hit.value;
  }
  try {
    const r = await ghRequest(`https://api.github.com/repos/${repo}/releases/latest`);
    if (r.status === 404) {
      const none = { none: true };
      ghLatestCache.set(repo, { value: none, at: now });
      return none;
    }
    if (r.status === 403)
      throw new Error(
        GH_TOKEN ? "github forbidden (403, check token)" : "github rate limited (403)"
      );
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status}`);
    const data = JSON.parse(r.buf.toString("utf8"));
    if (!data || !data.tag_name) throw new Error("no release");
    const version = tagToVersion(data.tag_name);
    if (!version) throw new Error("no semver tag");
    const result = { tag: data.tag_name, version };
    ghLatestCache.set(repo, { value: result, at: now });
    return result;
  } catch (err) {
    const reason =
      err && (err.name === "TimeoutError" || err.code === "ETIMEDOUT")
        ? "timeout"
        : err && err.message
          ? err.message
          : "github fetch failed";
    ghLatestCache.set(repo, { value: { error: reason }, at: now });
    throw Object.assign(new Error(reason), { code: "GITHUB" });
  }
}


async function fetchGhReleaseNotes(repo, tag) {
  const key = repo + "#" + tag;
  const hit = ghNotesCache.get(key);
  if (hit !== undefined) return hit;
  try {
    const r = await ghRequest(
      `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`
    );
    if (r.status !== 200) {
      ghNotesCache.set(key, null);
      return null;
    }
    const data = JSON.parse(r.buf.toString("utf8"));
    const body = (data && data.body && String(data.body).trim()) || null;
    const notes = body ? truncate(body, 600) : null;
    ghNotesCache.set(key, notes);
    return notes;
  } catch {
    ghNotesCache.set(key, null);
    return null;
  }
}







let mainGhLatestCache = null;
let mainGhLatestProbedAt = 0;
async function fetchMainGhLatest(repo, force) {
  const now = Date.now();
  if (!force && mainGhLatestCache && now - mainGhLatestProbedAt < CHECK_TTL_MS) {
    if (mainGhLatestCache.error) {
      throw Object.assign(new Error(mainGhLatestCache.error), { code: "GITHUB" });
    }
    return mainGhLatestCache;
  }
  try {
    const r = await ghRequest(`https://api.github.com/repos/${repo}/releases?per_page=30`);
    if (r.status === 404) {
      const none = { none: true };
      mainGhLatestCache = none;
      mainGhLatestProbedAt = now;
      return none;
    }
    if (r.status === 403)
      throw new Error(
        GH_TOKEN ? "github forbidden (403, check token)" : "github rate limited (403)"
      );
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status}`);
    const list = JSON.parse(r.buf.toString("utf8"));
    if (!Array.isArray(list)) throw new Error("no release list");
    let best = null;
    for (const rel of list) {
      if (!rel || rel.draft || !rel.tag_name) continue;
      const version = mainTagToVersion(rel.tag_name);
      if (!version) continue;
      if (!best || compareVersions(version, best.version) > 0) {
        best = { tag: rel.tag_name, version, publishedAt: rel.published_at || null };
      }
    }
    const result = best || { none: true };
    mainGhLatestCache = result;
    mainGhLatestProbedAt = now;
    return result;
  } catch (err) {
    const reason =
      err && (err.name === "TimeoutError" || err.code === "ETIMEDOUT")
        ? "timeout"
        : err && err.message
          ? err.message
          : "github fetch failed";
    mainGhLatestCache = { error: reason };
    mainGhLatestProbedAt = now;
    throw Object.assign(new Error(reason), { code: "GITHUB" });
  }
}





async function fetchGhPkgName(repo, tag) {
  const key = repo + "#" + tag;
  const now = Date.now();
  const hit = ghPkgNameCache.get(key);
  if (hit !== undefined && now - hit.at < CHECK_TTL_MS) return hit.value;
  try {
    const r = await ghRequest(
      `https://api.github.com/repos/${repo}/contents/package.json?ref=${encodeURIComponent(tag)}`,
      { headers: { accept: "application/vnd.github.raw+json" } }
    );
    if (r.status === 404) {
      const value = { name: null, hasRootPkg: false };
      ghPkgNameCache.set(key, { value, at: now });
      return value;
    }
    if (r.status !== 200) {
      const value = { name: null, hasRootPkg: null };
      ghPkgNameCache.set(key, { value, at: now });
      return value;
    }
    let pkg = null;
    try {
      pkg = JSON.parse(r.buf.toString("utf8"));
    } catch {
      
    }
    const name = pkg && typeof pkg.name === "string" && pkg.name ? pkg.name : null;
    const value = { name, hasRootPkg: true };
    ghPkgNameCache.set(key, { value, at: now });
    return value;
  } catch {
    
    const value = { name: null, hasRootPkg: null };
    ghPkgNameCache.set(key, { value, at: now });
    return value;
  }
}





function ghTagBelongsTo(ghName, pluginName) {
  if (ghName === null || ghName === undefined) return true;
  return ghName === pluginName;
}




async function resolveMainTarget(force) {
  if (IS_DESKTOP) {
    const feed = await readDesktopFeed(force);
    return {
      version: feed.version,
      npmVersion: null,
      ghVersion: null,
      source: "desktop",
      ghTag: null,
      publishedAt: feed.releaseDate,
      hasStable: false,
      ghRepo: null,
      ghError: null,
      desktop: {
        channel: feed.channel,
        provider: feed.provider,
        feedUrl: feed.feedUrl,
        downloadUrl: feed.downloadUrl,
        appVersion: feed.current,
        managedBy: "electron",
        stagingPercentage: feed.stagingPercentage,
        staging: feed.staging || null,
      },
    };
  }
  const npmInfo = await fetchMainPackument(force);
  let ghInfo = null;
  let ghError = null;
  if (npmInfo.ghRepo) {
    try {
      const gh = await fetchMainGhLatest(npmInfo.ghRepo, force);
      if (gh && !gh.none) ghInfo = gh;
    } catch (err) {
      ghError = String(err && err.message ? err.message : err);
    }
  }
  let version = npmInfo.version;
  let source = "npm";
  let ghTag = null;
  let publishedAt = npmInfo.publishedAt || null;
  if (npmInfo && ghInfo) {
    const setts = await readSettings();
    const allowPre = setts.allowPrerelease === true;
    const prefSource = setts.downloadSource;
    const { target, src } = pickTargetSource(npmInfo.version, ghInfo.version, prefSource);
    if (allowPre || !isPrerelease(target)) {
      version = target;
      source = src;
      ghTag = ghInfo.tag;
      if (src === "github") publishedAt = ghInfo.publishedAt || publishedAt;
    }
  }
  return {
    version,
    npmVersion: npmInfo.version,
    ghVersion: ghInfo ? ghInfo.version : null,
    source,
    ghTag,
    publishedAt,
    hasStable: npmInfo.hasStable,
    ghRepo: npmInfo.ghRepo,
    ghError,
  };
}





async function runCheck(force) {
  const report = {
    checkedAt: Date.now(),
    platform: RUNTIME.platform,
    latest: null,
    installed: null,
    hasUpdate: false,
    latestError: null,
    installedError: null,
    brief: null,
  };
  try {
    const target = await resolveMainTarget(force);
    report.latest = target.version;
    report.latestPublishedAt = target.publishedAt;
    report.source = target.source;
    report.ghTag = target.ghTag;
    if (target.desktop) {
      report.desktop = target.desktop;
      report.sourceNote = `桌面端 ${target.desktop.channel} 通道 ${target.version}`;
      if (target.desktop.staging && target.desktop.staging.gated) {
        report.stagingPercentage = target.desktop.staging.percentage;
        report.inRollout = target.desktop.staging.inRollout;
        report.stagingPercent = target.desktop.staging.computedPercent;
        report.sourceNote += `（灰度 ${target.desktop.staging.percentage}%）`;
        if (target.desktop.staging.note) report.stagingNote = target.desktop.staging.note;
      }
    } else {
      report.sourceNote = `npm ${target.npmVersion}${target.ghVersion ? " / gh " + target.ghVersion : ""}`;
    }
    if (target.ghError) report.ghError = target.ghError;
  } catch (err) {
    if (err && err.code === "E_DESKTOP_MANAGED") {
      report.desktopManaged = true;
      report.source = "desktop-managed";
      report.latestError = null;
      report.sourceNote = `桌面端自行管理更新（app-update.yml provider: ${err.provider || "github"}${
        err.owner && err.repo ? `，${err.owner}/${err.repo}` : ""
      }），本插件不读取主程序 feed`;
      await opsLog({
        op: "main-update-desktop-managed",
        provider: err.provider || null,
        owner: err.owner || null,
        repo: err.repo || null,
      }).catch(() => {});
    } else {
      report.latestError = String(err && err.message ? err.message : err);
    }
  }
  try {
    report.installed = await readInstalledVersion();
  } catch (err) {
    report.installedError = String(err && err.message ? err.message : err);
  }
  if (report.latest && report.installed) {
    const newer = compareVersions(report.latest, report.installed) > 0;
    const gatedOut = report.inRollout === false;
    report.hasUpdate = gatedOut ? false : newer;
    if (newer && gatedOut) {
      report.pendingRollout = {
        version: report.latest,
        percentage: report.stagingPercentage,
        computedPercent: report.stagingPercent,
        note: report.stagingNote || "该版本为灰度发布，桌面端尚未向本机推送",
      };
    }
    report.brief = {
      from: report.installed,
      to: report.latest,
      risk: deriveRisk(report.installed, report.latest),
      publishedAt: report.latestPublishedAt || null,
      notes: [],
    };
  }
  
  report.status = deriveStatus(report.installed, report.latest, !!report.latest);
  report.suppressUpToDate = await readSuppressUpToDate();
  const settings = await readSettings();
  report.floatingEnabled = settings.floatingEnabled;
  report.notifyEnabled = settings.notifyEnabled;
  report.layoutBlocked = false;
  report.layoutNote = null;
  report.runtime = desktopRuntimeInfo();
  if (!IS_DESKTOP) {
    try {
      const npxRoot = await findDeployRoot();
      if (npxRoot && isNpxCacheRoot(npxRoot)) {
        report.layoutBlocked = true;
        report.layoutNote = "当前 dsh 通过 npx 缓存运行（_npx），主框架自动更新暂不支持；请改用官方本地部署或 npm i -g @deepseek-ai/dsh";
      }
    } catch {}
  }
  return report;
}


async function readCompositionPluginNames() {
  const names = new Set();
  try {
    const raw = await readFile(await findCompositionFile(), "utf8");
    const re = /^\s*name:\s*['"]([^'"]+)['"]\s*$/gm;
    let m;
    while ((m = re.exec(raw))) names.add(m[1].trim());
  } catch {
    
  }
  return names;
}



async function classifyPlugin(dir, dirName, composition) {
  if (!dirName) return null;
  if (dirName.startsWith("@deepseek-ai/")) return null; 
  let pkg = null;
  try {
    pkg = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
  } catch {
    
    if (composition.has(dirName)) return { name: dirName, installed: null, dir, hasDsh: false };
    return null;
  }
  const isComposition = composition.has(dirName);
  const hasDsh = Boolean(pkg && pkg.dsh);
  if (!isComposition && !hasDsh) return null; 
  const name = pkg && typeof pkg.name === "string" && pkg.name ? pkg.name : dirName;
  return {
    name,
    installed: pkg && typeof pkg.version === "string" && pkg.version ? pkg.version : null,
    dir,
    ghRepo: parseGhRepo(pkg && pkg.repository),
    hasDsh,
  };
}


async function isDirectoryEntry(base, entry) {
  if (entry.isDirectory()) return true;
  if (!entry.isSymbolicLink()) return false;
  try {
    const st = await stat(join(base, entry.name));
    return st.isDirectory();
  } catch {
    return false;
  }
}

async function isLocalLink(dir) {
  try {
    const st = await lstat(dir);
    if (!st.isSymbolicLink()) return false;
    const target = await realpath(dir);
    return !findNodeModulesDir(target);
  } catch {
    return false;
  }
}

async function findAllPluginRoots() {
  const roots = [PROFILE_NODE_MODULES];
  try {
    const top = await readdir(PROFILES_ROOT, { withFileTypes: true });
    for (const d of top) {
      if (d.name === "node_modules") continue;
      if (!(await isDirectoryEntry(PROFILES_ROOT, d))) continue;
      const cand = join(PROFILES_ROOT, d.name, "node_modules");
      if (await exists(cand)) roots.push(cand);
    }
  } catch {
    
  }
  const seen = new Set();
  const out = [];
  for (const r of roots) {
    let key = r;
    try {
      key = await realpath(r);
    } catch {
      
    }
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

function rootPriority(prefRoot, dir) {
  if (!prefRoot || !dir) return 0;
  const d = resolve(dir);
  if (d.startsWith(resolve(prefRoot) + sep)) return 2;
  if (d.startsWith(resolve(PROFILE_NODE_MODULES) + sep)) return 1;
  return 0;
}

async function pushUnique(found, byName, seenReal, prefRoot, pkg, dir) {
  if (!pkg) return;
  let key = dir;
  try {
    key = await realpath(dir);
  } catch {
    
  }
  if (seenReal.has(key)) return;
  seenReal.add(key);
  const name = pkg.name;
  if (!name) {
    found.push(pkg);
    return;
  }
  const existing = byName.get(name);
  if (!existing) {
    byName.set(name, pkg);
    found.push(pkg);
    return;
  }
  if (rootPriority(prefRoot, pkg.dir) > rootPriority(prefRoot, existing.dir)) {
    const idx = found.indexOf(existing);
    const dup = { dir: existing.dir, installed: existing.installed };
    if (idx >= 0) found[idx] = pkg;
    byName.set(name, pkg);
    if (!pkg.copies) pkg.copies = [];
    pkg.copies.push(dup);
  } else {
    if (!existing.copies) existing.copies = [];
    existing.copies.push({ dir: pkg.dir, installed: pkg.installed });
  }
}

async function compositionProfileNodeModules() {
  const running = runningProfileDir();
  if (running) {
    const nm = join(running, "node_modules");
    try {
      if (existsSync(nm)) return nm;
    } catch {
      
    }
  }
  try {
    const comp = await findCompositionFile();
    return join(dirname(comp), "node_modules");
  } catch {
    return null;
  }
}

async function scanInstalledPlugins() {
  const found = [];
  const byName = new Map();
  const seenReal = new Set();
  const composition = await readCompositionPluginNames();
  const prefRoot = await compositionProfileNodeModules();
  for (const root of await findAllPluginRoots()) {
    let entries;
    try {
      entries = await readdir(root, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.name === ".bin" || e.name === ".dsh-plugin-backups" || e.name === ".pnpm") continue;
      if (e.name.startsWith(UC_TMP_PREFIX)) continue;
      if (!(await isDirectoryEntry(root, e))) continue;
      if (e.name.startsWith("@")) {
        if (e.name === "@deepseek-ai") continue; 
        let subs;
        try {
          subs = await readdir(join(root, e.name), { withFileTypes: true });
        } catch {
          continue;
        }
        for (const s of subs) {
          if (!(await isDirectoryEntry(join(root, e.name), s))) continue;
          const dir = join(root, e.name, s.name);
          const pkg = await classifyPlugin(dir, `${e.name}/${s.name}`, composition);
          if (pkg && (await isLocalLink(dir))) pkg.localLink = true;
          await pushUnique(found, byName, seenReal, prefRoot, pkg, dir);
        }
      } else {
        const dir = join(root, e.name);
        const pkg = await classifyPlugin(dir, e.name, composition);
        if (pkg && (await isLocalLink(dir))) pkg.localLink = true;
        await pushUnique(found, byName, seenReal, prefRoot, pkg, dir);
      }
    }
  }
  return found;
}





function pickTargetSource(npmV, ghV, pref) {
  if (npmV && ghV) {
    const cmp = compareVersions(ghV, npmV);
    if (cmp > 0) return { target: ghV, src: "github", source: "both" };
    if (cmp < 0) return { target: npmV, src: "npm", source: "both" };
    if (pref === "npm") return { target: npmV, src: "npm", source: "both" };
    return { target: ghV, src: "github", source: "both" }; 
  }
  if (ghV) return { target: ghV, src: "github", source: "github" };
  if (npmV) return { target: npmV, src: "npm", source: "npm" };
  return { target: null, src: null, source: null };
}



async function checkPlugin(p, force) {
  const item = {
    name: p.name,
    installed: p.installed,
    dir: p.dir || null,
    copies: Array.isArray(p.copies) ? p.copies : [],
    latest: null,      
    npmLatest: null,
    ghLatest: null,
    ghTag: null,
    hasUpdate: false,
    onNpm: false,
    onGithub: false,
    source: null,      
    targetSource: null, 
    error: null,
    ghError: null,
    ignored: false,
    ignoreReason: null,
    brief: null,
  };
  if (p.localLink) {
    item.ignored = true;
    item.ignoreReason = "local link (linked from a source directory, not installed from a registry)";
    return item;
  }
  try {
    item.npmLatest = await fetchNpmLatest(p.name, force);
    item.onNpm = true;
  } catch (err) {
    if (err && err.code === "ENOTFOUND") {
      item.onNpm = false;
      item.error = "not on npm registry";
    } else {
      item.error = String(err && err.message ? err.message : err);
    }
  }
  if (p.ghRepo) {
    try {
      const gh = await fetchGitHubLatest(p.ghRepo, force);
      if (gh && gh.none) {
        item.onGithub = false;
      } else {
        
        
        
        
        
        const ghNameRes = await fetchGhPkgName(p.ghRepo, gh.tag);
        const belongs = ghNameRes.hasRootPkg === false ? false : ghTagBelongsTo(ghNameRes.name, p.name);
        if (belongs) {
          item.onGithub = true;
          item.ghTag = gh.tag;
          item.ghLatest = gh.version;
        } else {
          item.onGithub = false;
          item.ghTag = null;
          item.ghLatest = null;
          item.ghError = `github tag ${gh.tag} is for ${ghName} (monorepo root), not ${p.name}; ignored`;
        }
      }
    } catch (err) {
      
      item.ghError = String(err && err.message ? err.message : err);
    }
  }
  const npmV = item.npmLatest;
  const ghV = item.ghLatest;
  
  
  const prefSource = (await readSettings()).downloadSource;
  const { target, src, source } = pickTargetSource(npmV, ghV, prefSource);
  item.source = source;
  item.latest = target;
  item.targetSource = src;
  item.downloadSource = prefSource; 
  item.tie = !!(npmV && ghV && compareVersions(ghV, npmV) === 0); 
  if (item.installed && target) {
    item.hasUpdate = compareVersions(target, item.installed) > 0;
  }
  
  item.status = deriveStatus(item.installed, target, !!(npmV || ghV));
  
  if (!target) {
    const parts = [];
    if (item.error) parts.push("npm: " + item.error);
    if (item.ghError) parts.push("github: " + item.ghError);
    item.error = parts.length ? parts.join("; ") : "no update source";
    
    if (!p.hasDsh) {
      item.ignored = true;
      item.ignoreReason = "no dsh field and not on npm/GitHub (local tool)";
    }
  }
  
  if (item.installed && target) {
    const brief = {
      from: item.installed,
      to: target,
      risk: deriveRisk(item.installed, target),
      notes: null,
    };
    if (p.ghRepo && item.ghTag) {
      brief.notes = await fetchGhReleaseNotes(p.ghRepo, item.ghTag);
    }
    item.brief = brief;
  }
  return item;
}

async function runPluginCheck(force) {
  const plugins = await scanInstalledPlugins();
  
  const list = await Promise.all(plugins.map((p) => checkPlugin(p, force)));
  const excludedNames = await readExcludedPlugins();
  const active = list.filter((i) => !i.ignored && !excludedNames.has(i.name));
  active.sort((a, b) =>
    a.hasUpdate === b.hasUpdate ? a.name.localeCompare(b.name) : a.hasUpdate ? -1 : 1
  );
  const excluded = list
    .filter((i) => !i.ignored && excludedNames.has(i.name))
    .map((i) => ({ name: i.name, installed: i.installed, dir: i.dir, latest: i.latest }));
  const ignored = list
    .filter((i) => i.ignored)
    .map((i) => ({ name: i.name, reason: i.ignoreReason }));
  const settings = await readSettings();
  return {
    checkedAt: Date.now(),
    plugins: active,
    excluded,
    ignored,
    suppressPluginBanner: settings.suppressPluginBanner,
    floatingEnabled: settings.floatingEnabled,
    notifyEnabled: settings.notifyEnabled,
  };
}


async function exists(p) {
  return lstat(p).then(() => true).catch(() => false);
}


async function opsLog(entry) {
  try {
    await mkdir(DSH_HOME, { recursive: true }).catch(() => {});
    const line = JSON.stringify({ at: new Date().toISOString(), ...entry });
    await appendFile(OPS_LOG, line + "\n", "utf8");
  } catch {
    
  }
}


async function readBackupRoot() {
  const s = await readState();
  const v = s.backupRoot;
  return typeof v === "string" && v.trim() ? v.trim() : BACKUP_DIR_DEFAULT;
}

async function writeBackupRoot(path) {
  const p = String(path || "").trim();
  if (!p) throw Object.assign(new Error("backup folder path required"), { code: "EINVALID" });
  
  if (!/^[a-zA-Z]:[\\/]/.test(p) && !/^\\\\/.test(p)) {
    throw Object.assign(new Error("backup folder must be an absolute path"), { code: "EINVALID" });
  }
  await writeState({ backupRoot: p });
  return p;
}

async function backupDirs() {
  const root = await readBackupRoot();
  return { main: root, plugins: join(root, "plugins") };
}


let legacyMigrated = false;
async function migrateLegacyBackups() {
  if (legacyMigrated) return;
  legacyMigrated = true;
  try {
    const { plugins } = await backupDirs();
    if (!(await exists(plugins)) && (await exists(LEGACY_PLUGIN_BACKUP_ROOT))) {
      await mkdir(dirname(plugins), { recursive: true });
      await rename(LEGACY_PLUGIN_BACKUP_ROOT, plugins);
    }
  } catch {
    
  }
}


async function clearAllBackups() {
  const { main, plugins } = await backupDirs();
  let removed = 0;
  for (const d of [main, plugins]) {
    try {
      const entries = await readdir(d, { withFileTypes: true });
      for (const e of entries) {
        
        if (d === main && e.name === "plugins") continue;
        await rm(join(d, e.name), { recursive: true, force: true }).catch(() => {});
        removed++;
      }
    } catch {
      
    }
  }
  return { removed };
}



function pickFolderWithDialog(initialPath) {
  if (!IS_WIN32) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    
    
    const ps = [
      "Add-Type -AssemblyName System.Windows.Forms",
      "$owner = New-Object System.Windows.Forms.Form",
      '$owner.Text = "选择备份文件夹"',
      "$owner.TopMost = $true",
      "$owner.ShowInTaskbar = $true",
      "$owner.WindowState = 'Minimized'",
      "$owner.StartPosition = 'CenterScreen'",
      "$owner.Show()",
      "$owner.Activate()",
      "$f = New-Object System.Windows.Forms.FolderBrowserDialog",
      '$f.Description = "选择 dsh-update-checker 备份文件夹"',
      `$f.SelectedPath = '${String(initialPath || "").replace(/'/g, "''")}'`,
      "if ($f.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::WriteLine($f.SelectedPath) }",
      "$owner.Close()",
    ].join("; ");
    const encoded = Buffer.from(ps, "utf16le").toString("base64");
    const child = spawn(
      "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
      ["-NoProfile", "-EncodedCommand", encoded],
      { stdio: ["ignore", "pipe", "pipe"], windowsHide: true }
    );
    let out = "";
    child.stdout.on("data", (d) => {
      out += d.toString("utf8");
    });
    child.stderr.on("data", () => {
      
    });
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        
      }
      resolve(null);
    }, 5 * 60 * 1000);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", () => {
      clearTimeout(timer);
      const p = out.trim();
      resolve(p && /^[a-zA-Z]:[\\/]/.test(p) ? p : null);
    });
  });
}


let progressCache = null;

async function writeProgress(patch) {
  try {
    progressCache = { running: true, hostPid: process.pid, ...(progressCache || {}), ...patch, at: Date.now() };
    await writeFile(UPDATE_PROGRESS_FILE, JSON.stringify(progressCache, null, 2), "utf8");
  } catch {
    
  }
}

async function writeProgressRecord(record) {
  try {
    progressCache = record;
    await writeFile(UPDATE_PROGRESS_FILE, JSON.stringify(record, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

async function clearProgress() {
  progressCache = null;
  try {
    await rm(UPDATE_PROGRESS_FILE, { force: true });
  } catch {
    
  }
}

async function readProgress() {
  try {
    return JSON.parse(await readFile(UPDATE_PROGRESS_FILE, "utf8"));
  } catch {
    return null;
  }
}

function pidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === "EPERM");
  }
}

function isStaleProgressRecord(p, opts = {}) {
  if (!p || typeof p !== "object" || p.running !== true) return false;
  if (p.stale === true) return true;
  const alive = typeof opts.alive === "function" ? opts.alive : () => false;
  const now = Number.isFinite(opts.now) ? opts.now : Date.now();
  const staleMs = Number.isFinite(opts.staleMs) ? opts.staleMs : PROGRESS_STALE_MS;
  const workerPid = Number(p.workerPid);
  if (Number.isInteger(workerPid) && workerPid > 0) return !alive(workerPid);
  const hostPid = Number(p.hostPid);
  if (Number.isInteger(hostPid) && hostPid > 0) return !alive(hostPid);
  const at = Number(p.at || 0);
  return Boolean(at) && now - at > staleMs;
}

function isStaleProgress(p) {
  return isStaleProgressRecord(p, { alive: pidAlive });
}

function progressWorkerAlive(p) {
  const n = Number(p && p.workerPid);
  return Number.isInteger(n) && n > 0 && pidAlive(n);
}

async function reconcileStaleUpdateState(reason) {
  const p = await readProgress();
  if (!isStaleProgress(p)) return { changed: false };
  const at = Number(p.at || 0) || null;
  const record = {
    ...p,
    at: at || Date.now(),
    running: false,
    stale: true,
    phase: "error",
    percent: null,
    label: "上次更新已中断",
    error: `上次主程序更新未完成即被中断（服务已重启，后台任务已消失），已清理残留状态；可直接重新点击更新。原因：${reason}`,
    code: "E_INTERRUPTED",
    reconciledAt: Date.now(),
  };
  delete record.workerPid;
  delete record.hostPid;
  delete record.detail;
  delete record.count;
  await writeProgressRecord(record);
  await rm(UPDATE_LOCK_FILE, { force: true }).catch(() => {});
  await opsLog({ op: "main-update-stale-reconciled", reason, phase: p.phase, at });
  return { changed: true, phase: p.phase };
}

async function reconcileStaleUpdateLock() {
  let st = null;
  try {
    st = await lstat(UPDATE_LOCK_FILE);
  } catch {
    return { changed: false, absent: true };
  }
  if (progressWorkerAlive(await readProgress())) return { changed: false, live: true };
  const age = Date.now() - Number(st.mtimeMs || 0);
  if (age < LOCK_GRACE_MS) return { changed: false, fresh: true, age };
  await rm(UPDATE_LOCK_FILE, { force: true }).catch(() => {});
  await opsLog({ op: "update-lock-stale-removed", ageMs: age });
  return { changed: true, age };
}


async function countLockfilePackages(root) {
  try {
    const lk = JSON.parse(await readFile(join(root, "package-lock.json"), "utf8"));
    return lk && lk.packages ? Object.keys(lk.packages).filter((k) => k.startsWith("node_modules/")).length : 0;
  } catch {
    return 0;
  }
}




function runNpmProgress(args, opts = {}, onProgress) {
  return new Promise((resolve, reject) => {
    const timeoutMs = opts.timeout || 600000;
    const child = spawn(resolveNodeExe(), [getNpmCli(), ...args], {
      cwd: opts.cwd,
      windowsHide: true,
      env: opts.env,
    });
    let stdout = "";
    let stderr = "";
    let httpCount = 0;
    let lastEmit = 0;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill(); } catch {  }
    }, timeoutMs);
    
    let deadlocked = false;
    let lastActivity = Date.now();
    const markActivity = () => { lastActivity = Date.now(); };
    const deadlockTimer = setInterval(() => {
      if (!deadlocked && !timedOut && Date.now() - lastActivity > 120000) {
        deadlocked = true;
        try { child.kill(); } catch {  }
      }
    }, 15000);
    const maybeEmit = (done) => {
      const now = Date.now();
      if (onProgress && (done || now - lastEmit > 200)) {
        lastEmit = now;
        onProgress({ httpCount, tarballs: countNpmTarballFetches(stderr), done: !!done, stderrTail: stderr.slice(-400), stdoutTail: stdout.slice(-400) });
      }
    };
    child.stdout.on("data", (d) => {
      stdout += d.toString("utf8");
      markActivity();
      maybeEmit(false);
    });
    child.stderr.on("data", (d) => {
      const s = d.toString("utf8");
      stderr += s;
      httpCount += (s.match(/npm http /g) || []).length;
      markActivity();
      maybeEmit(false);
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      clearInterval(deadlockTimer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      clearInterval(deadlockTimer);
      maybeEmit(true);
      if (deadlocked) {
        const err = new Error(
          "npm deadlock detected (no output for 120s) — killed to protect the deployment"
        );
        err.stderr = stderr;
        err.stdout = stdout;
        err.code = "ENPMDEADLOCK";
        return reject(err);
      }
      if (timedOut) {
        const err = new Error(
          `npm install timed out after ${Math.round(timeoutMs / 1000)}s — killed to protect the deployment`
        );
        err.stderr = stderr;
        err.stdout = stdout;
        err.code = "ETIMEOUTNPM";
        return reject(err);
      }
      if (code !== 0) {
        const err = new Error(stderr.trim() || `npm exited with code ${code}`);
        err.stderr = stderr;
        err.stdout = stdout;
        err.code = "NPMEXIT";
        return reject(err);
      }
      resolve({ stdout, stderr });
    });
  });
}


function extractTarGzToDir(buf, destDir) {
  const gz = gunzipSync(buf);
  let off = 0;
  const entries = [];
  while (off + 512 <= gz.length) {
    const nameRaw = gz.subarray(off, off + 100).toString("utf8").replace(/\0.*$/, "");
    if (!nameRaw) break;
    const size = parseInt(gz.subarray(off + 124, off + 136).toString("utf8").replace(/\0.*$/, "").trim(), 8) || 0;
    const type = gz[off + 156] || 48;
    if (type === 48 || type === 0) entries.push({ name: nameRaw, data: gz.subarray(off + 512, off + 512 + size) });
    off += 512 + Math.ceil(size / 512) * 512;
  }
  const top = entries.map((e) => e.name.split("/")[0]).find(Boolean) || "package";
  const root = join(destDir, top);
  for (const e of entries) {
    const rel = e.name.split("/").slice(1).join("/");
    if (!rel) continue;
    const target = resolve(destDir, e.name); 
    if (!target.startsWith(resolve(destDir))) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, e.data);
  }
  return root;
}









export async function findDshPackageDir(root, pkgName) {
  const nm = join(root, "node_modules", "@deepseek-ai");
  const cands = [
    join(nm, pkgName),
    join(nm, "dsh", "node_modules", "@deepseek-ai", pkgName),
  ];
  for (const c of cands) {
    try {
      if (await exists(join(c, "package.json"))) {
        try { return await realpath(c); } catch { return c; }
      }
    } catch {}
  }
  return null;
}

export async function listDshPackageDirs(root) {
  const nm = join(root, "node_modules", "@deepseek-ai");
  const dirs = new Map();
  const add = async (base) => {
    try {
      const ents = await readdir(base, { withFileTypes: true });
      for (const e of ents) {
        if (!e.isDirectory()) continue;
        if (e.name === "dsh" || e.name.startsWith("dsh-")) {
          if (!dirs.has(e.name)) dirs.set(e.name, join(base, e.name));
        }
      }
    } catch {}
  };
  await add(nm);
  await add(join(nm, "dsh", "node_modules", "@deepseek-ai"));
  const out = [];
  for (const [name, dir] of dirs) out.push({ name, dir });
  return out;
}

export function looksLikeFileLockError(error) {
  const s = String((error && (error.stderr || error.message)) || error || "").toLowerCase();
  return /ebusy|resource busy|eperm|enotempty|eexist|being used by another process|access is denied|locked/.test(s);
}

export function shouldResetStaleLock(physVer, lockedVer, target) {
  return Boolean(physVer && lockedVer && lockedVer !== physVer && physVer !== target);
}

export async function installWithFileLockRetry(runInstall, opts = {}) {
  const maxAttempts = opts.maxAttempts || 3;
  const keepStopped = opts.keepStopped || (async () => ({ ok: true }));
  const isPortLocked = opts.isPortLocked || (async () => false);
  const sleep = opts.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const onRetry = opts.onRetry || (async () => {});
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const guard = await keepStopped();
    if (!guard.ok) {
      const err = new Error(`service could not be kept stopped: ${guard.error}`);
      err.code = "E_STOP";
      return { ok: false, error: err };
    }
    try {
      const result = await runInstall();
      return { ok: true, result };
    } catch (err) {
      lastErr = err;
      const locked = looksLikeFileLockError(err);
      const reoccupied = await isPortLocked();
      if (!locked && !reoccupied) return { ok: false, error: err };
      await onRetry({ attempt, locked, reoccupied, error: String((err && err.message) || err) });
      await sleep(1000 * attempt);
    }
  }
  return { ok: false, error: lastErr };
}

async function verifyDeployTree(deployRoot, targetVersion) {
  const problems = [];
  let packages = [];
  try {
    packages = await listDshPackageDirs(deployRoot);
  } catch {
    problems.push(`@deepseek-ai dir missing`);
    return { ok: false, problems };
  }
  if (packages.length === 0) {
    problems.push(`@deepseek-ai dir missing: ${join(deployRoot, "node_modules", "@deepseek-ai")}`);
    return { ok: false, problems };
  }
  const skippedPkgs = new Set();
  try {
    const sk = JSON.parse(
      await readFile(join(DSH_HOME, "dsh-update-checker-skipped-pkgs.json"), "utf8")
    );
    if (Array.isArray(sk && sk.skipped)) {
      for (const n of sk.skipped) skippedPkgs.add(n);
    }
  } catch {
    
  }
  
  for (const p of packages) {
    if (!p.name.startsWith("dsh-")) continue;
    if (skippedPkgs.has(p.name)) continue; 
    const pj = join(p.dir, "package.json");
    try {
      const pkg = JSON.parse(await readFile(pj, "utf8"));
      if (pkg.version !== targetVersion) {
        problems.push(`${p.name} version ${pkg.version || "?"} != target ${targetVersion}`);
      }
    } catch {
      problems.push(`${p.name} package.json missing/unreadable`);
    }
  }
  
  const fwDir = await findDshPackageDir(deployRoot, "dsh-web-frontend");
  if (!fwDir) {
    problems.push("dsh-web-frontend not found (top-level or nested)");
  } else {
    const dist = join(fwDir, "dist");
    try {
      const indexHtml = await readFile(join(dist, "index.html"), "utf8");
      const refs = [...indexHtml.matchAll(/["'](\/assets\/[^"']+)["']/g)].map((m) => m[1]);
      const present = new Set();
      const walk = async (dir) => {
        const ents = await readdir(dir, { withFileTypes: true }).catch(() => []);
        for (const e of ents) {
          const full = join(dir, e.name);
          if (e.isDirectory()) await walk(full);
          else {
            let rel = full.slice(dist.length).replace(/\\/g, "/");
            if (!rel.startsWith("/")) rel = "/" + rel;
            present.add(rel);
          }
        }
      };
      await walk(dist);
      for (const ref of refs) {
        if (!present.has(ref)) problems.push(`dist missing asset: ${ref}`);
      }
      
      if (!(await exists(join(fwDir, "package.json")))) {
        problems.push("dsh-web-frontend package.json missing (metadata wiped)");
      }
    } catch {
      problems.push(`dsh-web-frontend dist/index.html unreadable`);
    }
  }
  
  
  
  const ENTRY_NAMES = ["client.js", "index.js", "index.cjs", "index.mjs", "bin.js", "main.js", "server.js"];
  for (const p of packages) {
    if (skippedPkgs.has(p.name)) continue; 
    const pkgDir = p.dir;
    const hasLib = await exists(join(pkgDir, "lib"));
    if (!hasLib) continue; 
    let entry = false;
    for (const en of ENTRY_NAMES) {
      if (await exists(join(pkgDir, "lib", en))) { entry = true; break; }
    }
    if (!entry) {
      for (const en of ENTRY_NAMES) {
        if (await exists(join(pkgDir, en))) { entry = true; break; }
      }
    }
    if (!entry) problems.push(`${p.name} has lib/ but no entry file (empty shell)`);
  }
  return { ok: problems.length === 0, problems };
}



function resolveEntryFile(pkg) {
  if (pkg && typeof pkg.main === "string" && pkg.main) return pkg.main;
  const ex = pkg && pkg.exports;
  if (ex) {
    if (typeof ex === "string") return ex;
    const dot = ex["."];
    if (typeof dot === "string") return dot;
    if (dot && typeof dot === "object") {
      const req = dot.require || dot.import || dot.default;
      if (typeof req === "string") return req;
    }
  }
  return null;
}




async function backupAndReplace(dst, src, filter, manifestSpec) {
  try {
    const st = await lstat(dst);
    if (st.isSymbolicLink()) await rm(dst, { recursive: false, force: true });
  } catch {
    
  }
  let backupDir = null;
  if (await exists(dst)) {
    await migrateLegacyBackups();
    backupDir = join((await backupDirs()).plugins, `${basename(dst)}-${Date.now()}`);
    await mkdir(backupDir, { recursive: true });
    await cp(dst, join(backupDir, basename(dst)), { recursive: true, force: true });
    let pkgName = null;
    try {
      pkgName = JSON.parse(await readFile(join(dst, "package.json"), "utf8")).name;
    } catch {
      
    }
    await writeFile(
      join(backupDir, "backup-info.json"),
      JSON.stringify(
        {
          name: basename(dst),
          pkgName,
          original: dst,
          at: Date.now(),
          manifestSpec: typeof manifestSpec === "string" ? manifestSpec : null,
        },
        null,
        2
      ),
      "utf8"
    );
  }
  const swap = await swapDirectoryInPlace(dst, src, filter, {
    restoreFrom: backupDir ? join(backupDir, basename(dst)) : null,
  });
  return { backupDir, swap };
}

export function isDirectoryRenameBlocked(error) {
  const code = error && error.code;
  if (code === "EPERM" || code === "EACCES") return true;
  const msg = String((error && error.message) || "");
  return /operation not permitted|access is denied|being used by another process/i.test(msg);
}

async function walkTree(root, filter) {
  const files = [];
  const dirs = [];
  const walk = async (dir, rel) => {
    let entries = [];
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      const full = join(dir, entry.name);
      if (filter && !filter(full)) continue;
      if (entry.isDirectory()) {
        dirs.push(childRel);
        await walk(full, childRel);
      } else {
        files.push({ rel: childRel, full });
      }
    }
  };
  await walk(root, "");
  return { files, dirs };
}

async function syncDirectoryInPlace(dst, src, filter) {
  const source = await walkTree(src, filter);
  const current = await walkTree(dst, null);
  const sourceFiles = new Set(source.files.map((f) => f.rel));
  const sourceDirs = new Set(source.dirs);
  await mkdir(dst, { recursive: true });
  for (const dir of source.dirs) {
    try {
      await mkdir(join(dst, dir), { recursive: true });
    } catch {
    }
  }
  const failures = [];
  let written = 0;
  for (const file of source.files) {
    const target = join(dst, file.rel);
    try {
      await mkdir(dirname(target), { recursive: true });
      try {
        const st = await lstat(target);
        if (st.isDirectory()) await rm(target, { recursive: true, force: true });
      } catch {
      }
      await cp(file.full, target, { recursive: true, force: true });
      written += 1;
    } catch (err) {
      failures.push({ path: file.rel, error: truncate(String((err && err.message) || err), 300) });
    }
  }
  let removed = 0;
  const leftovers = [];
  for (const file of current.files) {
    if (sourceFiles.has(file.rel)) continue;
    try {
      await rm(file.full, { force: true });
      removed += 1;
    } catch (err) {
      leftovers.push({ path: file.rel, error: truncate(String((err && err.message) || err), 300) });
    }
  }
  const staleDirs = current.dirs
    .filter((d) => !sourceDirs.has(d))
    .sort((a, b) => b.split("/").length - a.split("/").length);
  let removedDirs = 0;
  for (const dir of staleDirs) {
    const target = join(dst, dir);
    if (!(await exists(target))) continue;
    try {
      await rm(target, { recursive: true, force: true });
      removedDirs += 1;
    } catch (err) {
      leftovers.push({ path: dir, error: truncate(String((err && err.message) || err), 300) });
    }
  }
  if (failures.length) {
    const err = new Error(
      `in-place sync wrote ${written}/${source.files.length} files, ${failures.length} failed: ${truncate(
        failures.map((f) => f.path).join(", "),
        800
      )}`
    );
    err.code = "EINPLACESYNC";
    err.failures = failures;
    err.leftovers = leftovers;
    throw err;
  }
  return {
    mode: "in-place",
    written,
    removedFiles: removed,
    removedDirs,
    totalFiles: source.files.length,
    leftovers: leftovers.slice(0, 50),
    leftoverCount: leftovers.length,
  };
}

async function restoreDirectoryFromBackup(dst, backupCopy) {
  if (!backupCopy) return false;
  try {
    const st = await lstat(backupCopy);
    if (!st.isDirectory()) return false;
  } catch {
    return false;
  }
  try {
    await syncDirectoryInPlace(dst, backupCopy, null);
    return true;
  } catch {
    return false;
  }
}

async function swapDirectoryInPlace(dst, src, filter, opts = {}) {
  const parent = dirname(dst);
  await mkdir(parent, { recursive: true }).catch(() => {});
  const stamp = `${Date.now()}-${process.pid}`;
  const stagingDir = join(parent, `${UC_TMP_PREFIX}staging-${basename(dst)}-${stamp}`);
  const trashDir = join(parent, `${UC_TMP_PREFIX}trash-${basename(dst)}-${stamp}`);
  await sweepUpdateTempDirs(parent, basename(dst));
  await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
  try {
    await cp(src, stagingDir, { recursive: true, force: true, ...(filter ? { filter } : {}) });
  } catch (err) {
    await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }
  let movedAside = false;
  try {
    if (await exists(dst)) {
      await rename(dst, trashDir);
      movedAside = true;
    }
    await rename(stagingDir, dst);
  } catch (err) {
    if (!movedAside && isDirectoryRenameBlocked(err)) {
      try {
        const sync = await syncDirectoryInPlace(dst, stagingDir, filter);
        await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
        await opsLog({
          op: "plugin-update-inplace-sync",
          dir: dst,
          reason: truncate(String((err && err.message) || err), 300),
          written: sync.written,
          totalFiles: sync.totalFiles,
          removedFiles: sync.removedFiles,
          removedDirs: sync.removedDirs,
          leftoverCount: sync.leftoverCount,
          leftovers: sync.leftovers,
        });
        return { stagingDir, trashDir: null, movedAside: false, trashRemoved: true, inPlace: true, sync };
      } catch (syncErr) {
        const restored = await restoreDirectoryFromBackup(dst, opts.restoreFrom);
        await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
        await opsLog({
          op: "plugin-update-inplace-sync-failed",
          dir: dst,
          renameError: truncate(String((err && err.message) || err), 300),
          syncError: truncate(String((syncErr && syncErr.message) || syncErr), 500),
          restored,
          backup: opts.restoreFrom || null,
        });
        const hint =
          "该插件目录被宿主（或其技能目录监视器）持有句柄，目录无法重命名且原地同步失败；请关闭 DSH 后在命令行执行插件更新。";
        const wrapped = new Error(
          `${err.message} — in-place sync also failed (${syncErr.message}); ${hint}${
            restored ? " 已从备份还原" : ` 备份保留在 ${opts.restoreFrom || "?"}`
          }`
        );
        wrapped.code = err.code || "EPERM";
        wrapped.leftovers = syncErr.leftovers || null;
        throw wrapped;
      }
    }
    await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
    if (movedAside) {
      try {
        await rename(trashDir, dst);
      } catch (restoreErr) {
        err.message = `${err.message} — rollback of the original directory ALSO FAILED (${restoreErr.message}); original content is kept at ${trashDir}`;
      }
    }
    throw err;
  }
  let trashRemoved = true;
  if (movedAside) {
    try {
      await rm(trashDir, { recursive: true, force: true });
    } catch {
      trashRemoved = false;
      await opsLog({
        op: "plugin-update-trash-kept",
        dir: trashDir,
        note: "a locked file blocked deletion; it is removed on a later update",
      });
    }
  }
  return { stagingDir, trashDir, movedAside, trashRemoved };
}

async function sweepUpdateTempDirs(parent, base) {
  let entries = [];
  try {
    entries = await readdir(parent, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (!e.name.startsWith(UC_TMP_PREFIX)) continue;
    if (base && !e.name.includes(`-${base}-`)) continue;
    await rm(join(parent, e.name), { recursive: true, force: true }).catch(() => {});
  }
}



function planDepMerges(depSpecs, installedMap) {
  const out = [];
  for (const [dep, range] of Object.entries(depSpecs || {})) {
    const installed = Object.prototype.hasOwnProperty.call(installedMap || {}, dep)
      ? installedMap[dep]
      : null;
    if (installed === null || installed === undefined) {
      out.push({ dep, range, installed: null, action: "copy" });
      continue;
    }
    if (typeof installed !== "string") {
      out.push({ dep, range, installed, action: "replace" });
      continue;
    }
    out.push({
      dep,
      range,
      installed,
      action: satisfies(installed, range) ? "keep" : "replace",
    });
  }
  return out;
}










function derivePersistedSpec(oldSpec, newVersion, gh) {
  if (!oldSpec || typeof oldSpec !== "string") return null;
  const s = oldSpec.trim();
  if (!s) return null;
  if (typeof newVersion !== "string" || !/^\d+\.\d+\.\d+([-.][0-9A-Za-z.-]+)?$/.test(newVersion)) {
    return null; 
  }
  const caretTilde = /^(\^|~)/.exec(s);
  if (caretTilde) return `${caretTilde[1]}${newVersion}`;
  if (/^[vV]?\d+\.\d+\.\d+([-.][0-9A-Za-z.-]+)?$/.test(s)) return newVersion; 
  const cmp = /^([<>=]+)/.exec(s);
  if (cmp && !/[\s|]/.test(s)) return `${cmp[1]}${newVersion}`; 
  if (/^[\d\s<>=~^|*-]/.test(s)) return `^${newVersion}`; 
  if (gh && gh.source === "github" && gh.tag) {
    const m = /^(?:git\+)?(?:https?:\/\/github\.com\/|git:\/\/github\.com\/|github:)([^#]+?)(?:\.git)?(?:#.*)?$/.exec(s);
    if (m && m[1]) return `github:${m[1]}#${gh.tag}`;
    if (gh.owner && gh.repo) return `github:${gh.owner}/${gh.repo}#${gh.tag}`;
  }
  return null;
}


async function backupDep(name, dst) {
  const root = join((await backupDirs()).plugins, `dep-${name.replace(/[/\\]/g, "-")}-${Date.now()}`);
  await mkdir(root, { recursive: true });
  await cp(dst, join(root, basename(dst)), { recursive: true, force: true });
  return root;
}



async function mergeDependencies(depRoot, targetDir) {
  let pkg;
  try {
    pkg = JSON.parse(await readFile(join(targetDir, "package.json"), "utf8"));
  } catch {
    return [];
  }
  const specs = { ...(pkg.dependencies || {}), ...(pkg.optionalDependencies || {}) };
  const installedMap = {};
  for (const dep of Object.keys(specs)) {
    const rel = dep.split("/");
    const dDst = join(PROFILE_NODE_MODULES, ...rel);
    try {
      const st = await lstat(dDst);
      if (st.isSymbolicLink()) {
        installedMap[dep] = "·junction·";
        continue;
      }
      installedMap[dep] = JSON.parse(await readFile(join(dDst, "package.json"), "utf8")).version;
    } catch {
      installedMap[dep] = null;
    }
  }
  const plan = planDepMerges(specs, installedMap);
  const results = [];
  for (const item of plan) {
    const rel = item.dep.split("/");
    const dSrc = join(depRoot, ...rel);
    if (!(await exists(dSrc))) {
      results.push({ dep: item.dep, action: "missing-in-tmp", range: item.range });
      continue;
    }
    if (item.installed === "·junction·") {
      results.push({ dep: item.dep, action: "keep-junction", range: item.range });
      continue;
    }
    const dDst = join(PROFILE_NODE_MODULES, ...rel);
    if (item.action === "copy") {
      await mkdir(dirname(dDst), { recursive: true }).catch(() => {});
      await cp(dSrc, dDst, { recursive: true, force: true });
      results.push({ dep: item.dep, action: "copy", range: item.range, from: null });
    } else if (item.action === "replace") {
      const backupDir = await backupDep(item.dep, dDst).catch(() => null);
      await rm(dDst, { recursive: true, force: true }).catch(() => {});
      await cp(dSrc, dDst, { recursive: true, force: true });
      results.push({
        dep: item.dep,
        action: "replace",
        range: item.range,
        from: item.installed,
        backup: backupDir,
      });
    } else {
      results.push({ dep: item.dep, action: "keep", range: item.range, from: item.installed });
    }
  }
  return results;
}


async function collectScriptPackages(nmDir) {
  const out = [];
  async function walk(dir) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (!e.isDirectory() || e.name === ".bin") continue;
      const sub = join(dir, e.name);
      if (e.name.startsWith("@")) {
        await walk(sub);
        continue;
      }
      try {
        const pj = JSON.parse(await readFile(join(sub, "package.json"), "utf8"));
        const sc = pj.scripts || {};
        if (sc.install || sc.preinstall || sc.postinstall) out.push(pj.name || e.name);
      } catch {
        
      }
    }
  }
  await walk(nmDir);
  return [...new Set(out)];
}



function buildPnpmStageAddArgs(dir, spec) {
  return ["add", spec, "--dir", dir, "--registry", REGISTRY, "--reporter", "append-only"];
}


function buildPnpmStageInstallArgs(root) {
  return ["install", "--dir", root, "--prod", "--registry", REGISTRY, "--reporter", "append-only"];
}


const TRANSIENT_NET_CODES = [
  "ECONNRESET",
  "ECONNABORTED",
  "ETIMEDOUT",
  "ESOCKETTIMEDOUT",
  "EAI_AGAIN",
  "ENOTFOUND",
  "ECONNREFUSED",
  "ERR_SOCKET_TIMEOUT",
  "EPIPE",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENETDOWN",
];

const TRANSIENT_NET_RE =
  /econnreset|econnaborted|etimedout|esockettimedout|eai_again|err_socket_timeout|socket hang up|invalid response body|read econnreset|network timeout|temporary failure in name resolution|connection reset by peer|fetch failed|network request failed|ehostunreach|enetunreach|enetdown/i;

function isTransientNetworkError(err) {
  if (!err) return false;
  const code = String(err.code || (err.originalError && err.originalError.code) || "");
  if (TRANSIENT_NET_CODES.includes(code)) return true;
  const text = String((err.stderr || "") + " " + (err.message || "") + " " + (err.stdout || ""));
  return TRANSIENT_NET_RE.test(text);
}

function installRetryDelays(env = process.env) {
  const raw = String(env.DSH_UC_INSTALL_RETRY_DELAYS || "").trim();
  if (raw) {
    const list = raw
      .split(/[,\s]+/)
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (list.length) return list;
  }
  return [2000, 5000, 15000];
}

function withJitter(ms) {
  const delta = Math.round(ms * 0.15);
  if (delta <= 0) return ms;
  return Math.max(0, ms + Math.round((Math.random() * 2 - 1) * delta));
}

async function runWithNetworkRetry(runOnce, opts = {}) {
  const delays = Array.isArray(opts.delays) && opts.delays.length ? opts.delays : installRetryDelays();
  const maxAttempts = Math.max(1, Math.min(6, Number(opts.maxAttempts) || delays.length + 1));
  const sleep = opts.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const onRetry = opts.onRetry || (async () => {});
  const label = opts.label || "install";
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return { ok: true, result: await runOnce(), attempts: attempt };
    } catch (err) {
      lastErr = err;
      const retryable = isTransientNetworkError(err);
      if (!retryable || attempt >= maxAttempts) return { ok: false, error: err, attempts: attempt };
      const delay = withJitter(delays[Math.min(attempt - 1, delays.length - 1)]);
      try {
        await onRetry({
          label,
          attempt,
          maxAttempts,
          delay,
          error: truncate(String((err && (err.stderr || err.message)) || err), 400),
        });
      } catch {
        
      }
      await sleep(delay);
    }
  }
  return { ok: false, error: lastErr, attempts: maxAttempts };
}

async function runStagingInstall({ npmArgs, pnpmArgs, cwd, label = "staging-install" }) {
  const npmCli = safeGetNpmCli();
  const pm = npmCli ? null : desktopPackageManager();
  if (!npmCli && !pm) {
    getNpmCli();
    throw Object.assign(new Error("no package installer available"), { code: "ENPMCLI" });
  }
  const run = npmCli
    ? () => runNpm(npmArgs, { cwd, timeout: 600000 })
    : async () => {
        await runPnpm(pnpmArgs, { cwd, timeout: 600000 });
        return { stdout: `pnpm staging install (${pm.source})`, stderr: "" };
      };
  const attempt = await runWithNetworkRetry(run, {
    label,
    onRetry: async (info) => {
      await opsLog({
        op: "plugin-install-retry",
        label: info.label,
        attempt: info.attempt,
        maxAttempts: info.maxAttempts,
        delayMs: info.delay,
        error: info.error,
      }).catch(() => {});
    },
  });
  if (!attempt.ok) {
    const err = attempt.error;
    if (attempt.attempts > 1 && isTransientNetworkError(err)) {
      const wrapped = new Error(
        `${String((err && err.message) || err)}（网络重试 ${attempt.attempts} 次仍失败，可稍后重试）`
      );
      wrapped.code = err && err.code;
      wrapped.stderr = err && err.stderr;
      wrapped.stdout = err && err.stdout;
      wrapped.attempts = attempt.attempts;
      throw wrapped;
    }
    throw err;
  }
  return attempt.result;
}


async function ensureScriptsBuilt(nmRoot, extraArgs) {
  if (!safeGetNpmCli() && desktopPackageManager()) {
    const names = await collectScriptPackages(join(nmRoot, "node_modules"));
    if (!names.length) return { npmMajor: null, pass2: false, names: [], pm: "pnpm" };
    await runPnpm(["rebuild", ...names], { cwd: nmRoot, timeout: 600000 });
    return { npmMajor: null, pass2: true, names, pm: "pnpm" };
  }
  const npmMajor = readNpmMajor();
  if (npmMajor === null || npmMajor < 12) return { npmMajor, pass2: false };
  const names = await collectScriptPackages(join(nmRoot, "node_modules"));
  if (!names.length) return { npmMajor, pass2: false, names: [] };
  const args = [
    "install",
    "--prefix",
    nmRoot,
    "--no-save",
    "--package-lock=false",
    "--registry",
    REGISTRY,
    "--no-audit",
    "--no-fund",
    `--allow-scripts=${names.join(",")}`,
  ];
  await runNpm(args, { cwd: nmRoot, timeout: 600000 });
  return { npmMajor, pass2: true, names };
}


function buildPluginInstallArgs(tmp, spec) {
  return [
    "install",
    spec,
    "--prefix",
    tmp,
    "--no-save",
    "--package-lock=false",
    "--registry",
    REGISTRY,
    "--no-audit",
    "--no-fund",
    "--legacy-peer-deps",
    ...NPM_FETCH_RETRY_ARGS,
  ];
}


function buildStageInstallArgs(root) {
  return [
    "install",
    "--prefix",
    root,
    "--no-save",
    "--package-lock=false",
    "--registry",
    REGISTRY,
    "--no-audit",
    "--no-fund",
    "--omit=dev",
    "--legacy-peer-deps",
    ...NPM_FETCH_RETRY_ARGS,
  ];
}


async function finalizePluginInstall(target, pkgRoot, depRoot, extra, copyFilter) {
  const newPkg = JSON.parse(await readFile(join(pkgRoot, "package.json"), "utf8"));
  const newVersion =
    typeof newPkg.version === "string" && newPkg.version ? newPkg.version : null;
  if (!newVersion) throw new Error("new plugin package.json has no version");
  const manifestSpec = await readManifestSpecFor(target.name, target.dir);
  const replaced = await backupAndReplace(target.dir, pkgRoot, copyFilter, manifestSpec);
  const backupDir = replaced.backupDir;
  const installMode = replaced.swap && replaced.swap.inPlace ? "in-place" : "swap";
  const declaredGitSpec = /^(?:github:|git\+|git:|https?:\/\/)/i.test(String(manifestSpec || ""));
  const persistWarning =
    declaredGitSpec && extra && extra.source === "npm"
      ? `profile 声明为 ${manifestSpec}，本次从 npm 安装 ${newVersion}；为避免改写声明来源，manifest 未改动（如需跟随 GitHub tag，请手动改 pin 后再更新）`
      : null;
  const merged = await mergeDependencies(depRoot, target.dir);
  npmLatestCache.delete(target.name);
  if (target.ghRepo) ghLatestCache.delete(target.ghRepo);
  await writeSuppressPluginBanner(false);
  
  
  const persisted = await persistPluginUpdate({
    name: target.name,
    newVersion,
    targetDir: target.dir,
    gh:
      extra && extra.source === "github"
        ? {
            source: "github",
            owner: target.ghRepo ? String(target.ghRepo).split("/")[0] : null,
            repo: target.ghRepo ? String(target.ghRepo).split("/")[1] : null,
            tag: extra.ghTag || null,
          }
        : null,
  }).catch((err) => ({
    manifest: [],
    lockfile: [],
    error: truncate(String((err && err.message) || err), 1000),
  }));
  
  
  
  
  let mount = null;
  try {
    mount = await ensurePluginMount();
    lastMountReport = mount;
  } catch (err) {
    mount = { ok: false, errors: [{ step: "mount", error: String((err && err.message) || err) }] };
  }
  return {
    ok: true,
    name: target.name,
    installed: newVersion,
    backupDir,
    merged,
    source: extra.source,
    installMode,
    persisted,
    persistWarning,
    leftovers: replaced.swap && replaced.swap.sync ? replaced.swap.sync.leftoverCount || 0 : 0,
    npmOutput: extra.npmOutput || null,
    allowScripts: extra.allowScripts || null,
    mount,
  };
}










function profileDirOf(targetDir) {
  if (!targetDir || !PROFILES_ROOT) return null;
  const rel = String(targetDir);
  if (!rel.startsWith(PROFILES_ROOT)) return null;
  const rest = rel.slice(PROFILES_ROOT.length).split(/[\\/]/).filter(Boolean);
  if (rest.length >= 2 && rest[1] === "node_modules") return join(PROFILES_ROOT, rest[0]);
  return null;
}



async function findDeclaringProfiles(pluginName, targetDir) {
  const out = new Set();
  const implied = profileDirOf(targetDir);
  if (implied) out.add(implied);
  try {
    const dirs = await readdir(PROFILES_ROOT, { withFileTypes: true });
    for (const d of dirs) {
      if (!d.isDirectory()) continue;
      const manifest = join(PROFILES_ROOT, d.name, "package.json");
      let pkg;
      try {
        pkg = JSON.parse(await readFile(manifest, "utf8"));
      } catch {
        continue;
      }
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (Object.prototype.hasOwnProperty.call(deps, pluginName)) out.add(join(PROFILES_ROOT, d.name));
    }
  } catch {
    
  }
  return [...out];
}


async function readManifestSpecFor(pluginName, targetDir) {
  const profiles = await findDeclaringProfiles(pluginName, targetDir);
  for (const dir of profiles) {
    try {
      const pkg = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
      const section = declaredSection(pkg, pluginName);
      const spec = pkg[section] && pkg[section][pluginName];
      if (typeof spec === "string") return spec;
    } catch {
      
    }
  }
  return null;
}

async function listProfileDirs() {
  let dirs;
  try {
    dirs = await readdir(PROFILES_ROOT, { withFileTypes: true });
  } catch {
    return [];
  }
  const out = [];
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const dir = join(PROFILES_ROOT, d.name);
    const pkg = await readJsonFile(join(dir, "package.json"));
    if (!pkg || typeof pkg !== "object") continue;
    out.push({ name: d.name, dir, pkg, isHarnessProfile: Boolean(pkg.dsh) });
  }
  return out;
}

async function ensurePluginMount() {
  const report = {
    pluginDir: null,
    profiles: [],
    declared: [],
    linked: [],
    removedLegacyLink: [],
    errors: [],
  };
  let realNM = null;
  try {
    realNM = await realpath(PROFILE_NODE_MODULES);
  } catch {
    report.skipped = "profiles/node_modules missing";
    return report;
  }
  const pluginDir = join(realNM, SELF);
  const selfPkg = await readJsonFile(join(pluginDir, "package.json"));
  if (!selfPkg) {
    report.skipped = `${SELF} is not installed in ${realNM}`;
    return report;
  }
  report.pluginDir = pluginDir;

  
  
  const spec = derivePersistedSpec(null, selfPkg.version, null) || `^${selfPkg.version}`;
  const profiles = await listProfileDirs();
  if (!profiles.length) report.skipped = "no profile with a package.json";

  for (const p of profiles) {
    const entry = { profile: p.name, linked: false, declared: false };
    report.profiles.push(entry);

    const linkPath = join(p.dir, "node_modules", SELF);
    try {
      const r = await linkPackageIntoProfile(pluginDir, linkPath, SELF, { expectedName: SELF });
      if (!r.ok) {
        entry.error = r.error;
        report.errors.push({ profile: p.name, step: "link", error: r.error });
      } else {
        entry.linked = true;
        if (r.replaced) {
          entry.replaced = r.replaced;
          report.linked.push({ profile: p.name, replaced: r.replaced });
        }
      }
    } catch (err) {
      const msg = String((err && err.message) || err);
      entry.error = msg;
      report.errors.push({ profile: p.name, step: "link", error: msg });
    }

    if (p.isHarnessProfile) {
      
      
      
      
      const section = declaredSection(p.pkg, SELF);
      const current = (p.pkg[section] && p.pkg[section][SELF]) || null;
      if (typeof current === "string") {
        entry.declared = true;
        entry.section = section;
        if (!/^[\^~]/.test(current.trim())) entry.foreignDecl = current;
      } else {
        try {
          p.pkg[section] = { ...(p.pkg[section] || {}), [SELF]: spec };
          await writeFile(
            join(p.dir, "package.json"),
            JSON.stringify(p.pkg, null, 2) + "\n",
            "utf8"
          );
          entry.declared = true;
          entry.added = true;
          entry.section = section;
          report.declared.push({ profile: p.name, spec, section });
        } catch (err) {
          const msg = String((err && err.message) || err);
          entry.error = msg;
          report.errors.push({ profile: p.name, step: "declare", error: msg });
        }
      }
    } else {
      entry.declared = false;
      entry.notAProfile = true;
    }
  }

  
  
  const legacy = join(PROFILE_NODE_MODULES, SELF);
  try {
    const st = await lstat(legacy);
    if (st.isSymbolicLink()) {
      const rp = await realpath(legacy).catch(() => null);
      const pluginReal = await realpath(pluginDir).catch(() => null);
      if (rp && pluginReal && rp !== pluginReal) {
        await rm(legacy, { recursive: false, force: true });
        report.removedLegacyLink.push(legacy);
      }
    }
  } catch {
    
  }

  if (report.linked.length || report.declared.length || report.removedLegacyLink.length) {
    await opsLog({
      op: "plugin-self-mount",
      pluginDir,
      linked: report.linked,
      declared: report.declared,
      removedLegacyLink: report.removedLegacyLink,
      errors: report.errors,
    });
  }
  report.ok = report.errors.length === 0;
  return report;
}













function pnpmCandidates(exeDir, npmCli, platform = process.platform) {
  const isWin = platform === "win32";
  const list = [];
  
  list.push({ cmd: join(exeDir, "node_modules", "pnpm", "bin", "pnpm.cjs"), viaNode: true, corepack: false });
  
  list.push({ cmd: join(exeDir, "..", "lib", "node_modules", "pnpm", "bin", "pnpm.cjs"), viaNode: true, corepack: false });
  if (!isWin) {
    
    list.push({ cmd: join(exeDir, "pnpm"), viaNode: false, corepack: false });
    list.push({ cmd: join(exeDir, "corepack"), viaNode: false, corepack: true });
  } else {
    
    list.push({ cmd: join(exeDir, "corepack.cmd"), viaNode: false, corepack: true });
    list.push({ cmd: join(exeDir, "corepack.exe"), viaNode: false, corepack: true });
  }
  
  
  if (npmCli) {
    const npmGlobalRoot = dirname(dirname(dirname(npmCli)));
    list.push({ cmd: join(npmGlobalRoot, "pnpm", "bin", "pnpm.cjs"), viaNode: true, corepack: false });
    if (isWin) {
      list.push({ cmd: join(npmGlobalRoot, "pnpm", "bin", "pnpm.cmd"), viaNode: false, corepack: false });
    }
  }
  return list;
}



function findPnpmInPath() {
  const isWin = process.platform === "win32";
  const exts = isWin ? [".cmd", ".exe", ".bat"] : [""];
  const dirs = String(process.env.PATH || "").split(delimiter).filter(Boolean);
  for (const dir of dirs) {
    for (const ext of exts) {
      const shim = join(dir, "pnpm" + ext);
      if (!existsSync(shim)) continue;
      if (isWin && ext === ".cmd") {
        const real = join(dir, "node_modules", "pnpm", "bin", "pnpm.cjs");
        if (existsSync(real)) return { cmd: real, viaNode: true, corepack: false };
      }
      return { cmd: shim, viaNode: false, corepack: false };
    }
  }
  return null;
}

function findPnpm() {
  if (process.env.DSH_UC_PNPM_BIN) {
    if (process.env.DSH_UC_PNPM_BIN === "__none__") return null;
    return {
      cmd: process.env.DSH_UC_PNPM_BIN,
      viaNode: /\.(?:m|c)?js$/i.test(process.env.DSH_UC_PNPM_BIN),
      corepack: false,
    };
  }
  const bundled = desktopPackageManager();
  if (bundled) return { cmd: bundled.pnpmEntry, viaNode: true, corepack: false, electronNode: true };
  for (const c of pnpmCandidates(dirname(resolveNodeExe()), safeGetNpmCli())) {
    if (existsSync(c.cmd)) return c;
  }
  return findPnpmInPath();
}

async function runPnpm(args, opts = {}) {
  const found = findPnpm();
  if (!found) throw Object.assign(new Error("pnpm not found"), { code: "ENOPNPM" });
  const attempts = [found];
  if (found.electronNode) {
    const fallback =
      pnpmCandidates(dirname(resolveNodeExe()), safeGetNpmCli()).find((c) => {
        try {
          return existsSync(c.cmd);
        } catch {
          return false;
        }
      }) || findPnpmInPath();
    if (fallback && fallback.cmd !== found.cmd) attempts.push(fallback);
  }
  let lastError = null;
  for (const candidate of attempts) {
    const pm = candidate.electronNode ? desktopPackageManager() : null;
    const argv = candidate.corepack ? ["pnpm", ...args] : args;
    const exe = candidate.viaNode ? (pm ? pm.nodeExe : resolveNodeExe()) : null;
    const exeArgs = candidate.viaNode
      ? pm
        ? ["--expose-internals", candidate.cmd, ...argv]
        : [candidate.cmd, ...argv]
      : [candidate.cmd, ...argv];
    const cmd = exe
      ? `"${exe}" ${exeArgs.map((a) => `"${a}"`).join(" ")}`
      : exeArgs.map((a) => `"${a}"`).join(" ");
    try {
      return await execP(cmd, {
        cwd: opts.cwd,
        timeout: opts.timeout || 600000,
        maxBuffer: opts.maxBuffer || 8 * 1024 * 1024,
        windowsHide: true,
        env: pm ? { ...process.env, ...pm.env } : process.env,
      });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}



async function syncLockfile(profileDir) {
  if (await exists(join(profileDir, "pnpm-lock.yaml"))) {
    try {
      const { stdout, stderr } = await runPnpm(
        ["install", "--lockfile-only", "--no-frozen-lockfile"],
        { cwd: profileDir }
      );
      return { profile: profileDir, pm: "pnpm", ok: true, output: truncate((stdout || "") + (stderr || ""), 1000) };
    } catch (err) {
      return {
        profile: profileDir,
        pm: "pnpm",
        ok: false,
        code: err && err.code,
        error: truncate(String((err && err.message) || err), 1000),
      };
    }
  }
  if (await exists(join(profileDir, "package-lock.json"))) {
    try {
      const { stdout, stderr } = await runNpm(
        ["install", "--package-lock-only", "--registry", REGISTRY, "--no-audit", "--no-fund"],
        { cwd: profileDir }
      );
      return { profile: profileDir, pm: "npm", ok: true, output: truncate((stdout || "") + (stderr || ""), 1000) };
    } catch (err) {
      return {
        profile: profileDir,
        pm: "npm",
        ok: false,
        code: err && err.code,
        error: truncate(String((err && err.message) || err), 1000),
      };
    }
  }
  return { profile: profileDir, pm: null, ok: true, skipped: true };
}


function declaredSection(pkg, name) {
  if (pkg && pkg.devDependencies && Object.prototype.hasOwnProperty.call(pkg.devDependencies, name)) {
    return "devDependencies";
  }
  return "dependencies";
}


async function persistPluginSpec(name, targetDir, newSpec) {
  const profiles = await findDeclaringProfiles(name, targetDir);
  const manifest = [];
  for (const dir of profiles) {
    try {
      const manifestPath = join(dir, "package.json");
      const pkg = JSON.parse(await readFile(manifestPath, "utf8"));
      const section = declaredSection(pkg, name);
      const deps = pkg[section] || {};
      const oldSpec = deps[name];
      if (oldSpec === newSpec) {
        manifest.push({ profile: dir, changed: false, spec: newSpec });
        continue;
      }
      deps[name] = newSpec;
      pkg[section] = deps;
      await writeFile(manifestPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
      manifest.push({ profile: dir, changed: true, oldSpec: oldSpec || null, spec: newSpec });
    } catch (err) {
      manifest.push({
        profile: dir,
        changed: false,
        error: truncate(String((err && err.message) || err), 1000),
      });
    }
  }
  const lockfile = [];
  for (const dir of profiles) lockfile.push(await syncLockfile(dir));
  return { manifest, lockfile };
}


async function persistPluginUpdate({ name, newVersion, targetDir, gh }) {
  const profiles = await findDeclaringProfiles(name, targetDir);
  const manifest = [];
  for (const dir of profiles) {
    try {
      const manifestPath = join(dir, "package.json");
      const pkg = JSON.parse(await readFile(manifestPath, "utf8"));
      const section = declaredSection(pkg, name);
      const oldSpec = pkg[section] && pkg[section][name];
      const newSpec = derivePersistedSpec(oldSpec, newVersion, gh);
      if (!newSpec) {
        manifest.push({ profile: dir, changed: false, spec: null, reason: "not-derivable" });
        continue;
      }
      if (newSpec === oldSpec) {
        manifest.push({ profile: dir, changed: false, spec: newSpec });
        continue;
      }
      pkg[section] = pkg[section] || {};
      pkg[section][name] = newSpec;
      await writeFile(manifestPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
      manifest.push({ profile: dir, changed: true, oldSpec: oldSpec || null, spec: newSpec });
    } catch (err) {
      manifest.push({
        profile: dir,
        changed: false,
        error: truncate(String((err && err.message) || err), 1000),
      });
    }
  }
  const lockfile = [];
  for (const dir of profiles) lockfile.push(await syncLockfile(dir));
  return { manifest, lockfile };
}

function filterNoNodeModules(src) {
  return !String(src).split(/[\\/]/).includes("node_modules");
}



const ROOT_LIFECYCLE_SCRIPTS = ["preinstall", "install", "postinstall", "prepare", "prepublish", "prepublishOnly"];

function findRootLifecycleScript(pkg) {
  const scripts = (pkg && pkg.scripts) || {};
  for (const name of ROOT_LIFECYCLE_SCRIPTS) {
    const value = scripts[name];
    if (typeof value === "string" && value.trim()) return { name, command: value.trim() };
  }
  return null;
}

async function updatePluginFromGitHub(target, tag, version) {
  const tmp = await mkdtemp(join(tmpdir(), "dsh-update-checker-gh-"));
  try {
    const url = `https://codeload.github.com/${target.ghRepo}/tar.gz/${encodeURIComponent(tag)}`;
    
    
    
    let r;
    try {
      r = await ghRequest(url, {
        maxBytes: MAX_TARBALL_BYTES,
        headers: { accept: "application/octet-stream" },
      });
    } catch (err) {
      if (err && err.code === "ETOOBIG") throw err;
      throw Object.assign(
        new Error(`GitHub download failed: ${(err && err.message) || err}`),
        { code: "EDOWNLOAD" }
      );
    }
    if (r.status !== 200) {
      throw Object.assign(new Error(`GitHub download HTTP ${r.status}`), { code: "EDOWNLOAD" });
    }
    let pkgRoot;
    try {
      pkgRoot = extractTarGzToDir(r.buf, tmp);
    } catch (err) {
      throw Object.assign(
        new Error(`GitHub tarball corrupt: ${(err && err.message) || err}`),
        { code: "EDOWNLOAD" }
      );
    }
    const pkg = JSON.parse(await readFile(join(pkgRoot, "package.json"), "utf8"));
    const entry = resolveEntryFile(pkg);
    if (entry && !(await exists(join(pkgRoot, entry)))) {
      throw Object.assign(
        new Error(
          `GitHub repo ${target.ghRepo}@${tag} has no built artifact '${entry}' (source-only repo?) — refusing to replace the installed plugin`
        ),
        { code: "ENOBUILD" }
      );
    }
    if (pkg.version && version && compareVersions(pkg.version, version) !== 0) {
      throw Object.assign(
        new Error(
          `GitHub tag ${tag} (semver ${version}) does not match package.json version ${pkg.version}`
        ),
        { code: "ETAGMISMATCH" }
      );
    }
    const lifecycle = findRootLifecycleScript(pkg);
    const allowScriptsOverride = String(process.env.DSH_UC_GH_ALLOW_ROOT_SCRIPTS || "") === "1";
    if (lifecycle && !allowScriptsOverride) {
      await opsLog({
        op: "plugin-update-gh-root-script",
        name: target.name,
        tag,
        script: lifecycle.name,
        command: truncate(lifecycle.command, 300),
        note: "repo root declares a lifecycle script; npm would run it against the source tree without devDependencies",
      }).catch(() => {});
      throw Object.assign(
        new Error(
          `GitHub repo ${target.ghRepo}@${tag} declares a root "${lifecycle.name}" script ("${truncate(
            lifecycle.command,
            160
          )}") — installing this source tree runs that script, and the tools it needs live in devDependencies, which --omit=dev does not install (typical failure: lefthook/husky not found)`
        ),
        { code: "ENOBUILD", script: lifecycle.name, command: lifecycle.command }
      );
    }
    
    const { stdout, stderr } = await runStagingInstall({
      npmArgs: buildStageInstallArgs(pkgRoot),
      pnpmArgs: buildPnpmStageInstallArgs(pkgRoot),
      cwd: pkgRoot,
      label: `github:${target.name}@${tag}`,
    });
    const allowScripts = await ensureScriptsBuilt(pkgRoot, null);
    const npmOutput = truncate((stdout || "") + (stderr || ""), 2000);
    return await finalizePluginInstall(
      target,
      pkgRoot,
      join(pkgRoot, "node_modules"),
      { source: "github", npmOutput, allowScripts, ghTag: tag },
      filterNoNodeModules
    );
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}


async function updatePluginFromNpm(target, version) {
  const tmp = await mkdtemp(join(tmpdir(), "dsh-update-checker-"));
  try {
    const spec = `${target.name}@${version}`;
    const { stdout, stderr } = await runStagingInstall({
      npmArgs: buildPluginInstallArgs(tmp, spec),
      pnpmArgs: buildPnpmStageAddArgs(tmp, spec),
      cwd: tmp,
      label: `npm:${target.name}@${version}`,
    });
    const parts = target.name.split("/");
    const src = join(tmp, "node_modules", ...parts);
    try {
      await readFile(join(src, "package.json"), "utf8");
    } catch {
      throw new Error(
        "npm install produced no package: " + truncate((stdout || "") + (stderr || ""), 500)
      );
    }
    const allowScripts = await ensureScriptsBuilt(tmp, null);
    const npmOutput = truncate((stdout || "") + (stderr || ""), 2000);
    return await finalizePluginInstall(target, src, join(tmp, "node_modules"), {
      source: "npm",
      npmOutput,
      allowScripts,
    });
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}




function isGhFallbackable(err) {
  return !!err && ["ENOBUILD", "ETAGMISMATCH", "ETOOBIG", "EDOWNLOAD", "ENOENT", "ENOPKG"].includes(err.code);
}

function guardPluginUpdate(name, installed, probe) {
  if (!probe || !probe.latest || !installed) return { refuse: false };
  const cmp = compareVersions(probe.latest, installed);
  if (cmp >= 0) return { refuse: false };
  const source = probe.targetSource || probe.source || "unknown";
  const reason = probe.ghError
    ? `GitHub 探测失败（${probe.ghError}），回退到的 npm 版本更旧`
    : `可用更新源（${source}）给出的版本更旧`;
  return {
    refuse: true,
    code: "ENODOWNGRADE",
    name,
    installed,
    planned: probe.latest,
    targetSource: source,
    npmLatest: probe.npmLatest || null,
    ghLatest: probe.ghLatest || null,
    ghError: probe.ghError || null,
    reason,
    message:
      `已阻止降级：${name} 当前安装 ${installed}，而本次探测只给出 ${probe.latest}（${reason}）。` +
      `为避免回退到旧版，本次更新未执行；GitHub 限流通常几分钟后恢复，请稍后重试，或在 profile 中把该插件改到目标 tag 后手动安装。`,
  };
}

async function updatePlugin(name) {
  const installed = await scanInstalledPlugins();
  const target = installed.find((p) => p.name === name);
  if (!target || !target.dir) {
    throw Object.assign(new Error(`plugin not installed or not updatable: ${name}`), {
      code: "EINVALID",
    });
  }
  const probe = await checkPlugin(target, true);
  if (!probe.latest) {
    throw Object.assign(new Error(`no update source for ${name}: ${probe.error || "unknown"}`), {
      code: "ENOSOURCE",
    });
  }
  const installedVersion = probe.installed || target.installed || null;
  const downgrade = guardPluginUpdate(name, installedVersion, probe);
  if (downgrade.refuse) {
    await opsLog({
      op: "plugin-update-refused",
      name,
      code: downgrade.code,
      installed: downgrade.installed,
      planned: downgrade.planned,
      targetSource: downgrade.targetSource,
      npmLatest: downgrade.npmLatest,
      ghLatest: downgrade.ghLatest,
      ghError: downgrade.ghError,
      reason: downgrade.reason,
    });
    const err = new Error(downgrade.message);
    err.code = downgrade.code;
    err.detail = downgrade;
    throw err;
  }
  
  if (probe.targetSource === "github" && probe.ghTag) {
    try {
      const result = await updatePluginFromGitHub(target, probe.ghTag, probe.latest);
      return {
        ...result,
        planned: probe.latest,
        installedBefore: installedVersion,
        targetSource: "github",
        ghTag: probe.ghTag,
        ghError: probe.ghError || null,
      };
    } catch (err) {
      
      
      
      
      
      
      const smartFallback = probe.tie === true && probe.downloadSource === "smart";
      const fallbackable = smartFallback || isGhFallbackable(err);
      const fallbackKeepsVersion = !installedVersion || !probe.npmLatest || compareVersions(probe.npmLatest, installedVersion) > 0;
      if (fallbackable && probe.onNpm && probe.npmLatest && !fallbackKeepsVersion) {
        await opsLog({
          op: "plugin-update-fallback-blocked",
          name,
          installed: installedVersion,
          npmLatest: probe.npmLatest,
          reason: String((err && err.message) || err),
          note: "npm fallback would downgrade the installed plugin",
        });
        err.message = `${err.message} — npm 回退候选 ${probe.npmLatest} 低于已安装的 ${installedVersion}，已放弃回退以避免降级`;
      }
      if (fallbackable && probe.onNpm && probe.npmLatest && fallbackKeepsVersion) {
        await opsLog({
          op: "plugin-update-fallback",
          name,
          from: probe.installed || null,
          to: probe.npmLatest,
          reason: String((err && err.message) || err),
          code: err && err.code,
          mode: smartFallback ? "smart" : "gh-fallbackable",
        });
        const result = await updatePluginFromNpm(target, probe.npmLatest);
        return {
          ...result,
          planned: probe.npmLatest,
          installedBefore: installedVersion,
          targetSource: "npm",
          ghTag: null,
          ghError: probe.ghError || null,
        };
      }
      throw err;
    }
  }
  const result = await updatePluginFromNpm(target, probe.latest);
  return {
    ...result,
    planned: probe.latest,
    installedBefore: installedVersion,
    targetSource: "npm",
    ghTag: probe.ghTag || null,
    ghError: probe.ghError || null,
  };
}


async function listMainBackups() {
  try {
    const main = (await backupDirs()).main;
    const dirs = await readdir(main, { withFileTypes: true });
    const out = [];
    for (const d of dirs) {
      if (!d.isDirectory()) continue;
      
      if (d.name === "plugins") continue;
      let meta = null;
      try {
        meta = JSON.parse(await readFile(join(main, d.name, "backup-meta.json"), "utf8"));
      } catch {
        
      }
      out.push({
        id: d.name,
        dir: join(main, d.name),
        at: d.name,
        installed: meta && meta.installed ? meta.installed : null,
        type: meta && meta.type ? meta.type : null,
      });
    }
    return out.sort((a, b) => (a.at < b.at ? 1 : -1));
  } catch {
    return [];
  }
}

async function listPluginBackups() {
  await migrateLegacyBackups();
  try {
    const pluginsDir = (await backupDirs()).plugins;
    const dirs = await readdir(pluginsDir, { withFileTypes: true });
    const out = [];
    for (const d of dirs) {
      if (!d.isDirectory()) continue;
      let info = null;
      try {
        info = JSON.parse(await readFile(join(pluginsDir, d.name, "backup-info.json"), "utf8"));
      } catch {
        
      }
      out.push({
        id: d.name,
        name: (info && info.name) || d.name,
        pkgName: (info && info.pkgName) || null,
        original: (info && info.original) || null,
        at: (info && info.at) || 0,
        kind: d.name.startsWith("dep-") ? "dep" : "plugin",
      });
    }
    return out.sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}


async function rollbackMain() {
  const root = await findDeployRoot();
  if (!root) throw Object.assign(new Error("deployment root not found"), { code: "ENOENT" });
  const backups = await listMainBackups();
  if (!backups.length) {
    throw Object.assign(new Error("no main-program backup found"), { code: "ENOBACKUP" });
  }
  const target = backups[0];
  if (!target.installed) {
    throw Object.assign(
      new Error(`backup ${target.id} is missing the recorded installed version`),
      { code: "ENOBACKUP" }
    );
  }
  const spec = `${PACKAGE}@${target.installed}`;
  await dryRunGuard(root, spec, { allowRemove: true }); 
  const safetyBackup = await backupForUpdate(root); 
  const { args, type } = buildNpmInstallArgs(root, spec);
  const { stdout, stderr } = await runNpm(args, { cwd: root, timeout: 600000 });
  const installed = await readInstalledVersion();
  const ok = installed && target.installed && compareVersions(installed, target.installed) === 0;
  const plan = await planSync(root);
  const synced = await runSync(root, plan.todo);
  const failed = synced.filter((s) => !s.ok);
  await writeSuppressUpToDate(false);
  return {
    ok,
    installed,
    expected: target.installed,
    type,
    backup: target.id,
    safetyBackup,
    synced: synced.map((s) => (s.ok ? s.name : `${s.name} (FAILED: ${s.error})`)),
    syncFailed: failed.length,
    output: truncate((stdout || "") + (stderr || ""), 2000),
  };
}


async function rollbackPlugin(id) {
  if (
    !id ||
    typeof id !== "string" ||
    id.includes("..") ||
    id.includes("/") ||
    id.includes("\\")
  ) {
    throw Object.assign(new Error("invalid backup id"), { code: "EINVALID" });
  }
  const dir = join((await backupDirs()).plugins, id);
  if (!(await exists(dir))) {
    throw Object.assign(new Error(`backup not found: ${id}`), { code: "ENOBACKUP" });
  }
  let info = null;
  try {
    info = JSON.parse(await readFile(join(dir, "backup-info.json"), "utf8"));
  } catch {
    
  }
  const name = (info && info.name) || id.replace(/-\d+$/, "");
  const original = (info && info.original) || join(PROFILE_NODE_MODULES, name);
  const resolvedOriginal = resolve(original);
  if (!resolvedOriginal.startsWith(resolve(PROFILE_NODE_MODULES) + sep)) {
    throw Object.assign(new Error("backup target outside profiles/node_modules"), {
      code: "EINVALID",
    });
  }
  const src = join(dir, basename(original));
  if (!(await exists(src))) {
    throw new Error(`backup content missing: ${src}`);
  }
  try {
    const st = await lstat(resolvedOriginal);
    if (st.isSymbolicLink()) await rm(resolvedOriginal, { recursive: false, force: true });
  } catch {
    
  }
  if (await exists(resolvedOriginal)) {
    await rm(resolvedOriginal, { recursive: true, force: true });
  }
  await mkdir(dirname(resolvedOriginal), { recursive: true }).catch(() => {});
  await cp(src, resolvedOriginal, { recursive: true, force: true });
  let ver = null;
  let pkgName = null;
  try {
    const pj = JSON.parse(await readFile(join(resolvedOriginal, "package.json"), "utf8"));
    ver = pj.version;
    pkgName = pj.name;
  } catch {
    
  }
  const manifestName = pkgName || (info && info.pkgName) || name;
  
  const persistedSpec = (info && info.manifestSpec) || null;
  let persisted = null;
  if (persistedSpec) {
    persisted = await persistPluginSpec(manifestName, resolvedOriginal, persistedSpec).catch(
      (err) => ({
        manifest: [],
        lockfile: [],
        error: truncate(String((err && err.message) || err), 1000),
      })
    );
  }
  npmLatestCache.delete(name);
  
  
  let mount = null;
  try {
    mount = await ensurePluginMount();
    lastMountReport = mount;
  } catch (err) {
    mount = { ok: false, errors: [{ step: "mount", error: String((err && err.message) || err) }] };
  }
  return { ok: true, name, installed: ver, backup: id, persisted, mount };
}


function readJsonBody(req) {
  return new Promise((resolveBody) => {
    let chunks = "";
    let tooLarge = false;
    req.on("data", (c) => {
      if (tooLarge) return; 
      if (chunks.length + c.length > MAX_BODY_BYTES) {
        tooLarge = true;
        return;
      }
      chunks += c;
    });
    req.on("end", () => {
      if (tooLarge) return resolveBody({ tooLarge: true });
      if (!chunks.trim()) return resolveBody({});
      try {
        resolveBody(JSON.parse(chunks));
      } catch {
        resolveBody({ parseError: true });
      }
    });
    req.on("error", () => resolveBody({}));
  });
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function truncate(s, max) {
  const str = s == null ? "" : String(s);
  return str.length <= max ? str : str.slice(0, max) + "\n…(truncated)";
}




function mainUpdatePlatformError(platform = process.platform, caps = null) {
  if (platform === "win32") return null;
  const c = caps || detectPosixUpdateCaps(platform);
  if (c.probe) return null;
  return {
    code: "E_PLATFORM_UNSUPPORTED",
    error:
      "One-click core updates on Linux/macOS need `ss` or `lsof` to find the process listening on the service port, and neither is available on this host. Stop DSH, update it manually, then restart DSH.",
  };
}

function isLoopback(req) {
  const a = req && req.socket && req.socket.remoteAddress;
  return a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1";
}


async function writeGate(req, res) {
  if (!isLoopback(req)) {
    return { err: json(res, 403, { ok: false, error: "loopback required" }) };
  }
  const body = await readJsonBody(req);
  if (body && body.tooLarge) {
    return { err: json(res, 413, { ok: false, error: "body too large" }) };
  }
  if (body && body.parseError) {
    return { err: json(res, 400, { ok: false, error: "invalid JSON body" }) };
  }
  if (body && body.confirm !== true) {
    return { err: json(res, 400, { ok: false, error: "confirm required" }) };
  }
  return { body };
}

export default {
  name: "dsh-update-checker",
  apply(ctx) {
    
    
    
    ctx.inject(["webServer"], (webCtx) => {
      const webServer = webCtx.webServer;

      reconcileStaleUpdateState("dsh restarted while an update record was still marked running").catch(() => {});
      reconcileStaleUpdateLock().catch(() => {});
      
      
      
      ensurePluginMount()
        .then((r) => {
          lastMountReport = r;
        })
        .catch((err) => {
          lastMountReport = { errors: [{ step: "mount", error: String((err && err.message) || err) }] };
        });

      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/status.json",
        handler: async (req, res) => {
          let status;
          try {
            let force = false;
            try {
              const u = new URL(req.url || "/", "http://localhost");
              force = u.searchParams.get("fresh") === "1";
            } catch {
              force = false;
            }
            status = await runCheck(force);
          } catch (err) {
            status = {
              checkedAt: Date.now(),
              platform: RUNTIME.platform,
              platformError: String(err && err.message ? err.message : err),
              latest: null,
              installed: null,
              hasUpdate: false,
              suppressUpToDate: false,
              error: String(err && err.message ? err.message : err),
            };
          }
          json(res, 200, { ...status, instanceId: INSTANCE_ID, startedAt: INSTANCE_STARTED_AT, mount: lastMountReport });
        },
      });

      
      
      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/mount.json",
        handler: async (req, res) => {
          if (lastMountReport === null) {
            return json(res, 202, { ok: null, pending: true, note: "mount check still running" });
          }
          return json(res, 200, lastMountReport);
        },
      });

      
      
      
      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/mount",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          try {
            lastMountReport = await ensurePluginMount();
          } catch (err) {
            lastMountReport = {
              ok: false,
              errors: [{ step: "mount", error: String((err && err.message) || err) }],
            };
          }
          return json(res, lastMountReport.ok === false ? 500 : 200, lastMountReport);
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/suppress",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          const ok = await writeSuppressUpToDate(true);
          return json(res, ok ? 200 : 500, ok ? { ok: true } : { ok: false, error: "failed to write state" });
        },
      });

      
      
      
      
      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/update",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          if (IS_DESKTOP) {
            const feed = await readDesktopFeed(true).catch(() => null);
            await opsLog({
              op: "main-update-desktop-delegated",
              version: feed ? feed.version : null,
              channel: feed ? feed.channel : null,
              installed: readDesktopAppVersion(),
            });
            return desktopGuardUpdate(res, feed);
          }
          const platformError = mainUpdatePlatformError();
          if (platformError) return json(res, 501, { ok: false, ...platformError });
          const body = g.body;
          const LOCK_FILE = UPDATE_LOCK_FILE;
          if (updateInFlight && Date.now() - updateStartedAt < 600000)
            return json(res, 409, { ok: false, error: "update already running" });
          const lockState = await reconcileStaleUpdateLock();
          if (lockState.changed === false && lockState.live === true)
            return json(res, 409, { ok: false, error: "update already running (background worker alive)" });
          if (lockState.changed === false && lockState.fresh === true)
            return json(res, 409, { ok: false, error: "update already running (lock file)" });
          const root = await findDeployRoot();
          if (!root) return json(res, 500, { ok: false, error: "deployment root not found" });
          if (isNpxCacheRoot(root)) {
            return json(res, 400, { ok: false, error: "检测到 dsh 通过 npx 缓存运行（_npx），主框架自动更新暂不支持；请改用官方本地部署或 npm i -g @deepseek-ai/dsh", code: "E_NPX_CACHE" });
          }
          if (!(await findDshPackageDir(root, "dsh-web-frontend"))) {
            return json(res, 400, { ok: false, error: "未在部署根发现 dsh-web-frontend（顶层或嵌套均无），该目录可能不是合法的 dsh 部署或已被破坏；请确认 dsh 通过官方本地部署或 npm i -g 安装后重试，而不是装到错误位置再回滚", code: "E_LAYOUT" });
          }
          const dry = body && body.dry === true;
          const allowRemove = body && body.allowRemove === true;
          updateInFlight = true;
          updateStartedAt = Date.now();
          try {
            await mkdir(DSH_HOME, { recursive: true }).catch(() => {});
            await writeFile(
              LOCK_FILE,
              JSON.stringify({ at: Date.now(), pid: process.pid }),
              "utf8"
            );
            await clearProgress();
            await writeProgress({ phase: "check", label: "正在查询最新版本…", percent: 2 });
            const latestInfo = await resolveMainTarget(true); 
            const setts = await readSettings();
            const installedForGate = await readInstalledVersion().catch(() => null);
            const gate = prereleaseGate(installedForGate, latestInfo.version, setts.allowPrerelease);
            if (gate.blocked) {
              const detail = `${latestInfo.version} 属于 ${gate.to} 频道，当前安装的 ${installedForGate} 属于 ${gate.from} 频道；默认禁止跨频道升级到预发布版，如需跟踪请在设置中开启 allowPrerelease`;
              await writeProgress({ phase: "error", running: false, percent: null, label: "更新失败", error: detail, code: "E_PRERELEASE" });
              await opsLog({ op: "main-update-prerelease-blocked", target: latestInfo.version, from: gate.from, to: gate.to });
              updateInFlight = false;
              await rm(LOCK_FILE, { force: true }).catch(() => {});
              return json(res, 400, { ok: false, error: detail, code: "E_PRERELEASE" });
            }
            if (dry) {
              
              const result = await executeMainUpdate({
                deployRoot: root,
                targetVersion: latestInfo.version,
                backupDir: null,
                dryRunOnly: true,
                allowRemove,
              });
              return json(res, 200, {
                ok: true,
                dry: true,
                installed: await readInstalledVersion(),
                latest: latestInfo.version,
                syncPlan: (result.plan && result.plan.todo) || [],
                dryRun: result.dryRun,
                removals: result.removals || null,
                allowRemove,
              });
            }
            
            await writeProgress({ phase: "backup", label: "备份当前版本…", percent: 8 });
            const backupDir = await backupForUpdate(root); 
            await opsLog({ op: "main-update-backup", backupDir, to: latestInfo.version, allowRemove });
            const scriptPath = fileURLToPath(new URL("../scripts/main-update-worker.mjs", import.meta.url));
            const env = {
              ...process.env,
              DSH_UC_UPDATE_ROOT: root,
              DSH_UC_UPDATE_TARGET: latestInfo.version,
              DSH_UC_UPDATE_BACKUP: backupDir,
              DSH_UC_UPDATE_PROGRESS: UPDATE_PROGRESS_FILE,
              DSH_UC_UPDATE_OPS: OPS_LOG,
              DSH_UC_UPDATE_DSH_HOME: DSH_HOME,
              DSH_UC_UPDATE_SELF_DIR: fileURLToPath(new URL("..", import.meta.url)),
              
              DSH_UC_UPDATE_PROFILE_NM: PROFILE_NODE_MODULES,
              
              DSH_UC_UPDATE_PREV_INSTANCE: INSTANCE_ID,
              DSH_UC_UPDATE_ALLOW_REMOVE: allowRemove ? "1" : "0",
            };
            
            
            
            
            const ws = buildWorkerSpawn(process.platform, resolveNodeExe(), scriptPath);
            const workerErrLog = join(DSH_HOME, "dsh-update-checker-worker.err.log");
            try {
              await mkdir(DSH_HOME, { recursive: true });
            } catch {
              
            }
            const workerSpawnedAt = Date.now();
            let usedFallback = false;
            let lastPid = 0;
            const failWorker = async (detail, code, extra = {}) => {
              updateInFlight = false;
              await rm(LOCK_FILE, { force: true }).catch(() => {});
              const tail = await readLogTail(workerErrLog, 1500);
              const text = truncate(tail ? `${detail}\n--- worker stderr ---\n${tail}` : detail, 3000);
              await writeProgress({
                phase: "error",
                running: false,
                percent: null,
                label: "更新失败",
                error: text,
                code,
              }).catch(() => {});
              await opsLog({
                op: "main-update-worker-failed",
                error: truncate(detail, 1500),
                code,
                stderr: tail ? truncate(tail, 1500) : null,
                log: workerErrLog,
                ...extra,
              }).catch(() => {});
            };
            const attachWorker = (spec) => {
              let fd = null;
              try {
                fd = openSync(workerErrLog, "a");
              } catch {
                fd = null;
              }
              const stdio = ["ignore", "ignore", fd === null ? "ignore" : fd];
              let c;
              try {
                c = spawn(spec.file, spec.args, {
                  stdio,
                  windowsHide: true,
                  detached: spec.detached,
                  env,
                });
              } finally {
                if (fd !== null) {
                  try {
                    closeSync(fd);
                  } catch {
                    
                  }
                }
              }
              lastPid = c.pid || 0;
              c.on("error", async (err) => {
                if (!usedFallback && ws.fallback) {
                  usedFallback = true;
                  await opsLog({
                    op: "main-update-worker-spawn-fallback",
                    error: truncate(String((err && err.message) || err), 600),
                  }).catch(() => {});
                  attachWorker(ws.fallback);
                  return;
                }
                await failWorker(String((err && err.message) || err), (err && err.code) || "E_SPAWN", {
                  pid: c.pid || 0,
                });
              });
              c.on("exit", (exitCode, signal) => {
                opsLog({
                  op: "main-update-worker-exit",
                  pid: c.pid || 0,
                  exitCode,
                  signal: signal || null,
                  afterMs: Date.now() - workerSpawnedAt,
                }).catch(() => {});
              });
              try {
                c.unref();
              } catch {
                
              }
              return c;
            };
            const child = attachWorker(ws);
            const startTimer = setTimeout(async () => {
              try {
                const p = await readProgress();
                const workerPid = Number(p && p.workerPid);
                const tookOver = Number.isInteger(workerPid) && workerPid > 0 && workerPid !== process.pid;
                if (tookOver) return;
                const exited = child.exitCode !== null || child.signalCode !== null;
                const detail = exited
                  ? `更新后台进程启动后立即退出（pid ${lastPid || "?"}，exit ${child.exitCode}${
                      child.signalCode ? `，signal ${child.signalCode}` : ""
                    }），未写入任何进度`
                  : `更新后台进程（pid ${lastPid || "?"}）在 ${Math.round(
                      WORKER_START_GRACE_MS / 1000
                    )}s 内没有写入任何进度，已判定启动失败`;
                await failWorker(detail, "E_WORKER_START", {
                  pid: lastPid || 0,
                  exitCode: child.exitCode,
                  signal: child.signalCode || null,
                });
              } catch {
                
              }
            }, WORKER_START_GRACE_MS);
            if (startTimer.unref) startTimer.unref();
            child.unref();

            return json(res, 200, {
              ok: true,
              message: "update started in background (download -> stop service -> install -> verify -> restart)",
              latest: latestInfo.version,
              backupDir,
            });
          } catch (err) {
            updateInFlight = false;
            const detail = String(
              err && err.stderr ? err.stderr : err && err.message ? err.message : err
            );
            await writeProgress({
              phase: "error",
              running: false,
              percent: null,
              label: "更新失败",
              error: truncate(detail, 2000),
              code: err && err.code,
            });
            await opsLog({
              op: "main-update-error",
              error: truncate(detail, 2000),
              code: err && err.code,
              stderr: err && err.stderr ? truncate(err.stderr, 2000) : null,
            });
            return json(res, 500, { ok: false, error: truncate(detail, 2000), code: err && err.code });
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/update-progress.json",
        handler: async (req, res) => {
          let p = await readProgress();
          if (!p) return json(res, 404, { ok: false, error: "no update in progress or recorded" });
          if (isStaleProgress(p)) {
            await reconcileStaleUpdateState("progress record read while its owner process is gone");
            p = (await readProgress()) || p;
          }
          json(res, 200, { ...p, instanceId: INSTANCE_ID });
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/rollback",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          if (IS_DESKTOP) {
            return json(res, 409, desktopOwnedPayload({
              error:
                "桌面端内核不在插件管辖的部署树内，没有可回滚的备份；如需回退请从官方更新源重新安装对应版本的桌面端应用。",
              installed: readDesktopAppVersion(),
            }));
          }
          if (updateInFlight && Date.now() - updateStartedAt < 600000)
            return json(res, 409, { ok: false, error: "update already running" });
          updateInFlight = true;
          updateStartedAt = Date.now();
          try {
            const result = await rollbackMain();
            await opsLog({
              op: "main-rollback",
              ok: !!result.ok,
              to: result.installed || null,
              expected: result.expected || null,
              backup: result.backup || null,
              error: result.ok ? null : truncate(result.output || "", 1000),
            });
            return json(res, result.ok ? 200 : 500, result);
          } catch (err) {
            await opsLog({
              op: "main-rollback-error",
              error: truncate(String(err && err.message ? err.message : err), 1000),
              code: err && err.code,
            });
            return json(res, 500, {
              ok: false,
              error: truncate(String(err && err.message ? err.message : err), 2000),
              code: err && err.code,
            });
          } finally {
            updateInFlight = false;
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/backups.json",
        handler: async (req, res) => {
          const [main, plugins] = await Promise.all([listMainBackups(), listPluginBackups()]);
          json(res, 200, { main, plugins });
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/backup-settings.json",
        handler: async (req, res) => {
          const [main, plugins, dirs] = await Promise.all([listMainBackups(), listPluginBackups(), backupDirs()]);
          json(res, 200, {
            backupRoot: dirs.main,
            pluginBackupRoot: dirs.plugins,
            mainCount: main.length,
            pluginCount: plugins.filter((p) => p.kind === "plugin").length,
            depCount: plugins.filter((p) => p.kind === "dep").length,
          });
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/backup-root",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          const body = g.body;
          try {
            const path = await writeBackupRoot(body && body.path);
            await opsLog({ op: "backup-root-set", path });
            return json(res, 200, { ok: true, backupRoot: path });
          } catch (err) {
            return json(res, 400, {
              ok: false,
              error: String(err && err.message ? err.message : err),
              code: err && err.code,
            });
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/backups-clear",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          try {
            const result = await clearAllBackups();
            await opsLog({ op: "backups-clear", removed: result.removed });
            return json(res, 200, { ok: true, ...result });
          } catch (err) {
            return json(res, 500, {
              ok: false,
              error: String(err && err.message ? err.message : err),
              code: err && err.code,
            });
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/backup-folder-pick",
        handler: async (req, res) => {
          if (!isLoopback(req)) return json(res, 403, { ok: false, error: "loopback required" });
          try {
            const dirs = await backupDirs();
            const picked = await pickFolderWithDialog(dirs.main);
            return json(res, 200, { ok: true, picked: !!picked, path: picked || null });
          } catch (err) {
            return json(res, 500, {
              ok: false,
              error: String(err && err.message ? err.message : err),
              code: err && err.code,
            });
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/backup-folder-open",
        handler: async (req, res) => {
          if (!isLoopback(req)) return json(res, 403, { ok: false, error: "loopback required" });
          try {
            const dirs = await backupDirs();
            await mkdir(dirs.main, { recursive: true }).catch(() => {});
            const child = spawn("C:\\Windows\\explorer.exe", [dirs.main], {
              detached: true,
              stdio: "ignore",
            });
            child.unref();
            return json(res, 200, { ok: true, path: dirs.main });
          } catch (err) {
            return json(res, 500, {
              ok: false,
              error: String(err && err.message ? err.message : err),
              code: err && err.code,
            });
          }
        },
      });

      
      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/restart",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          if (IS_DESKTOP) {
            await opsLog({ op: "restart-desktop-manual", pid: process.pid, guide: desktopRestartGuide() });
            return json(res, 409, {
              ok: false,
              code: "E_DESKTOP_RESTART_MANUAL",
              manual: true,
              guide: desktopRestartGuide(),
              error: desktopRestartGuide(),
            });
          }
          const now = Date.now();
          if (restartScheduled && now - restartStartedAt < 180000) {
            const finishedAt = await restartResultMtime();
            if (finishedAt < restartStartedAt) {
              return json(res, 409, {
                ok: false,
                code: "E_RESTART_PENDING",
                error: "restart already scheduled",
                since: restartStartedAt,
                elapsedMs: now - restartStartedAt,
                note: "上一次重启请求仍在进行中；如确认未生效，可稍后重试或手动重启",
              });
            }
            restartScheduled = false;
          }
          const root = await findDeployRoot();
          if (!root) return json(res, 500, { ok: false, error: "deployment root not found" });
          restartScheduled = true;
          restartStartedAt = now;
          const port = typeof webServer.port === "number" ? webServer.port : 3080;
          try {
            const scriptPath = fileURLToPath(
              new URL(IS_WIN32 ? "../scripts/restart-watchdog.ps1" : "../scripts/restart-watchdog.sh", import.meta.url)
            );
            const launcherInfo = deriveLauncher();
            const env = {
              ...process.env,
              DSH_RESTART_PORT: String(port),
              DSH_RESTART_WORKDIR: launcherInfo ? launcherInfo.cwd : root,
              DSH_RESTART_LOG: RESTART_LOG,
              DSH_RESTART_RESULT: RESTART_RESULT,
              DSH_RESTART_OUT_LOG: RESTART_RELAUNCH_OUT,
              DSH_RESTART_ERR_LOG: RESTART_RELAUNCH_ERR,
              DSH_RESTART_PID: String(process.pid),
            };
            if (launcherInfo) {
              env.DSH_RESTART_NODE_FILE = launcherInfo.file;
              env.DSH_RESTART_NODE_ARGS = JSON.stringify(launcherInfo.args);
            } else {
              env.DSH_RESTART_LAUNCHER = await findLauncher(root);
            }
            let child;
            if (IS_WIN32) {
              const inner = buildHiddenStartProcessWithFile(
                POWERSHELL_EXE,
                ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"],
                scriptPath
              );
              child = spawn(POWERSHELL_EXE, ["-NoProfile", "-NonInteractive", "-Command", inner], {
                stdio: "ignore",
                windowsHide: true,
                env,
              });
            } else {
              child = spawn("sh", [scriptPath], {
                stdio: "ignore",
                detached: true,
                env,
              });
            }
            child.on("error", () => {});
            child.unref();

            await opsLog({
              op: "restart-scheduled",
              port,
              pid: process.pid,
              launcher: launcherInfo ? launcherInfo.args : env.DSH_RESTART_LAUNCHER,
            });
            return json(res, 200, {
              ok: true,
              message: "restart scheduled",
              port,
              pid: process.pid,
              launcher: launcherInfo ? launcherInfo.args : env.DSH_RESTART_LAUNCHER,
            });
          } catch (err) {
            restartScheduled = false;
            return json(res, 500, { ok: false, error: String(err && err.message ? err.message : err) });
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/restart-status.json",
        handler: async (req, res) => {
          try {
            const raw = await readFile(RESTART_RESULT, "utf8");
            return json(res, 200, JSON.parse(stripBom(raw)));
          } catch {
            return json(res, 404, { ok: false, error: "no restart recorded yet" });
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/plugins.json",
        handler: async (req, res) => {
          try {
            let force = false;
            try {
              const u = new URL(req.url || "/", "http://localhost");
              force = u.searchParams.get("fresh") === "1";
            } catch {
              force = false;
            }
            json(res, 200, {
              ...(await runPluginCheck(force)),
              platform: RUNTIME.platform,
              runtime: desktopRuntimeInfo(),
              updating: pluginUpdateBusyInfo(),
            });
          } catch (err) {
            json(res, 500, {
              checkedAt: Date.now(),
              platform: RUNTIME.platform,
              plugins: [],
              error: String(err && err.message ? err.message : err),
            });
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/plugin-update",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          const body = g.body;
          const name = body && typeof body.name === "string" ? body.name.trim() : "";
          if (!name) return json(res, 400, { ok: false, error: "name required" });
          const busy = await pluginUpdateGate(res, name, "update");
          if (busy) return;
          try {
            const result = await updatePlugin(name);
            await opsLog({
              op: "plugin-update-ok",
              name,
              to: result.installed || null,
              planned: result.planned || null,
              from: result.installedBefore || null,
              source: result.source || null,
              targetSource: result.targetSource || null,
              ghTag: result.ghTag || null,
              ghError: result.ghError || null,
              installMode: result.installMode || null,
              leftovers: result.leftovers || 0,
              persistWarning: result.persistWarning || null,
              merged: Array.isArray(result.merged) ? result.merged.length : null,
              persistedManifest:
                result.persisted && Array.isArray(result.persisted.manifest)
                  ? result.persisted.manifest.filter((m) => m.changed).length
                  : null,
              persistedLock:
                result.persisted && Array.isArray(result.persisted.lockfile)
                  ? result.persisted.lockfile.every((l) => l.ok)
                  : null,
            });
            return json(res, 200, result);
          } catch (err) {
            await opsLog({
              op: "plugin-update-error",
              name,
              error: truncate(String(err && err.message ? err.message : err), 2000),
              code: err && err.code,
            });
            return json(res, 500, {
              ok: false,
              name,
              error: truncate(String(err && err.message ? err.message : err), 2000),
              code: err && err.code,
              detail: err && err.detail ? err.detail : null,
            });
          } finally {
            endPluginUpdate();
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/plugin-rollback",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          const body = g.body;
          const id = body && typeof body.id === "string" ? body.id.trim() : "";
          if (!id) return json(res, 400, { ok: false, error: "id required" });
          const busy = await pluginUpdateGate(res, id, "rollback");
          if (busy) return;
          try {
            const result = await rollbackPlugin(id);
            await opsLog({
              op: "plugin-rollback",
              name: result.name || null,
              to: result.installed || null,
              backup: id,
              persisted:
                result.persisted && Array.isArray(result.persisted.manifest)
                  ? result.persisted.manifest.filter((m) => m.changed).length
                  : null,
            });
            return json(res, result.ok ? 200 : 500, result);
          } catch (err) {
            await opsLog({
              op: "plugin-rollback-error",
              id,
              error: truncate(String(err && err.message ? err.message : err), 1000),
              code: err && err.code,
            });
            return json(res, 500, {
              ok: false,
              error: truncate(String(err && err.message ? err.message : err), 2000),
              code: err && err.code,
            });
          } finally {
            endPluginUpdate();
          }
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/plugin-suppress",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          const ok = await writeSuppressPluginBanner(true);
          return json(res, ok ? 200 : 500, ok ? { ok: true } : { ok: false, error: "failed to write state" });
        },
      });

      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/settings.json",
        handler: async (req, res) => {
          json(res, 200, await readSettings());
        },
      });

      
      
      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/settings",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          const body = g.body;
          const patch = {};
          for (const k of ["floatingEnabled", "notifyEnabled", "suppressUpToDate", "suppressPluginBanner", "allowPrerelease"]) {
            if (typeof body[k] === "boolean") patch[k] = body[k];
          }
          if (["github", "npm", "smart"].includes(body.downloadSource)) patch.downloadSource = body.downloadSource;
          await writeState(patch);
          return json(res, 200, { ok: true, settings: await readSettings() });
        },
      });

      webServer.register({
        kind: "exact",
        path: "/dsh-update-checker/plugin-exclude",
        handler: async (req, res) => {
          const g = await writeGate(req, res);
          if (g.err) return;
          const body = g.body;
          const name = body && typeof body.name === "string" ? body.name.trim() : "";
          if (!name) return json(res, 400, { ok: false, error: "name required" });
          const ok = await writeExcludedPlugin(name, !!(body && body.excluded));
          const list = normalizeExcludedPlugins((await readState()).excludedPlugins);
          return json(res, ok ? 200 : 500, { ok, excludedPlugins: list });
        },
      });
    });
  },
};


export {
  parseVersion,
  isPrerelease,
  compareVersions,
  tagToVersion,
  satisfies,
  pickNpmLatest,
  deriveRisk,
  deriveStatus,
  parseGhRepo,
  truncate,
  extractTarGzToDir,
  resolveEntryFile,
  planDepMerges,
  planSyncFromMaps,
  derivePersistedSpec,
  pnpmCandidates,
  pickTargetSource,
  pickMainLatest,
  mainTagToVersion,
  isNpxCacheRoot,
  isGhFallbackable,
  mainUpdatePlatformError,
  detectPosixUpdateCaps,
  IS_WIN32,
  POWERSHELL_EXE,
  TASKKILL_EXE,
  parsePidList,
  buildPortProbe,
  buildPortProbeFallback,
  collectPortPids,
  runProbeCommand,
  probePortOpen,
  servicePidsOnPort,
  portAlive,
  killPid,
  buildWorkerSpawn,
  isLoopback,
  ghRequest,
  fetchGitHubLatest,
  fetchGhReleaseNotes,
  ghTagBelongsTo,
  resolveNodeExe,
  getNpmCli,
  buildNodeExeCandidates,
  npmCliCandidates,
  npmShimCandidates,
  npmCliFromShim,
  launcherCandidates,
  findLauncherFile,
  buildServiceRelaunch,
  countNpmTarballFetches,
  parseNpmPackageCount,
  packageProgressPercent,
  runningProfileDir,
  locateNpmCli,
  realNodeFromExecPath,
  resolveRealNode,
  safeGetNpmCli,
  normalizeExcludedPlugins,
  readExcludedPlugins,
  writeExcludedPlugin,
  pidAlive,
  isStaleProgressRecord,
  isStaleProgress,
  classifyHealthStatus,
  reconcileStaleUpdateState,
  reconcileStaleUpdateLock,
  writeProgressRecord,
  readProgress,
  clearProgress,
  writeProgress,
  swapDirectoryInPlace,
  syncDirectoryInPlace,
  backupAndReplace,
  parseNpmRemoveList,
  parseNpmRemoveCount,
  formatRemovedPackages,
  assessDryRunRemovals,
  guardPluginUpdate,
  stripBom,
};


export {
  readEcoVersions,
  runSync,
  backupForUpdate,
  planSync,
  findDeployRoot,
  probeNpmGlobalRoot,
  readInstalledVersion,
  detectDesktopRuntime,
  parseDesktopUpdateSource,
  parseDesktopFeed,
  desktopFeedName,
  desktopFeedUrl,
  desktopFeedUrlCandidates,
  readDesktopFeed,
  readDesktopAppVersion,
  desktopRuntimeInfo,
  desktopPackageManager,
  buildPnpmStageAddArgs,
  buildPnpmStageInstallArgs,
  listMainBackups,
  listPluginBackups,
  rollbackMain,
  rollbackPlugin,
  mergeDependencies,
  persistPluginUpdate,
  persistPluginSpec,
  deployType,
  readNpmMajor,
  buildNpmInstallArgs,
  buildStageInstallArgs,
  buildPluginInstallArgs,
  dryRunGuard,
  deriveLauncher,
  scanInstalledPlugins,
  readBackupRoot,
  writeBackupRoot,
  backupDirs,
  migrateLegacyBackups,
  clearAllBackups,
  verifyDeployTree,
  findNodeModulesDir,
  escapePnpmStore,
  findProfileNodeModules,
  resolveProfileNodeModules,
  runningProfileNodeModules,
  readProfileLinker,
  pickDshHome,
  pickProfilesRoot,
  releaseChannel,
  prereleaseGate,
  ensurePluginMount,
  linkPackageIntoProfile,
  findRootLifecycleScript,
  isTransientNetworkError,
  installRetryDelays,
  runWithNetworkRetry,
  desktopStagingBucket,
  desktopStagingState,
  desktopStagingIdPath,
  readDesktopStagingUserId,
  pluginUpdateBusyInfo,
  beginPluginUpdate,
  endPluginUpdate,
  restartResultMtime,
  psSingleQuote,
  psQuotedArgument,
  buildHiddenStartProcess,
  buildHiddenStartProcessWithFile,
};
