# dsh-update-checker

English | [中文](README.zh.md)

A permanent Cordis plugin for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI that **auto-checks for new DeepSeek Harness releases and installed third-party plugin updates** (the former standalone `dsh-plugin-checker` was merged in v1.1.0), asks the user, and one-click updates with success/failure feedback.

## 📌 Final release — v1.8.0 is the last version published here

**The official DeepSeek Harness update plugin has shipped upstream, so this project's job is done.** v1.8.0 closes out every open issue that could still be fixed here; after that, no further versions will be published from this repository.

**The repository stays open — nothing is archived, deleted or locked.** Issues, releases, the full commit history and the code all remain, and you are warmly welcome to **fork it, read it, learn from it, or build on it**. The licence stays MIT, and every published version stays on npm.

### The road here

- **115 days, 34 releases** — first release `v1.3.2` on 2026-08-15, last one `v1.8.0`; **44 issues** filed, 34 resolved, and the 10 that remain are documented below and deliberately left **open** as a public record.
- **23 stars, 5 forks, ≈5.7k npm downloads per month**, and a listing on the DSH plugin market ([awesome-dsh-plugin.com](https://awesome-dsh-plugin.com/p/Airmetro/dsh-update-checker/)) since day one — which is how most of you found it (`dsh plugin --profile web add dsh-update-checker`).
- **What we got through together** — dual-source (npm + GitHub) semver checks for the harness *and* for every third-party plugin; one-click main-program updates behind a dry-run guard, snapshot backup, tarball-closure fallback for weak networks, post-install integrity verification and offline rollback; a restart watchdog that proves a **new instance** answered rather than "something answers the port"; plugin updates that persist into the profile manifest **and** lockfile so a reinstall cannot silently revert them; support for every layout we could find — pnpm `isolated`, per-profile `node_modules`, `npm -g`, the npx cache, shared junctions — plus the Electron desktop host; and a client half that speaks both 中文 and English.

### Thank you

- **Code contributors whose work is in this repository**: @zhifengjiang (PR #6 — persist plugin updates to the profile manifest + lockfile, shipped in v1.4.6), @louishzwang (PR #12 — client buttons now use the host theme tokens), @jagaliano (PR #23 / #24 — wait for the locale service before registering UI translations; fail fast on unsupported POSIX core updates), @xJaroslav69 (PR #26 — persist plugin updates in per-profile `node_modules` layouts), and @jimwong8 (PR #19 — the Linux/macOS worker, service probe and restart-watchdog work that shaped v1.5 and v1.6).
- **The reporters behind this final release**: @asllyj (#41, #46), @IvanGubarev (#42), @1617604808 (#43), @2424830124 (#44), @1dylle (#45), @frozen-parrot (#47, #48, #49 — the space-in-path trio and the `findDeployRoot()` null), @JhanSu (#50).
- **Everyone who filed an issue along the way** — @Fantasymax, @KannaKuron, @BrainZombie, @Lesliezyh, @AbcdefgXW, @alexchenzl, @lengduan, @yelu242413, @oceanazhen-pixel, @YongHangPu, @whiteS18, @bululuburuarua666, @SunYueM, @Romanso82, @Jeffreyone, @WwW7olFWwW, @maozhuoshushu, @yaozoo, @Double-Mountain, @Helamon, and everyone who reported through the plugin page instead of GitHub. Most of the layout handling in this codebase exists because you sent logs from a machine we could never reproduce.
- **The plugin market** — [awesome-dsh-plugin.com](https://awesome-dsh-plugin.com/p/Airmetro/dsh-update-checker/) has carried the plugin since 2026-08-15, screenshots and all.

Thank you for these months of logs, patches, patience and sharp bug reports. 中文说明见 [README.zh.md](README.zh.md).

## Features

- **Full update lifecycle** — check, backup, update, **rollback**, and restart, all in one plugin.
- **Main program check** — compares the installed `@deepseek-ai/dsh` against the npm latest (full packument, **stable-first**, semver-aware). A pre-release target is installed only when it belongs to the channel the deployment already follows — a cross-channel promotion (`rc` → `alpha`) is refused with `E_PRERELEASE` unless you enable the `allowPrerelease` setting, so the checker never promotes the harness into an unintended pre-release channel.
- **Third-party plugin check** — scans installed non-official plugins (layout-agnostic, incl. pnpm-hoisted `node_modules`), cross-compares each against **npm + GitHub** (target = higher version); local tools with no publish source go to `ignored`. When a plugin name has multiple copies, the one in the **composition-owning profile's `node_modules`** wins (the rest are listed as `copies`), and each plugin can be excluded from prompts (`excludedPlugins`, re-enableable in the settings page).
- **Working GitHub channel** — dedicated HTTPS client for GitHub domains (tolerates self-signed local proxies; the npm registry still uses strict TLS), with redirects, size caps and timeouts; codeload tarballs are validated before install.
- **In-GUI banner** — locale-aware (zh/en follows the DSH UI language), states update / up-to-date / failure, with a suppression flag and a **change brief** (vX→vY + risk level + release notes when available).
- **One-click update with safety** — main program: dry-run guard (aborts when the plan would remove a package the deployment itself declares; npm reclaiming the update target's own transitive dependencies is recognised and allowed, and `allowRemove` overrides it explicitly) → snapshot backup (version manifests + a `main-snapshot` copy of the `@deepseek-ai` tree for offline rollback) → layout-adaptive install (in-place or `-g`) → post-install check `installed==latest`; plugins: temp-dir install + copy, dependency version reconciliation, auto `--allow-scripts` for native deps on npm ≥ 12, a **downgrade guard** (a rate-limited GitHub probe can no longer make the installer fall back to an older npm release) and a rename-free **in-place sync** for plugins whose directory the running host keeps pinned. **Updates (and rollbacks) persist to the profile `package.json` + lockfile** (`pnpm install --lockfile-only` / `npm install --package-lock-only`), so a later install never silently reverts the plugin — no more "same plugin keeps asking for the same update" loops.
- **Real rollback** — main program via `POST /rollback`, plugins via `POST /plugin-rollback`; `GET /backups.json` lists both.
- **Restart with watchdog** — launcher derived from the current process argv, kill by PID + port, recovery confirmed by port listening, an HTTP 200 probe (`GET /restart-status.json`) **and a new instance id** read back from this plugin's own routes, so "something answers on the port" is no longer mistaken for "the updated build came up".
- **Write-route security** — all write routes require `{ "confirm": true }` **and** a loopback source (127.0.0.1/::1), so LAN clients can't trigger update/restart/rollback.
- **Zero-config portability** — profile dir / composition file / deploy root are derived from the plugin's own install location, while state, backups and logs honour `DSH_HOME` (then `~/.dsh`); works on any machine without editing code.
- **Self-mounting on `dsh` `0.1.6-alpha.2`+** — that release switched the profile resolution default from `"link"` to `"runtime"`, which stops a third-party plugin in `$DSH_HOME/profiles/node_modules` from resolving and kills the launch with `ERR_MODULE_NOT_FOUND` before the server binds. The plugin now re-establishes its own mount at startup (`ensurePluginMount`): a junction from every profile's `node_modules` to the real package, plus the `dependencies` declaration each profile needs so ownership is recognised. Idempotent, never overwrites a spec you set deliberately, never deletes a directory it cannot prove is its own copy; `mount.json` / `status.json` report the state.

### Host & Client

- **Host** (`lib/index.js`) — HTTP routes: `status.json` (check), `mount.json` (self-mount state), `suppress`, `update` (with `dry` preview), `rollback`, `backups.json`, `restart`, `restart-status.json`, `plugins.json`, `plugin-update`, `plugin-rollback`, `plugin-exclude`.
- **Client** (`lib/client.js`) — renders two banners in the root `shell.overlay` slot: a core banner (main-program update state) and a plugin banner (updatable plugins with single / update-all buttons). Both check on page load, then every 6 hours; the settings page ("检查更新") adds rollback buttons.

## Install & mount

The package is a [profile bundle](https://github.com/deepseek-ai/deepseek-harness) (its manifest declares `dsh.bundle.patch`).

```bash
# 1) put the package into $DSH_HOME/profiles/node_modules/ so the profile can resolve it.
#    ⚠️ Never run `npm install` directly inside $DSH_HOME/profiles — it has no
#    package.json and npm would prune the whole node_modules (data loss).
#    Safe option A — install in a temp dir, then copy only this package:
npm i dsh-update-checker --prefix <temp-dir> --no-save
cp -r <temp-dir>/node_modules/dsh-update-checker $DSH_HOME/profiles/node_modules/
#    Safe option B — copy the package directory manually (git clone or tarball).

# 2) add the row to $DSH_HOME/profiles/web/cordis.patch.yml
```

```yaml
# $DSH_HOME/profiles/web/cordis.patch.yml
- insert:
    - id: dsh-update-checker
      name: 'dsh-update-checker'
```

### dsh `0.1.6-alpha.2` and later: the profile needs its own link

Step 1 alone is **no longer enough**. `0.1.6-alpha.2` changed the profile module-resolution
default from `"link"` to `"runtime"`, which turns `$DSH_HOME/profiles/node_modules` into a
*shared managed* directory that dsh excludes from Node's native resolve. It now only serves the
deployment dependency closure and the selected bundle closure (see `PluginPackages` /
`routeScoped` in `@deepseek-ai/dsh-app-boot`), and a third-party plugin belongs to neither — so
the bare `dsh-update-checker` name stops resolving and the launch dies with
`ERR_MODULE_NOT_FOUND: Cannot find package 'dsh-update-checker' imported from …\profiles\web\`
before the web server binds. (That importer path is *rewritten* by dsh to point at the profile
directory; the real failing base is `$DSH_HOME/package.json`. Do not trust the path in the
message.) Two things fix it, and both are needed:

```powershell
# 2a) link the profile's node_modules at the real package (junction, never a copy)
New-Item -ItemType Junction `
  -Path   "$env:USERPROFILE\.dsh\profiles\web\node_modules\dsh-update-checker" `
  -Target "$env:USERPROFILE\.dsh\profiles\node_modules\dsh-update-checker"

# 2b) declare the dependency in the profile manifest
#     $DSH_HOME/profiles/web/package.json → "dependencies": { "dsh-update-checker": "^1.6.1" }
```

A **junction is required rather than a copy**: the link's real path must stay
`…/profiles/node_modules/…`, or `pickDshHome` can no longer recognise the Harness home and the
plugin's self-location drifts (which would send its `@deepseek-ai/*` sync to the wrong place).
The declaration is what dsh's `readProfilePlugins` and this plugin's own
`findDeclaringProfiles`/`persistPluginUpdate` read to decide which profile owns the plugin —
without it the plugin reports itself as permanently outdated.

**Step 2 is not optional on a fresh install.** A profile that cannot resolve the plugin dies in
`composeProfile` — *before* the plugin is loaded — so no code inside the plugin can repair that
first launch. Do 2a and 2b by hand when you install (or when you add a second profile), and the
profile comes up.

**After that first successful launch the plugin maintains the mount itself.** From v1.6.0 it
re-runs `ensurePluginMount` at startup, after each plugin update and after each plugin rollback:
it creates or repairs the link in every profile and writes the declaration into every harness
profile, is idempotent, never overwrites a `link:`/`file:` spec you set deliberately, and never
deletes a directory it cannot prove is its own copy. So a later `dsh` upgrade, a new profile
(same machine), a dropped link or a changed version are all repaired without hand-editing again.
Read the state any time at `GET /dsh-update-checker/mount.json` (read-only); it is also carried in
`status.json` as `mount`. `POST /dsh-update-checker/mount` forces a re-check (needs
`{ "confirm": true }` + loopback, like every other write route).

Then let patch HMR apply it (or restart `dsh web`) and reload the page.

> Step-by-step guide with troubleshooting (中文): [docs/INSTALL.md](docs/INSTALL.md).

## Configuration & portability

All paths are **auto-detected at runtime — nothing is hardcoded**:

- **Plugin / profile dir** — derived from the plugin's own install location (`import.meta.url`), with two escape hatches: in a pnpm `isolated` profile the real path is inside `node_modules/.pnpm/…`, so the chain is resolved back to the profile's own `node_modules`; and when the plugin is installed outside a `profiles` tree (npm global) the profile that is actually running (`$DSH_PROFILE_DIR`, `profiles/$DSH_PROFILE`) is preferred. `DSH_UC_PROFILE_NODE_MODULES` overrides the result completely (v1.7.3, issue #40).
- **`$DSH_HOME`** — the parent of the `profiles` root (state, backups, restart log live there).
- **Composition file** — the profile that is actually running wins: `$DSH_PROFILE_DIR/cordis.patch.yml` → `profiles/$DSH_PROFILE/…` → the profile whose patch names this plugin → `$DSH_HOME/profiles/web/cordis.patch.yml`. (v1.6.3; before that the `web` default was used whenever nothing proved otherwise, so a host serving another profile read the wrong `node_modules` — issue #31.)
- **Deployment root** — junction `realpath` first, then `DSH_DEPLOY_ROOT`, then `process.cwd()`, then the **npm global prefix** (parent of `npm root -g`'s output; v1.4.9+ covers `npm -g` installs).
  - systemd / `npm -g` escape hatch: if auto-detection ever misses your setup, set `DSH_DEPLOY_ROOT` to the directory that contains `node_modules/@deepseek-ai/dsh` (e.g. `<npm prefix>/lib` on Linux).
- **Node / npm executables** — `resolveNodeExe()` finds the real Node: `DSH_UC_NODE_EXE` override → `npm_node_execpath` → `process.execPath` when it is Node → common install dirs → `PATH`. This is what makes DSH Desktop (Electron, where `process.execPath` is `electron.exe`) able to run npm for plugin updates. If your Desktop build bundles Node elsewhere, set `DSH_UC_NODE_EXE` to it. If your Node is managed by **mise / asdf / nvm** and your `PATH` only exposes the version-manager **shim** (e.g. `~/.local/share/mise/shims/node`), the shim directory has no `npm` beside it; v1.4.22+ resolves the real binary by running `node -p process.execPath` through the shim. If that still fails (or you want to skip the lookup), set `DSH_UC_NODE_EXE` to the real binary, e.g. `mise which node` / `asdf which node`. v1.6.3 searches npm more widely: beside Node, in `node_modules_<major>` (Fedora/RHEL `nodejs24-npm`), `/usr/lib`, `/usr/local/lib`, `/opt/homebrew/lib`, `/usr/local/opt/npm/lib`, `$npm_config_prefix`, and through every `npm` / `npm.cmd` on `PATH` — including the real target behind a shim. A packaged desktop app that ships no npm at all uses its own bundled pnpm for plugin updates instead (v1.7.1+); replacing the package-manager call with a built-in installer is still open (issue #32).
- **Restart launcher** — self-adapting: `DSH_UC_LAUNCHER` / `DSH_RESTART_LAUNCHER`, then common launcher names under the deployment root (`DeepSeek Harness.cmd`, `start-dsh.cmd`, …); the chosen launcher is spawned **with a visible window**, so the restarted server has a console (v1.6.3 — a hidden spawn left an orphan holding the port and swallowed the access URL). The web port is read from the running `webServer.port`.
- **Tuning env vars** — `DSH_UC_UPDATE_PORT` sets the port the update worker stops/starts/probes (default `3080`), and `DSH_UC_RESTART_WINDOW_MS` sets how long the worker keeps observing a slow first start before giving up (default `150000`; the progress record streams the whole time).

## Platform & install-layout support

- **Detection (checks)** — layout-agnostic, works on any machine.
- **One-click update & restart** — no longer Windows-only:
  - **Service stop/start probes** use `Get-NetTCPConnection` + `taskkill` on Windows and `ss -H -tlnp "sport = :<port>"` (fallback `lsof -tiTCP:<port> -sTCP:LISTEN`) + `SIGKILL` on Linux/macOS. The port is always named explicitly, so an unrelated listener can never be matched; on POSIX a PID is only killed when `/proc/<pid>/cmdline` is unreadable or names node/dsh.
  - **The POSIX restart watchdog** is `scripts/restart-watchdog.sh`, the counterpart of `scripts/restart-watchdog.ps1`. It takes the same environment variables — `DSH_RESTART_PORT`, `DSH_RESTART_PID`, `DSH_RESTART_NODE_FILE`, `DSH_RESTART_NODE_ARGS` (JSON array), `DSH_RESTART_LAUNCHER`, `DSH_RESTART_WORKDIR`, `DSH_RESTART_LOG`, `DSH_RESTART_RESULT` — and writes the same result JSON (`startedAt`, `port`, `pid`, `recovered`, `recoveredAt`, `attempts`, `error`). It relaunches via the node argv first, then `systemctl --user restart dsh-web.service`, then the launcher path passed as a single argument (a path containing spaces survives); if none of those exist it reports `no launcher available` instead of pretending to recover. It is invoked as `sh <script>`, so no executable bit is required.
  - Main-program update adapts: in-place `npm install` when the deploy root has a `package.json`, `npm install -g` otherwise; both run the dry-run guard and re-read the installed version afterwards.
  - Plugin updates — temp-dir install + copy, npm 11/12+ compatible.
- **Profile layouts** — both npm-style `hoisted` profiles and pnpm's default `isolated` layout are supported: plugin entries that are symlinks or junctions are followed when listing (and the profile entry, not the store path, is what an update replaces), `.pnpm` itself is never treated as a plugin, and the `runtime` block reports `profileLinker` (`isolated` / `hoisted` / `null`) together with a visible warning in the settings panel when the profile uses the isolated layout (v1.7.3, issue #40).
- **When POSIX cannot be done safely**, `/update` still answers `501 E_PLATFORM_UNSUPPORTED`: the service process can only be identified reliably when `ss` or `lsof` is present. Install one of them (`iproute2`, `lsof`), or stop DSH and update manually.

## Desktop (Electron) support

The plugin decides at runtime whether it is hosted by `dsh web` (plain Node) or by the Desktop application (Electron, `ELECTRON_RUN_AS_NODE=1`), and reports the result as `platform` plus a `runtime` block in `/dsh-update-checker/status.json` and `/dsh-update-checker/plugins.json`:

- **Detection** — Electron runtime (`process.versions.electron`), the Desktop host entry (`…/dsh-desktop-host/lib/index.js` in `process.argv`), `process.resourcesPath` and a packaged `app-update.yml`. `DSH_UC_FORCE_PLATFORM=desktop|web` overrides it; `DSH_UC_RESOURCES_DIR`, `DSH_UC_RUNTIME_DIR`, `DSH_UC_APP_VERSION` and `DSH_UC_FEED_URL` exist for tests and unusual layouts.
- **Version check** — Desktop carries its runtime inside the signed bundle (`resources/app.asar`), so *installed* comes from `app.asar/package.json` (fallback `app.asar/dsh/package.json`) and *latest* comes from the very feed Electron uses: `app-update.yml` (`provider` / `url` / `channel`, `nightly` here) → `<url>/<channel><platform suffix>.yml` — `<channel>.yml` on Windows, `<channel>-mac.yml` on macOS, `<channel>-linux.yml` on Linux (v1.7.2, issue #38), with a one-shot fallback to the bare name when the platform name answers 404 (`main-update-desktop-feed-fallback` in the ops log). `version`, `releaseDate`, installer URL and sha512 are read from that manifest. The npm registry is not consulted for the core on Desktop.
- **One-click update** — Desktop installs its own release (download → task check → install → restart), so the banner offers **Open update window**, which calls `window.dshDesktop.updates.open()` (the preload bridge exposed to `dsh-app://app` documents) and mirrors Electron's own update state (`downloading` / `verifying` / `ready` / `installing`) through `updates.subscribe()`. `POST /dsh-update-checker/update` answers `409 E_DESKTOP_OWNED` with `action: "open-native-update"` and writes **no** progress or lock record: the plugin never npm-installs into `app.asar`. The web path (npm / tarball, backup, rollback, restart watchdog) is unchanged.
- **Rollback** — `409 E_DESKTOP_OWNED`: the bundled runtime has no plugin-owned backup to restore; reinstall the matching Desktop release from the official feed instead.
- **Restart** — `409 E_DESKTOP_RESTART_MANUAL` plus a localized guide. Electron owns the profile and the Host process, so the plugin does not kill it; after a plugin update, quit from the tray menu (“Quit DeepSeek Harness”) and reopen the application.
- **Plugin updates** — behavior is unchanged and they target the running profile (`profiles/desktop`). On Desktop the bundled pnpm is preferred for lockfile sync (`resources/runtime/pnpm/bin/pnpm.mjs`, launched as `Electron --expose-internals …` with `ELECTRON_RUN_AS_NODE=1` and the bundled `runtime/bin` on `PATH`), and when the machine ships no npm at all the staging install falls back to that bundled pnpm (`pnpm add <spec> --dir <tmp>` / `pnpm install --dir <root> --prod`, build scripts via `pnpm rebuild`) instead of failing. `DSH_UC_NODE_EXE` still overrides the Node used for npm.
- **Settings panel** — on Desktop it shows the runtime source, channel and feed, hides the npm-only controls (pre-release switch, download source) and explains that the core updates itself.

## Notes

- **Host code changes require a service restart** (the loader caches imported modules); client changes are picked up by HMR and apply on the next page refresh.
- Update/rollback/restart/suppress/settings routes are guarded by `{ "confirm": true }` **and** a loopback-source check (127.0.0.1/::1).
- Before `npm install`, a backup (deployment `package.json` + `package-lock.json` + both @deepseek-ai version manifests + `backup-meta.json` + a `main-snapshot` copy of the `@deepseek-ai` framework tree) is written to `$DSH_HOME/dsh-update-checker-backups/<timestamp>/`; both main-program and plugin rollback routes are provided, and main-program rollback restores from the `main-snapshot` when present instead of re-installing from the registry.

## Changelog

- **v1.8.0** — the final release: ten open issues closed out, four of them "invisible failure" classes (issues #41–#50):
  - **Windows paths with a space no longer silence the update (issue #42, #49).** The update worker was launched through PowerShell's `Start-Process -ArgumentList '<path>'`, which splices the string into the child command line **without quoting it**: under `C:\Users\John Smith\.dsh\…` node received `C:\Users\John` and died with `MODULE_NOT_FOUND` — while `stdio: "ignore"` discarded the only evidence, so the banner simply sat at 8 % forever. The worker is now spawned **directly** (`spawn(node, [scriptPath])`, `detached`, on both platforms — no shell string can mis-quote a path), the PowerShell form survives only as a quoted fallback, and the same defect in `/restart` (`-File '<path>'`) is fixed by letting the path carry its own quotes. A broken worker can no longer look like a slow one: its stderr goes to `$DSH_HOME/dsh-update-checker-worker.err.log`, `main-update-worker-exit` records exit code/signal, the worker writes a `start` progress record as its first action, and if no worker takes over within 25 s the host publishes `phase: "error"` (`E_WORKER_START`), quotes the captured stderr and **removes the lock** instead of freezing the UI.
  - **`/restart` no longer lies about being scheduled (issue #49).** `restartScheduled = true` was set **before** `findDeployRoot()`, so a 500 early-return left the flag behind and the next 3 minutes answered `409 restart already scheduled` for a restart that never existed. The flag is now claimed only after validation passes, the 409 carries `code: "E_RESTART_PENDING"` plus `since`/`elapsedMs`, and a finished watchdog result (`restart-result.json`) clears the window immediately.
  - **A pnpm `isolated` / per-profile install can find its deployment again (issue #48).** `findDeployRoot()` only probed `PROFILE_NODE_MODULES`, which for a plugin living in `profiles/desktop/node_modules` contains no `@deepseek-ai/dsh` at all — so `/restart` and `/rollback` answered `500 deployment root not found`, `installed` stayed `null` and the npx-layout banner never appeared. It now probes the **shared anchor** `$DSH_HOME/profiles/node_modules/@deepseek-ai/dsh` (a junction to the real deploy) and, as a last resort, `createRequire().resolve("@deepseek-ai/dsh/package.json")` + three `..` — no knowledge of the anchor layout required. `npm -g` precedence is untouched.
  - **`restart-watchdog.ps1` no longer collapses the node argument vector (issue #47).** On PowerShell 5.1 `@($nodeArgsJson | ConvertFrom-Json)` produces an array wrapped inside an array, so `Start-Process -ArgumentList` passed `…bin.js web --no-open --port 3080` as a **single** module specifier: the watchdog killed the host, failed to restart it, retried the same malformed command three times and left the service dead while `POST /restart` had already answered 200. `Get-NodeArgList` now preserves the array (splitting a single whitespace-joined string as a last-resort net), and the command is **validated before the kill**: with no usable relaunch command the watchdog refuses to stop the service and records `refusing to kill the running service`.
  - **Providers that carry no feed are no longer errors (issue #44, #45, #50).** A `provider: github` `app-update.yml` (electron-builder's default for GitHub Releases) has `owner`/`repo` and **no `url`**, so every cold start showed "检查更新失败：desktop update source has no url". Electron-builder's GitHub provider now gets a best-effort feed first: `https://github.com/<owner>/<repo>/releases/latest/download/<latest(-mac|-linux).yml>` (overridable with `DSH_UC_DESKTOP_GH_FEED_BASE` for tests and mirrors), which covers any third-party build that *does* publish an electron-updater manifest. When that manifest is absent — or the repo is private, as in the report — the app is treated as *managing its own updates* (`E_DESKTOP_MANAGED`, with `derived: true` and the failing URL as evidence, ops log `main-update-desktop-managed`) and reported silently instead of as a failure; `provider: generic` without a URL still raises `E_DESKTOP_SOURCE`. Staged rollouts are honoured too: `parseDesktopFeed()` reads `stagingPercentage`/`stagingUserId`, and the new `desktopStagingState()` replays electron-updater's bucketing from the app's `.updaterId` (`%APPDATA%\<name>`, `~/Library/Application Support/<name>`, `~/.config/<name>`, or `DSH_UC_UPDATER_ID_PATH`) — an out-of-bucket version reports `hasUpdate: false` plus `pendingRollout`/`stagingPercentage`/`inRollout`/`stagingPercent` instead of a banner the application itself contradicts. A missing or ambiguous `.updaterId` stays conservative (keep showing the update).
  - **Source tarballs that need a build fall back to npm instead of failing (issue #41).** Installing a GitHub source tree runs the repo root's own lifecycle scripts, and with `--omit=dev` their devDependencies are absent — `cc-safety-net` died on `lefthook install`, and that error was not classified as fallback-able. A root `preinstall`/`install`/`postinstall`/`prepare`/`prepublish(Only)` script now raises `ENOBUILD` ("this source needs a build") so the existing downgrade-guarded npm fallback takes over; `DSH_UC_GH_ALLOW_ROOT_SCRIPTS=1` opts out, and the hit is logged as `plugin-update-gh-root-script`.
  - **Transient network failures retry themselves (issue #46).** Staging installs retry bounded on `ECONNRESET`/`ETIMEDOUT`/`EAI_AGAIN`/`ENOTFOUND`/`ERR_SOCKET_TIMEOUT`/socket-hang-up/invalid-response-body (2 s / 5 s / 15 s ±15 % jitter, max 4 attempts, `DSH_UC_INSTALL_RETRY_DELAYS` overrides) and log `plugin-install-retry`; `ENOBUILD`/`ETARGET`/certificate errors never retry. npm also gets `--fetch-retries=3 --fetch-retry-maxtimeout=60000`.
  - **"Update all" stops failing as a cascade (issue #43).** The plugin-update single-flight was a global boolean with a fixed 600 s window that only the happy path released, so one hung install answered `409 plugin update already running` for ten minutes to every queued plugin. It is now a **90 s heartbeat lease** (renewed every 15 s): the 409 carries `code: "EPLUGINBUSY"` + `running: {name, kind, since, elapsedMs, leaseMs}`, a silent lease self-heals, `/plugins.json` reports `updating` so a reopened panel still knows what is running, and every exit path releases it. The client half now has a 240 s `AbortController` timeout on writes, bounded retry that treats 409/network/5xx as retryable (8 s / 5 s waits, "正在重试（第 n 次）" in the UI), a **reconciliation** pass after a dropped connection (a fresh `plugins.json` that already shows the target version is reported as success, not as `Failed to fetch`), and batch state that lives in a module-level store plus `sessionStorage` — closing the settings panel (or reloading) resumes the queue instead of pretending nothing is running. Opening the panel now uses the 5-minute cache; only "重新检查" forces a fresh round-trip.
  - **Tests**: 372 passing (`node --test "scripts/*.test.mjs"`), including seven new suites — `unit-restart-args.test.mjs` (drives the real PowerShell 5.1 interpreter: the old `@(...)` form collapses 4 arguments into 1, the new parser returns 5, the kill-order assertion and a full script parse), `integration-worker-spawn-space.test.mjs` (a worker is launched from `…/John Smith/…` and must actually write its marker; the quoted PowerShell fallback is executed for real, including a 中文 + double-space path), `integration-plugin-lease.test.mjs` (409 + `running` details, stale-lease self-heal, release on every path, `/restart` 500 no longer poisons the window), `integration-deploy-root-shared.test.mjs` (junction anchor layout → npx cache root, `installed` no longer null, resolution fallback), `unit-desktop-managed.test.mjs` (`provider: github` → `E_DESKTOP_MANAGED`, generic still `E_DESKTOP_SOURCE`, staging parsing/bucketing for in/out/unknown), `unit-gh-root-scripts.test.mjs` (`prepare` detection, `ENOBUILD` fallback, escape hatch), `unit-install-retry.test.mjs` and `unit-client-resilience.test.mjs` (retry matrix, backoff, no-retry classes, client timeout/retry/state-restore contract).

- **v1.7.3** — a pnpm `isolated` profile no longer collapses the plugin list to the checker itself (issue #40):
  - **The scan root was the pnpm store, not the profile.** With pnpm's default `isolated` linker, Node resolves this plugin to its real path (`…/profiles/web/node_modules/.pnpm/dsh-update-checker@1.7.2_react@18.3.1/node_modules/dsh-update-checker/lib`). Walking up to the first `node_modules` ancestor therefore landed **inside** the store, and `PROFILE_NODE_MODULES` / `PROFILES_ROOT` / `$DSH_HOME` all followed it — `plugins.json` listed exactly one plugin, the checker itself, while the profile really had 14. `resolveProfileNodeModules()` now escapes `.pnpm` (including pnpm's own `.pnpm/node_modules`) back to the profile's `node_modules`, and when the plugin is installed outside a `profiles` tree (npm global) it prefers the profile that is actually running (`$DSH_PROFILE_DIR`, `profiles/$DSH_PROFILE`) instead of the Node install directory. `DSH_UC_PROFILE_NODE_MODULES` still overrides everything and is now documented above.
  - **Symlinked plugin entries were skipped.** `scanInstalledPlugins()` filtered entries with `Dirent.isDirectory()`, which is `false` for a symlink or junction, so every pnpm-installed plugin was dropped before its `package.json` was read. Entries are now followed (`lstat` + `stat`), the profile entry stays the plugin directory (that is what an update replaces), and `.pnpm` / `.bin` / the checker's own temp dirs are skipped explicitly. A `link:` dependency — a plugin linked from a source directory, for example a local preset bundle — is flagged as a local link and reported in `ignored` with a reason instead of turning into a red "failed" row.
  - **Visible instead of silent.** The `runtime` block reports `profileLinker` (read from `node_modules/.modules.yaml`) and carries a `profile-isolated-linker` warning; the settings panel renders it, so a profile whose `pnpm-workspace.yaml` lost `nodeLinker: hoisted` can no longer silently look like "one plugin installed".
  - **Tests**: 323 passing (`node --test "scripts/*.test.mjs"`), with `scripts/unit-isolated-linker.test.mjs` (store escaping on Windows and POSIX paths, `.pnpm/node_modules`, the explicit override, npm-global → running profile, `.modules.yaml` parsing) and `scripts/integration-isolated-scan.test.mjs`, which builds a real isolated layout — a `.pnpm` store with junction entries, and the plugin itself imported **from inside the store** — then asserts that the scan root is the profile's `node_modules`, that every entry is listed with its profile path and that the store and real-directory plugins carry their versions, that only the `link:` source entry is flagged as a local link, that `runtime.profileLinker` is `isolated`, and that the hoisted layout is unchanged. On 1.7.2 the same layout cannot produce that list — entries are filtered by `Dirent.isDirectory()` and nothing escapes `.pnpm` — which is the `plugins: ["dsh-update-checker"]` in the report. `scripts/integration-client-settings-linker.test.mjs` renders the real settings section through the module loader and asserts the layout hint appears for `isolated`, stays absent for `hoisted` and for a host that sends no `runtime` block, and that both language dictionaries carry it.

- **v1.7.2** — the Desktop update feed is named per platform, so the main-program check works on macOS again (issue #38):
  - **`<channel>.yml` was only correct on Windows.** `desktopFeedUrl()` built the electron-builder manifest name from the channel alone, but electron-builder writes `<channel>-mac.yml` on macOS and `<channel>-linux.yml` on Linux — the packaged `app-update.yml` points at a per-platform *directory*, not at a per-platform *file name*. On macOS the plugin therefore requested `…/feeds/mac-arm64/nightly.yml` (404) while the file that exists is `…/feeds/mac-arm64/nightly-mac.yml` (200), so **every** main-program check on macOS ended in `status: "error"` / `desktop update feed HTTP 404` and the settings card showed `latest: null`. Measured against the live feed: `…/mac-arm64/nightly.yml` → 404, `…/mac-arm64/nightly-mac.yml` → 200, `…/win-x64/nightly.yml` → 200 (Windows keeps the bare name), `…/win-x64/nightly-win.yml` → 404.
  - **The file name is now derived from the platform.** `desktopFeedName(channel, platform)` (`darwin` → `-mac`, `linux` → `-linux`, anything else bare) feeds `desktopFeedUrl(baseUrl, channel, platform)`, with the platform as an injectable parameter like the other platform helpers in the file, so every branch is testable on any host. A 404 on the platform name is treated as a name mismatch and falls back once to the bare `<channel>.yml` (any other status, and network errors, are reported as they are); the fallback is recorded in the ops log as `main-update-desktop-feed-fallback`, and the URL that actually answered is what `status.json` and the settings card report.
  - **Tests**: 306 passing (`node --test "scripts/*.test.mjs"`), with the new `scripts/unit-desktop-feed-url.test.mjs` (per-platform names and candidate order, a macOS host reading `<channel>-mac.yml` alone, the 404 fallback plus its ops-log entry, the Windows single-request path, both names missing reported against the primary name with `attempts`/`lastError`, a 500 that must not fall back, a versionless manifest, and the `DSH_UC_FEED_URL` override), and `scripts/integration-desktop-host.test.mjs` now asserts that the first feed request behind a real `status.json` is the platform-correct manifest. The live macOS feed was read through the real code path: `version = 0.2.0-rc.2`, `feedUrl = …/feeds/mac-arm64/nightly-mac.yml`, download `…/bin/mac-arm64/deepseek-harness-0.2.0-rc.2-mac-arm64.zip`; the same build against the Windows feed still requests `…/feeds/win-x64/nightly.yml`.

## Development

- `lib/index.js` — Host half: plain ESM, Node built-ins only, no build step; pure helpers exported as named ESM exports for unit testing.
- `lib/client.js` — Client half: plain JS (`window.__ModuleLoader__`), requires only `react`, no build step.
- Tests: `npm test` (Node ≥ 20 built-in test runner, no third-party deps).
- `scripts/restart-service.ps1` — manual restart helper (run with `-ExecutionPolicy Bypass`).

## License

MIT
