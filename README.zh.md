# dsh-update-checker

[English](README.md) | 中文

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI 的常驻 Cordis 插件：**自动检查 DeepSeek Harness 主程序与已安装第三方插件的新版本**（原独立的 `dsh-plugin-checker` 已在 v1.1.0 合并进来），向用户提示，并支持一键更新（带成功/失败反馈）。

## 📌 最终版本 —— v1.8.0 是本仓库发布的最后一个版本

**官方已经发布了 DeepSeek Harness 的更新插件，这个项目的历史使命到此完成。** v1.8.0 把这里还能修的 open issue 全部修完；此后这个仓库不再发布新版本。

**仓库继续开放 —— 不归档、不删除、不上锁。** issue、release、完整的提交历史与代码都留在这里，非常欢迎你 **fork、阅读、学习，或者在此基础上继续做**。许可证仍是 MIT，已发布的每个版本也都留在 npm 上。

### 来时路

- **115 天、34 个版本** —— 第一个版本 `v1.3.2` 发布于 2026-08-15，最后一个是 `v1.8.0`；累计 **44 个 issue**，已解决 34 个，剩下这 10 个写在下面，并且**故意保持 open**，留作公开记录。
- **23 个 star、5 个 fork、npm 每月约 5700 次下载**，从第一天起就被 DSH 插件市场收录（[awesome-dsh-plugin.com](https://awesome-dsh-plugin.com/p/Airmetro/dsh-update-checker/)）—— 大多数人正是这样找到它的：`dsh plugin --profile web add dsh-update-checker`。
- **我们一起啃下来的东西** —— 对主程序和每一个第三方插件做双源（npm + GitHub）semver 检查；主程序一键更新，前面挡着 dry-run 预演、整树快照备份、弱网下的 tarball 闭包兜底、安装后完整性校验和离线回滚；重启看门狗不是"端口有人应答"就算成功，而是要求**新实例**应答；插件更新会同时写进 profile 清单**和**锁文件，所以重装不会再悄悄退回旧版；能认得各种布局 —— pnpm `isolated`、每个 profile 独立 `node_modules`、`npm -g`、npx 缓存、共用结点 —— 外加 Electron 桌面端宿主；客户端中英双语。

### 感谢

- **代码被合进本仓库的贡献者**：@zhifengjiang（PR #6 —— 把插件更新持久化进 profile 清单与锁文件，v1.4.6 发布）、@louishzwang（PR #12 —— 客户端按钮改用宿主主题变量）、@jagaliano（PR #23 / #24 —— 注册 UI 翻译前等待 locale 服务；不支持的 POSIX 主程序更新立即失败）、@xJaroslav69（PR #26 —— 各 profile 独立 `node_modules` 布局下的插件更新持久化）、@jimwong8（PR #19 —— Linux/macOS 的 worker、服务探测与重启看门狗，v1.5、v1.6 的形状来自这里）。
- **这一版背后的报告者**：@asllyj（#41、#46）、@IvanGubarev（#42）、@1617604808（#43）、@2424830124（#44）、@1dylle（#45）、@frozen-parrot（#47、#48、#49 —— "路径含空格"三连与 `findDeployRoot()` 返回 null）、@JhanSu（#50）。
- **一路提过 issue 的每一位** —— @Fantasymax、@KannaKuron、@BrainZombie、@Lesliezyh、@AbcdefgXW、@alexchenzl、@lengduan、@yelu242413、@oceanazhen-pixel、@YongHangPu、@whiteS18、@bululuburuarua666、@SunYueM、@Romanso82、@Jeffreyone、@WwW7olFWwW、@maozhuoshushu、@yaozoo、@Double-Mountain、@Helamon，以及在插件页面反馈而没有在 GitHub 留名的所有人。这份代码里大半的布局处理，都是因为你们从我们根本复现不了的机器上把日志发了过来。
- **插件市场** —— [awesome-dsh-plugin.com](https://awesome-dsh-plugin.com/p/Airmetro/dsh-update-checker/) 自 2026-08-15 起收录了这个插件（连截图页都是）。

感谢这几个月的日志、补丁、耐心和犀利的 bug 报告。English version: [README.md](README.md)。

## 功能特性

- **完整更新生命周期** — 检查、备份、更新、回滚、重启，一个插件全部完成。
- **主程序检查** — 对比已安装的 `@deepseek-ai/dsh` 与 npm 最新版（全量 packument、**稳定版优先**、semver 感知）。预发布版本只有在与当前部署**同频道**时才会安装——跨频道提升（如 `rc` → `alpha`）会以 `E_PRERELEASE` 拒绝，除非显式开启 `allowPrerelease`，因此绝不会把主框架升进非预期的预发布通道。
- **第三方插件检查** — 扫描已安装的非官方插件（布局无关，支持 pnpm hoisted 的多位置 `node_modules`），逐一与 npm/GitHub 双源对比（目标版本取较高者）；无发布源的本地工具归入 `ignored`。同名插件多位置时**优先组合所属 profile 的副本**（其余记为 `copies` 供区分），可**逐个"不再提醒"排除**（`excludedPlugins`，设置页可一键恢复）。
- **GitHub 更新通道** — 对 GitHub 域使用专用 HTTPS 客户端（兼容本地自签名证书代理；npm registry 仍走严格校验），带重定向跟随、大小上限与超时；codeload tarball 解压前校验构建产物。
- **界面内横幅** — 跟随 DSH 界面语言（zh/en），显示有更新 / 已是最新 / 失败三种状态，支持"不再提示"；更新横幅展示**变更说明 brief**（vX→vY + 风险等级，有 GitHub release 正文时附更新要点）。
- **安全的一键更新** — 主程序：dry-run 守卫（只移除更新目标自身传递依赖时放行，只有移除部署根自己声明的包才中止；可用 `allowRemove` 显式覆盖）→ 快照备份（版本清单 + `main-snapshot` 里的 `@deepseek-ai` 整树副本，供离线回滚）→ 布局自适应安装（原位或 `-g`）→ 安装后回读校验 `installed==latest`；插件：临时目录安装 + 拷贝、依赖版本核对、npm ≥ 12 自动补 `--allow-scripts` 构建原生依赖、**降级保护**（GitHub 探测被限流时不再退回更旧的 npm 版本）与**免重命名的原地同步**（针对目录被运行中宿主占住的插件）。**更新（与回滚）会持久化回 profile 的 `package.json` + 锁文件**（`pnpm install --lockfile-only` / `npm install --package-lock-only`），之后的 install 不会再把插件悄悄拉回旧版——不再出现「同一插件反复提醒更新」的死循环。
- **真回滚** — 主程序 `POST /rollback`、插件 `POST /plugin-rollback`；`GET /backups.json` 列出两者备份。
- **看门狗重启** — 启动器从当前进程 argv 派生，杀 PID + 端口双保险；恢复确认 = 端口监听 + HTTP 200 探测（`GET /restart-status.json`）+ **从插件自身路由读回的实例 id**，"端口有人应答"不再被当成"新版本已经起来"。
- **写操作安全** — 所有写路由除 `{ "confirm": true }` 外还要求回环来源（127.0.0.1/::1），局域网客户端无法远程触发更新/重启/回滚。
- **零配置可移植** — profile 目录 / 组合文件 / 部署根由插件自身安装位置自动推导；状态、备份与日志遵循 `DSH_HOME`（再退回 `~/.dsh`）。任何机器无需改代码。
- **自挂载（适配 dsh `0.1.6-alpha.2`+）** — 该版本把 profile 默认解析模式由 `"link"` 改为 `"runtime"`，于是放在 `$DSH_HOME/profiles/node_modules` 的第三方插件不再被解析，启动在服务绑定端口之前就以 `ERR_MODULE_NOT_FOUND` 崩掉。插件现在会在启动时自行重建挂载（`ensurePluginMount`）：为每个 profile 的 `node_modules` 建一份指向真实包的 junction，并补上各 profile 判定归属所需的 `dependencies` 声明。幂等、绝不覆盖你刻意设置的规格、绝不删除无法证明是自己副本的目录；`mount.json` / `status.json` 可查看状态。

### Host 与 Client

- **Host**（`lib/index.js`）— HTTP 路由：`status.json`（检查）、`mount.json`（自挂载状态）、`suppress`、`update`（支持 `dry` 预览）、`rollback`、`backups.json`、`restart`、`restart-status.json`、`plugins.json`、`plugin-update`、`plugin-rollback`、`plugin-exclude`。
- **Client**（`lib/client.js`）— 在根级 `shell.overlay` 插槽渲染两个横幅：主程序横幅（更新状态）与插件横幅（可更新插件，支持单个 / 全部更新）。页面加载时各检查一次，之后每 6 小时复查；设置页「检查更新」另提供回滚按钮。

## 安装与装载

该包是一个 [profile bundle](https://github.com/deepseek-ai/deepseek-harness)（其清单声明了 `dsh.bundle.patch`）。

```bash
# 1) 把包放进 $DSH_HOME/profiles/node_modules/，让 profile 能解析到它。
#    ⚠️ 绝不要在 $DSH_HOME/profiles 目录里直接跑 `npm install`——该目录没有
#    package.json，npm 会把整个 node_modules 判为多余并清空（数据丢失）。
#    安全方式 A —— 临时目录安装后只拷贝本包：
npm i dsh-update-checker --prefix <temp-dir> --no-save
cp -r <temp-dir>/node_modules/dsh-update-checker $DSH_HOME/profiles/node_modules/
#    安全方式 B —— 手动拷贝包目录（git clone 或解包 tarball 后整目录拷入）。

# 2) 在 $DSH_HOME/profiles/web/cordis.patch.yml 增加组合行
```

```yaml
# $DSH_HOME/profiles/web/cordis.patch.yml
- insert:
    - id: dsh-update-checker
      name: 'dsh-update-checker'
```

### dsh `0.1.6-alpha.2` 之后：profile 还必须有自己的一份链接

只做第 1 步**已经不够了**。`0.1.6-alpha.2` 把 profile 的默认模块解析模式从 `"link"` 改成
`"runtime"`，于是 `$DSH_HOME/profiles/node_modules` 变成 dsh **受管的共享目录**，被排除在
Node 原生解析之外——它现在只服务部署依赖闭包与被选中的 bundle 闭包（见
`@deepseek-ai/dsh-app-boot` 的 `PluginPackages` / `routeScoped`），而第三方插件两者都不属于。
结果就是 profile 里那句裸包名 `dsh-update-checker` 解析不到，启动在 Web 服务绑定端口之前就崩：

```
ERR_MODULE_NOT_FOUND: Cannot find package 'dsh-update-checker' imported from …\profiles\web\
```

（这条报错里的 importer 路径是 dsh **改写**过的，真实失败基准是 `$DSH_HOME/package.json`，
不要相信报错里的那个目录。）修法是两件事，缺一不可：

```powershell
# 2a) 给 profile 的 node_modules 建一份指向真实包的链接（junction，绝不能用副本）
New-Item -ItemType Junction `
  -Path   "$env:USERPROFILE\.dsh\profiles\web\node_modules\dsh-update-checker" `
  -Target "$env:USERPROFILE\.dsh\profiles\node_modules\dsh-update-checker"

# 2b) 在 profile 清单里声明依赖
#     $DSH_HOME/profiles/web/package.json → "dependencies": { "dsh-update-checker": "^1.6.1" }
```

**必须是 junction 而不是副本**：链接的 realpath 必须仍落在 `…/profiles/node_modules/…`，
否则 `pickDshHome` 认不出 Harness home，插件的自我定位会漂移（连带把 `@deepseek-ai/*`
同步写到错误位置）。而依赖声明是 dsh 的 `readProfilePlugins` 与本插件自己的
`findDeclaringProfiles`/`persistPluginUpdate` 判定"这个插件归哪个 profile"的依据——缺了它，
插件会一直把自己报成"需要更新"。

**全新安装时第 2 步不是可选项。** 解析不到插件的 profile 会在 `composeProfile` 阶段就崩掉——
**在插件被加载之前**——所以插件内部任何代码都救不了那一次启动。安装时（或新增第二个 profile 时）
请手工执行 2a 与 2b，profile 即可起来。

**首次成功启动之后，挂载由插件自己维护。** 自 v1.6.0 起，它会在启动时、每次插件更新后、每次插件
回滚后重跑 `ensurePluginMount`：为每个 profile 创建或修复链接，为每个 harness profile 写入依赖
声明；幂等，绝不覆盖你刻意设置的 `link:`/`file:` 规格，也绝不删除无法证明是自己副本的目录。
因此后续的 dsh 升级、新加 profile（同一台机器）、链接丢失、版本变化都不必再手工编辑。
随时可用 `GET /dsh-update-checker/mount.json`（只读）查看状态，`status.json` 里也带 `mount` 字段；
`POST /dsh-update-checker/mount` 可强制复查（与其它写路由一样需要 `{ "confirm": true }` + 回环来源）。

然后让 patch HMR 生效（或重启 `dsh web`）并刷新页面。

> 图文安装步骤与常见问题：见 [docs/INSTALL.md](docs/INSTALL.md)。

## 配置与可移植性

所有路径**运行时自动检测——没有任何硬编码**：

- **插件 / profile 目录** — 由插件自身安装位置（`import.meta.url`）推导，并有两处回退：pnpm `isolated` 布局下插件真实路径位于 `node_modules/.pnpm/…`，会沿 `.pnpm` 回到 profile 自己的 `node_modules`；插件装在 `profiles` 树之外（npm 全局安装）时，优先用**正在运行的 profile**（`$DSH_PROFILE_DIR`、`profiles/$DSH_PROFILE`）。`DSH_UC_PROFILE_NODE_MODULES` 可完全覆盖该推导结果（v1.7.3，issue #40）。
- **`$DSH_HOME`** — `profiles` 根目录的父目录（状态文件、备份、重启日志都在这里）。
- **组合文件** — 以**正在运行的 profile** 为准：`$DSH_PROFILE_DIR/cordis.patch.yml` → `profiles/$DSH_PROFILE/…` → 补丁里声明本插件的 profile → `$DSH_HOME/profiles/web/cordis.patch.yml`。（v1.6.3；此前无法判定时一律用 `web` 默认值，宿主跑在别的 profile 时会读错 `node_modules`——见 issue #31。）
- **部署根** — 先 junction `realpath` 解析，再 `DSH_DEPLOY_ROOT`，然后 `process.cwd()`，最后 **npm 全局前缀**（`npm root -g` 的父目录，v1.4.9 起支持 npm -g 全局安装形态）。
  - systemd / npm -g 逃生口：自动探测万一没命中你的布局时，把 `DSH_DEPLOY_ROOT` 设为包含 `node_modules/@deepseek-ai/dsh` 的目录（Linux 上通常是 `<npm prefix>/lib`）。
- **node / npm 可执行文件** — `resolveNodeExe()` 定位真实 node：`DSH_UC_NODE_EXE` 覆盖 → `npm_node_execpath` → `process.execPath`（若确实是 node）→ 常见安装目录 → PATH。这就是 DSH Desktop（Electron，`process.execPath` 是 electron.exe）能跑 npm 更新插件的原因；若你的桌面端把 node 打包在别处，设 `DSH_UC_NODE_EXE` 指向它即可。若你的 node 由 **mise / asdf / nvm** 管理、PATH 里只有版本管理器的 **shim**（如 `~/.local/share/mise/shims/node`），shim 目录旁并没有 npm；v1.4.22+ 会通过 `node -p process.execPath` 在 shim 后解析出真实二进制。如果仍失败（或想免去这次探测），把 `DSH_UC_NODE_EXE` 设为真实二进制，如 `mise which node` / `asdf which node`。v1.6.3 起 npm 搜索面更宽：node 旁、`node_modules_<major>`（Fedora/RHEL 的 `nodejs24-npm`）、`/usr/lib`、`/usr/local/lib`、`/opt/homebrew/lib`、`/usr/local/opt/npm/lib`、`$npm_config_prefix`，以及 `PATH` 上的每个 `npm` / `npm.cmd`（含 shim 背后的真实目标）。桌面端 App 若完全没有 npm，插件更新会改用应用自带的 pnpm（v1.7.1+）；把调用包管理器这一步换成内置安装器仍属未做（issue #32）。
- **重启启动器** — 自适应：`DSH_UC_LAUNCHER` / `DSH_RESTART_LAUNCHER`，其次部署根下的常见启动脚本名（`DeepSeek Harness.cmd`、`start-dsh.cmd` …）；选中的启动器**带可见窗口**拉起，重启后的服务因此有控制台（v1.6.3——此前的隐藏拉起留下占着端口的孤儿进程，还吞掉了访问地址）。web 端口读取运行中的 `webServer.port`。
- **调优环境变量** — `DSH_UC_UPDATE_PORT` 指定更新 worker 停止/启动/探测的端口（默认 `3080`）；`DSH_UC_RESTART_WINDOW_MS` 指定首次启动偏慢时继续观察的时长（默认 `150000`，观察期间进度记录持续刷新）。

## 平台与安装布局支持

- **检测（检查类功能）** — 布局无关，可在任何机器工作。
- **一键更新与重启** — 不再仅限 Windows：
  - **服务停止/启动探测**：Windows 用 `Get-NetTCPConnection` + `taskkill`，Linux/macOS 用 `ss -H -tlnp "sport = :<端口>"`（退化时 `lsof -tiTCP:<端口> -sTCP:LISTEN`）+ `SIGKILL`。端口始终显式指定，因此绝不会误匹配无关监听；POSIX 下只有当 `/proc/<pid>/cmdline` 读不到、或其中确实写着 node/dsh 时才杀死该 PID。
  - **POSIX 重启看护**为 `scripts/restart-watchdog.sh`，与 `scripts/restart-watchdog.ps1` 一一对应：环境变量相同（`DSH_RESTART_PORT`、`DSH_RESTART_PID`、`DSH_RESTART_NODE_FILE`、`DSH_RESTART_NODE_ARGS`（JSON 数组）、`DSH_RESTART_LAUNCHER`、`DSH_RESTART_WORKDIR`、`DSH_RESTART_LOG`、`DSH_RESTART_RESULT`），结果 JSON 也相同（`startedAt`、`port`、`pid`、`recovered`、`recoveredAt`、`attempts`、`error`）。重启顺序：node argv → `systemctl --user restart dsh-web.service` → 启动器路径（作为单个参数传入，带空格的路径不会被拆开）；三者皆无时明确报 `no launcher available`，而不是假装恢复成功。调用方式是 `sh <脚本>`，因此不依赖可执行位。
  - 主程序更新自适应：部署根有 `package.json` 时原位 `npm install`，否则 `npm install -g`；两种形态都先过 dry-run 守卫并在安装后回读校验版本。
  - 插件更新 — 临时目录安装 + 拷贝，兼容 npm 11/12+。
- **profile 布局** — npm 风格的 `hoisted` 与 pnpm 默认的 `isolated` 两种布局都支持：符号链接/结点（junction）形式的插件条目在列取时会被跟随（更新替换的是 profile 里的条目，而不是存储区路径），`.pnpm` 本身永远不会被当成插件；`runtime` 块会报告 `profileLinker`（`isolated` / `hoisted` / `null`），isolated 布局下设置面板还会给出可见提示（v1.7.3，issue #40）。
- **无法安全完成时**，`/update` 仍会返回 `501 E_PLATFORM_UNSUPPORTED`：只有 `ss` 或 `lsof` 存在时才能可靠地定位服务进程。装一个（`iproute2`、`lsof`）即可，或者停掉 DSH 手工更新。

## 桌面端（Electron）支持

插件在运行期判断自己是被 `dsh web`（普通 Node）托管，还是被桌面端应用（Electron，`ELECTRON_RUN_AS_NODE=1`）托管，并把结果以 `platform` 与 `runtime` 块写进 `/dsh-update-checker/status.json` 与 `/dsh-update-checker/plugins.json`：

- **判定依据** — Electron 运行时（`process.versions.electron`）、`process.argv` 里的桌面端宿主入口（`…/dsh-desktop-host/lib/index.js`）、`process.resourcesPath`、以及已打包的 `app-update.yml`。`DSH_UC_FORCE_PLATFORM=desktop|web` 可强制覆盖；`DSH_UC_RESOURCES_DIR`、`DSH_UC_RUNTIME_DIR`、`DSH_UC_APP_VERSION`、`DSH_UC_FEED_URL` 供测试与非标准布局使用。
- **版本检查** — 桌面端内核随签名应用打包在 `resources/app.asar` 内，因此"已安装"读的是 `app.asar/package.json`（回退 `app.asar/dsh/package.json`），"最新"来自 Electron 自己用的那份更新源：`app-update.yml`（`provider` / `url` / `channel`，本机为 `nightly`）→ `<url>/<channel><平台后缀>.yml`——Windows 用 `<channel>.yml`、macOS 用 `<channel>-mac.yml`、Linux 用 `<channel>-linux.yml`（v1.7.2，issue #38）；平台名 404 时回退一次裸 `<channel>.yml`，并在 ops 日志记 `main-update-desktop-feed-fallback`。解析出的 `version`、`releaseDate`、安装包 URL 与 sha512 用于比对。桌面端的内核版本不再查 npm registry。
- **一键更新** — 桌面端由应用自身完成更新（下载 → 任务检查 → 安装 → 重启），所以横幅给出的是**打开更新窗口**：调用 `window.dshDesktop.updates.open()`（仅 `dsh-app://app` 文档可见的 preload 桥），并通过 `updates.subscribe()` 同步 Electron 的更新状态（`downloading` / `verifying` / `ready` / `installing`）。`POST /dsh-update-checker/update` 在桌面端返回 `409 E_DESKTOP_OWNED`（带 `action: "open-native-update"`），且**不写**进度文件与更新锁：插件绝不对 `app.asar` 做 npm 覆盖安装。web 侧（npm / tarball、备份、回滚、重启看护）行为完全不变。
- **回滚** — 返回 `409 E_DESKTOP_OWNED`：打包内核没有插件管辖的备份可还原；需要降级请从官方更新源重装对应版本的桌面端应用。
- **重启** — 返回 `409 E_DESKTOP_RESTART_MANUAL` 并附本地化指引。profile 与 Host 进程归 Electron 管理，插件不会去结束它；插件更新后请从托盘菜单「退出 DeepSeek Harness」再重新打开应用。
- **插件更新** — 行为不变，作用于正在运行的 profile（如 `profiles/desktop`）。桌面端上同步锁定文件优先使用应用自带的 pnpm（`resources/runtime/pnpm/bin/pnpm.mjs`，以 `Electron --expose-internals …` + `ELECTRON_RUN_AS_NODE=1` 启动，并把自带 `runtime/bin` 前置到 `PATH`）；若该调用失败则退回探测到的 pnpm。机器上完全没有 npm 时，暂存安装不再直接失败，而是改用自带 pnpm（`pnpm add <spec> --dir <tmp>` / `pnpm install --dir <root> --prod`，构建脚本走 `pnpm rebuild`）。npm 的 Node 解析仍可用 `DSH_UC_NODE_EXE` 覆盖。
- **设置面板** — 桌面端下会列出运行时来源、更新通道与更新源，隐藏仅对 npm 有意义的控件（预发布开关、默认下载源），并说明内核由应用自行更新。

## 说明

- **Host 代码改动需要重启服务才生效**（加载器缓存已导入模块）；client 改动由 HMR 拾取，下次刷新页面即生效。
- update/rollback/restart/suppress/settings 等写路由由 `{ "confirm": true }` **且回环来源**（127.0.0.1/::1）双重守护。
- `npm install` 前会向 `$DSH_HOME/dsh-update-checker-backups/<timestamp>/` 写入备份（部署 `package.json` + `package-lock.json` + 两份 @deepseek-ai 版本清单 + `backup-meta.json` + `main-snapshot` 里 `@deepseek-ai` 框架整树副本），主程序与插件都有对应回滚路由；主程序回滚在 `main-snapshot` 存在时直接从磁盘恢复，而不是从 registry 重新安装旧版本。

## 更新日志

- **v1.8.0** — 最后一个版本：10 个 open issue 一次修完，其中 4 个属于"静默失败"这一类（issue #41–#50）：
  - **Windows 路径带空格不再让更新无声卡死（issue #42、#49）。** 更新 worker 原来经 PowerShell 的 `Start-Process -ArgumentList '<路径>'` 启动，而这个字符串会被**原样拼进**子进程命令行、**不加引号**：在 `C:\Users\John Smith\.dsh\…` 下 node 只收到 `C:\Users\John`，立刻 `MODULE_NOT_FOUND` 退出；偏偏 `stdio: "ignore"` 把唯一的证据丢掉了，界面上就是"备份 8% 永远不动"。现在两个平台都**直接** `spawn(node, [scriptPath])`（`detached`，不再经过任何 shell 字符串拼接，路径不可能被拆错），PowerShell 仅作为带引号的兜底；`/restart` 里同一处缺陷（`-File '<路径>'`）也改为让路径自带引号。坏 worker 也不会再被当成慢 worker：stderr 写入 `$DSH_HOME/dsh-update-checker-worker.err.log`、`main-update-worker-exit` 记录退出码/信号、worker 启动第一件事就写一条 `start` 进度；25 秒内没有任何 worker 接管，宿主就写 `phase: "error"`（`E_WORKER_START`）、附上捕获到的 stderr 并**清掉锁**，而不是把界面冻在那里。
  - **`/restart` 不再谎称"已排定重启"（issue #49）。** `restartScheduled = true` 原来在 `findDeployRoot()` **之前**置位，于是 500 早退把标志留下，接下来 3 分钟对着一次压根不存在过的重启回 `409 restart already scheduled`。现在只在校验通过后才占位，409 带 `code: "E_RESTART_PENDING"` 与 `since`/`elapsedMs`，并且看门狗写出结果（`restart-result.json`）后立刻解除该窗口。
  - **pnpm `isolated` / 各 profile 独立安装能重新找回部署根（issue #48）。** `findDeployRoot()` 原来只探 `PROFILE_NODE_MODULES`，而插件装在 `profiles/desktop/node_modules` 时那个目录里根本没有 `@deepseek-ai/dsh`——于是 `/restart`、`/rollback` 一直 `500 deployment root not found`，`installed` 永远 `null`，npx 布局提示也从不出现。现在会再探**共用锚点** `$DSH_HOME/profiles/node_modules/@deepseek-ai/dsh`（结点指向真实部署），最后还有 `createRequire().resolve("@deepseek-ai/dsh/package.json")` + 三个 `..` 的兜底——完全不需要知道锚点长什么样；`npm -g` 的优先级未变。
  - **`restart-watchdog.ps1` 不再把 node 参数数组压成一个（issue #47）。** PowerShell 5.1 里 `@($nodeArgsJson | ConvertFrom-Json)` 会套成"数组里装数组"，于是 `Start-Process -ArgumentList` 把 `…bin.js web --no-open --port 3080` 当成**一个**模块名传下去：看门狗先把宿主杀掉、再起不来，用同样错误的命令重试三次后服务彻底消失，而 `POST /restart` 早就回了 200。现在 `Get-NodeArgList` 保留数组（最后一层兜底会把被空白拼成一条的字符串重新切开），而且**先校验再杀进程**：拿不到可用的重启命令就拒绝停服务，并记下 `refusing to kill the running service`。
  - **没有 feed 的 provider 不再是错误（issue #44、#45、#50）。** `provider: github` 的 `app-update.yml`（electron-builder 对 GitHub Releases 的默认写法）只有 `owner`/`repo`、**没有 `url`**，于是每次冷启动都弹"检查更新失败：desktop update source has no url"。现在 GitHub provider 会先做一次**尽力而为的推导**：`https://github.com/<owner>/<repo>/releases/latest/download/<latest(-mac|-linux).yml>`（测试/镜像可用 `DSH_UC_DESKTOP_GH_FEED_BASE` 覆盖），这样凡是**确实发布了** electron-updater 清单的第三方构建都能正常读到版本。清单不存在（或仓库私有，正如报告里那种情况）时，判为"桌面端自己管更新"（`E_DESKTOP_MANAGED`，带 `derived: true` 与失败 URL 作为证据，写 ops 日志 `main-update-desktop-managed`）并静默处理，不再当成检查失败；`provider: generic` 缺 url 仍然报 `E_DESKTOP_SOURCE`。灰度发布也照桌面端的口径处理：`parseDesktopFeed()` 读取 `stagingPercentage`/`stagingUserId`，新增的 `desktopStagingState()` 按 electron-updater 的算法用应用自己的 `.updaterId` 复算灰度桶（`%APPDATA%\<name>`、`~/Library/Application Support/<name>`、`~/.config/<name>`，可用 `DSH_UC_UPDATER_ID_PATH` 覆盖）——不在桶内的版本 `hasUpdate: false`，并给出 `pendingRollout`/`stagingPercentage`/`inRollout`/`stagingPercent`，不再出现"插件说有新版本、应用自己说已是最新"的矛盾横幅。`.updaterId` 缺失或两种算法结论不一致时保持保守（照旧提示）。
  - **需要构建的源码包改为回落 npm，而不是直接失败（issue #41）。** 安装 GitHub 源码树会执行仓库根自己的生命周期脚本，而 `--omit=dev` 不会装它们的 devDependencies——`cc-safety-net` 就死在 `lefthook install`，而这个错误又不在回落名单里。现在根目录的 `preinstall`/`install`/`postinstall`/`prepare`/`prepublish(Only)` 会被判定为 `ENOBUILD`（"这份源码需要构建"），交给已有的 npm 回落（带降级保护）接住；`DSH_UC_GH_ALLOW_ROOT_SCRIPTS=1` 可显式关掉，命中时记 `plugin-update-gh-root-script`。
  - **瞬时网络故障自动重试（issue #46）。** 暂存安装对 `ECONNRESET`/`ETIMEDOUT`/`EAI_AGAIN`/`ENOTFOUND`/`ERR_SOCKET_TIMEOUT`/socket hang up/invalid response body 做有界重试（2s / 5s / 15s，±15% 抖动，最多 4 次，`DSH_UC_INSTALL_RETRY_DELAYS` 可覆盖），并记 `plugin-install-retry`；`ENOBUILD`/`ETARGET`/证书类错误一律不重试。npm 另加 `--fetch-retries=3 --fetch-retry-maxtimeout=60000`。
  - **"全部更新"不再一个卡住、后面全连坐（issue #43）。** 插件更新的单飞锁原来是个全局布尔 + 固定 600s 窗口，且只有正常路径才释放，于是**一个卡住的安装**会让排队的每个插件都吃 10 分钟 `409 plugin update already running`。现在是**90 秒心跳租约**（每 15s 续约）：409 带 `code: "EPLUGINBUSY"` 与 `running: {name, kind, since, elapsedMs, leaseMs}`，无心跳的陈旧租约自动失效，`/plugins.json` 增加 `updating` 让重开的面板仍知道谁在跑，每条退出路径都释放租约。前端同时补齐：写请求 240s `AbortController` 超时、把 409/网络/5xx 视为可重试的有界重试（409 等 8s、其它 5s，界面显示"正在重试（第 n 次）"）、断连后先拉一次 `plugins.json` **核对**（目标版本其实已装上就报成功，而不是把 `Failed to fetch` 丢给用户），并把批量更新状态放进模块级 store + `sessionStorage`——关掉设置面板（或刷新页面）再打开会**恢复队列**，而不是假装没在更新。面板打开默认走 5 分钟缓存，只有点"重新检查"才强制回源。
  - **测试**：`node --test "scripts/*.test.mjs"` **372** 项全过，新增 7 组：`unit-restart-args.test.mjs`（真的驱动 PowerShell 5.1：旧 `@(...)` 写法把 4 个参数压成 1 个、新解析器返回 5 个、杀进程前校验的顺序断言、整份脚本语法解析）、`integration-worker-spawn-space.test.mjs`（从 `…/John Smith/…` 启动 worker 并必须真的写出标记文件；带引号的 PowerShell 兜底被真实执行，路径含中文与双空格）、`integration-plugin-lease.test.mjs`（409 + `running` 明细、陈旧租约自愈、所有路径都释放、`/restart` 的 500 不再污染窗口）、`integration-deploy-root-shared.test.mjs`（结点锚点布局找到 npx 缓存部署根、`installed` 不再为 null、模块解析兜底）、`unit-desktop-managed.test.mjs`（`provider: github` → `E_DESKTOP_MANAGED`、generic 仍为 `E_DESKTOP_SOURCE`、灰度的桶内/桶外/未知三种判定）、`unit-gh-root-scripts.test.mjs`（`prepare` 识别、`ENOBUILD` 回落、逃生开关）、`unit-install-retry.test.mjs` 与 `unit-client-resilience.test.mjs`（重试矩阵与退避、不该重试的错误类别、前端超时/重试/状态恢复契约）。

- **v1.7.3** — pnpm `isolated` 布局的 profile 不会再只剩插件自己一条（issue #40）：
  - **扫描根跑到 pnpm 存储区去了。** pnpm 默认 `isolated` 链接方式下，Node 会把本插件解析成真实路径（`…/profiles/web/node_modules/.pnpm/dsh-update-checker@1.7.2_react@18.3.1/node_modules/dsh-update-checker/lib`），于是"向上找第一个 `node_modules`"命中的是**存储区内部**的目录，`PROFILE_NODE_MODULES` / `PROFILES_ROOT` / `$DSH_HOME` 随之全错——`plugins.json` 只剩插件自己一条，而 profile 里其实有 14 个。现在 `resolveProfileNodeModules()` 会沿 `.pnpm`（包括 pnpm 自带的 `.pnpm/node_modules`）退回 profile 自己的 `node_modules`；插件装在 `profiles` 树之外（npm 全局）时，改用**正在运行的 profile**（`$DSH_PROFILE_DIR`、`profiles/$DSH_PROFILE`），而不是 node 安装目录。`DSH_UC_PROFILE_NODE_MODULES` 仍然完全覆盖，并已补进上面的文档。
  - **符号链接条目被静默跳过。** `scanInstalledPlugins()` 用 `Dirent.isDirectory()` 过滤，而符号链接/结点该值是 `false`，所有 pnpm 安装的插件在读取 `package.json` 之前就被丢掉了。现在会跟随链接（`lstat` + `stat`），插件目录仍是 profile 里的条目（更新替换的就是它），并显式跳过 `.pnpm` / `.bin` / 插件自己的临时目录；`link:` 形式的依赖（从源码目录链接进来的插件，例如本地预设 bundle）会被标记为本地链接并记入 `ignored` 并附原因，而不是变成一条红色的“获取失败”。
  - **不再静默。** `runtime` 块新增 `profileLinker`（读 `node_modules/.modules.yaml`）并带 `profile-isolated-linker` 提示，设置面板会显示出来——某次 `pnpm-workspace.yaml` 丢掉 `nodeLinker: hoisted` 之后，profile 不会再有"只装了一个插件"这种假象。
  - **测试**：`node --test "scripts/*.test.mjs"` **323** 项全过，新增 `scripts/unit-isolated-linker.test.mjs`（Windows/POSIX 两种路径的存储区退回、`.pnpm/node_modules`、显式覆盖、npm 全局 → 运行中的 profile、`.modules.yaml` 解析）与 `scripts/integration-isolated-scan.test.mjs`——后者搭出真实的 isolated 布局（`.pnpm` 存储区 + 结点条目，被测插件**从存储区内部**导入），断言扫描根是 profile 的 `node_modules`、每个条目都按 profile 路径列出、存储区与真实目录插件版本正确、只有 `link:` 源码条目被标记为本地链接、`runtime.profileLinker` 为 `isolated`、hoisted 布局行为不变。1.7.2 的代码路径（`Dirent.isDirectory()` 过滤 + 不逃逸 `.pnpm`）正对应报告里的 `plugins: ["dsh-update-checker"]`；`scripts/integration-client-settings-linker.test.mjs` 经模块加载器渲染真实设置面板，断言 isolated 布局下提示出现、hoisted 布局与旧版无 runtime 块时不出现，并校验中英两份字典都带该文案。

- **v1.7.2** — 桌面端更新源文件名改为按平台取名，macOS 上的主程序检查恢复（issue #38）：
  - **`<channel>.yml` 只对 Windows 成立。** `desktopFeedUrl()` 只用通道名拼 electron-builder 的清单文件名，而 electron-builder 在 macOS 上写的是 `<channel>-mac.yml`、Linux 上是 `<channel>-linux.yml`——打包应用的 `app-update.yml` 给的是"按平台分的**目录**"，不是"按平台分的**文件名**"。于是 macOS 上插件请求 `…/feeds/mac-arm64/nightly.yml`（404），而该目录里真正存在的是 `…/feeds/mac-arm64/nightly-mac.yml`（200），导致 macOS 上**每一次**主程序检查都以 `status: "error"` / `desktop update feed HTTP 404` 收尾，设置页卡片显示 `latest: null`。对着线上更新源实测：`…/mac-arm64/nightly.yml` → 404、`…/mac-arm64/nightly-mac.yml` → 200、`…/win-x64/nightly.yml` → 200（Windows 仍是不带后缀的名字）、`…/win-x64/nightly-win.yml` → 404。
  - **文件名改由平台推导** —— `desktopFeedName(channel, platform)`（`darwin` → `-mac`、`linux` → `-linux`、其余平台不带后缀）驱动 `desktopFeedUrl(baseUrl, channel, platform)`；platform 与文件内其它平台辅助函数一样是可注入参数，任何平台的分支都能在任意机器上测。平台名 404 视为"文件名不匹配"，回退一次裸 `<channel>.yml`（其它状态码与网络错误照原样上报）；回退写入 ops 日志 `main-update-desktop-feed-fallback`，`status.json` 与设置页卡片显示的是**真正应答的那个 URL**。
  - **测试**：`node --test "scripts/*.test.mjs"` **306** 项全过，新增 `scripts/unit-desktop-feed-url.test.mjs`（各平台文件名与候选顺序、macOS 只读 `<channel>-mac.yml`、404 回退及其 ops 日志、Windows 单次请求、两个名字都失败时按主名字上报并带 `attempts`/`lastError`、500 不得回退、清单无 version、`DSH_UC_FEED_URL` 覆盖），`scripts/integration-desktop-host.test.mjs` 新增"真实 status.json 的第一次更新源请求必须是平台对应的文件名"断言。线上 macOS 更新源经真实代码路径读取：`version = 0.2.0-rc.2`、`feedUrl = …/feeds/mac-arm64/nightly-mac.yml`、下载地址 `…/bin/mac-arm64/deepseek-harness-0.2.0-rc.2-mac-arm64.zip`；同一份构建对 Windows 更新源仍请求 `…/feeds/win-x64/nightly.yml`。

## 开发

- `lib/index.js` — Host 半身：纯 ESM，仅依赖 Node 内置模块，无构建步骤；纯函数以命名 ESM 导出暴露，供单元测试。
- `lib/client.js` — Client 半身：纯 JS（`window.__ModuleLoader__`），仅依赖 `react`，无构建步骤。
- 测试：`npm test`（Node ≥ 20 内置测试运行器，无第三方依赖）。
- `scripts/restart-service.ps1` — 手动服务重启辅助脚本（需带 `-ExecutionPolicy Bypass` 运行）。

## 许可证

MIT

