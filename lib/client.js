





window.__ModuleLoader__.load({
  id: "dsh-update-checker",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    let react = require("react");

    
    if (
      typeof document !== "undefined" &&
      document.querySelector('style[data-plugin-css="dsh-update-checker"]') === null
    ) {
      const tag = document.createElement("style");
      tag.dataset.plugin = "dsh-update-checker";
      tag.dataset.pluginCss = "dsh-update-checker";
      tag.textContent =
        
        
        "[data-shell-overlay]{z-index:500!important;}" +
        ".dsh-update-banner{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:9999;pointer-events:auto;max-width:min(560px,calc(100vw - 32px));background:var(--dsw-alias-bg-overlay,#1f2937);color:var(--dsw-alias-label-primary,#f3f4f6);border:1px solid var(--dsw-alias-border-l2,#374151);border-radius:10px;padding:12px 16px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:13px;line-height:1.5;}" +
        ".dsh-update-body{min-width:0;}" +
        ".dsh-update-title{font-weight:600;margin-bottom:2px;cursor:move;}" +
        ".dsh-update-detail{color:var(--dsw-alias-label-secondary,#9ca3af);}" +
        ".dsh-update-detail b{color:var(--dsw-alias-brand-primary,#4f8cff);}" +
        ".dsh-update-hint{color:var(--dsw-alias-label-secondary,#9ca3af);font-size:12px;margin-top:4px;}" +
        ".dsh-update-actions{display:flex;gap:8px;margin-top:8px;align-items:center;}" +
        ".dsh-update-btn{background:var(--dsw-alias-bg-layer-2,#374151);color:var(--dsw-alias-label-primary,#f3f4f6);border:1px solid var(--dsw-alias-border-l1,#4b5563);border-radius:6px;padding:3px 10px;font-size:12px;cursor:pointer;}" +
        ".dsh-update-btn:hover{border-color:var(--dsw-alias-brand-primary,#4f8cff);}" +
        ".dsh-update-btn:disabled{opacity:.5;cursor:default;}" +
        ".dsh-update-btn-primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#4f8cff));border-color:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#4f8cff));color:var(--dsw-alias-label-primary-foreground,#fff);font-weight:600;}" +
        ".dsh-update-status{color:var(--dsw-alias-label-secondary,#9ca3af);font-size:12px;}" +
        ".dsh-plugin-banner{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:9998;pointer-events:auto;max-width:min(560px,calc(100vw - 32px));background:var(--dsw-alias-bg-overlay,#1f2937);color:var(--dsw-alias-label-primary,#f3f4f6);border:1px solid var(--dsw-alias-border-l2,#374151);border-radius:10px;padding:12px 16px;box-shadow:0 8px 24px rgba(0,0,0,.35);font-size:13px;line-height:1.5;}" +
        ".dsh-plugin-body{min-width:0;}" +
        ".dsh-plugin-title{font-weight:600;margin-bottom:4px;cursor:move;}" +
        ".dsh-plugin-list{margin:4px 0 8px;max-height:min(45vh,360px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.5) transparent;padding-right:4px;}" +
        ".dsh-plugin-row{display:flex;align-items:center;gap:8px;padding:3px 0;border-bottom:1px solid var(--dsw-alias-border-l1,#374151);}" +
        ".dsh-plugin-row:last-child{border-bottom:none;}" +
        ".dsh-plugin-name{font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}" +
        ".dsh-plugin-vers{color:var(--dsw-alias-label-secondary,#9ca3af);font-size:12px;white-space:nowrap;}" +
        ".dsh-plugin-detail{color:var(--dsw-alias-label-secondary,#9ca3af);font-size:12px;margin-top:2px;}" +
        ".dsh-plugin-actions{display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap;}" +
        ".dsh-plugin-btn{background:var(--dsw-alias-bg-layer-2,#374151);color:var(--dsw-alias-label-primary,#f3f4f6);border:1px solid var(--dsw-alias-border-l1,#4b5563);border-radius:6px;padding:3px 10px;font-size:12px;cursor:pointer;}" +
        ".dsh-plugin-btn:hover{border-color:var(--dsw-alias-brand-primary,#4f8cff);}" +
        ".dsh-plugin-btn:disabled{opacity:.5;cursor:default;}" +
        ".dsh-plugin-btn-primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#4f8cff));border-color:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#4f8cff));color:var(--dsw-alias-label-primary-foreground,#fff);font-weight:600;}" +
        ".dsh-plugin-ok{color:#34d399;}" +
        ".dsh-plugin-fail{color:#f87171;}" +
        ".dsh-plugin-warn{color:#fbbf24;}" +
        ".dsh-plugin-spacer{flex:1;}" +
        ".dsh-plugin-results{margin:4px 0 8px;max-height:min(45vh,360px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.5) transparent;padding-right:4px;}" +
        ".dsh-plugin-list::-webkit-scrollbar,.dsh-plugin-results::-webkit-scrollbar{width:8px;}" +
        ".dsh-plugin-list::-webkit-scrollbar-thumb,.dsh-plugin-results::-webkit-scrollbar-thumb{background:rgba(148,163,184,.4);border-radius:4px;}" +
        ".dsh-plugin-list::-webkit-scrollbar-thumb:hover,.dsh-plugin-results::-webkit-scrollbar-thumb:hover{background:rgba(148,163,184,.7);}" +
        ".dsh-plugin-list::-webkit-scrollbar-track,.dsh-plugin-results::-webkit-scrollbar-track{background:transparent;}" +
        ".dsh-toggle{position:relative;display:inline-block;width:36px;height:20px;border-radius:10px;background:rgba(128,128,128,.45);cursor:pointer;transition:background .2s;flex:none;border:none;outline:none;vertical-align:middle;}" +
        ".dsh-toggle::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:left .2s;}" +
        ".dsh-toggle.on{background:#34d399;}" +
        ".dsh-toggle.on::after{left:18px;}" +
        ".dsh140-progress{height:8px;border-radius:4px;background:rgba(128,128,128,.2);margin-top:6px;overflow:hidden;}" +
        ".dsh140-progress-fill{height:100%;border-radius:4px;background:linear-gradient(90deg,#4f8cff,#34d399);transition:width .3s ease;}" +
        ".dsh140-progress-text{font-size:12px;color:var(--dsh-update-checker-progress-text,#9ca3af);margin-top:3px;}";
      document.head.appendChild(tag);
    }

    
    const STATUS_URL = "/dsh-update-checker/status.json";
    const UPDATE_URL = "/dsh-update-checker/update";
    const RESTART_URL = "/dsh-update-checker/restart";
    const SUPPRESS_URL = "/dsh-update-checker/suppress";
    const PLUGIN_STATUS_URL = "/dsh-update-checker/plugins.json";
    const PLUGIN_UPDATE_URL = "/dsh-update-checker/plugin-update";
    const PLUGIN_SUPPRESS_URL = "/dsh-update-checker/plugin-suppress";
    const PLUGIN_EXCLUDE_URL = "/dsh-update-checker/plugin-exclude";
    const SETTINGS_URL = "/dsh-update-checker/settings";
    const SETTINGS_JSON_URL = "/dsh-update-checker/settings.json";
    const UPDATE_PROGRESS_URL = "/dsh-update-checker/update-progress.json";
    const ROLLBACK_URL = "/dsh-update-checker/rollback";
    const PLUGIN_ROLLBACK_URL = "/dsh-update-checker/plugin-rollback";
    const BACKUPS_URL = "/dsh-update-checker/backups.json";
    const BACKUP_SETTINGS_URL = "/dsh-update-checker/backup-settings.json";
    const BACKUP_ROOT_URL = "/dsh-update-checker/backup-root";
    const BACKUPS_CLEAR_URL = "/dsh-update-checker/backups-clear";
    const BACKUP_FOLDER_PICK_URL = "/dsh-update-checker/backup-folder-pick";
    const BACKUP_FOLDER_OPEN_URL = "/dsh-update-checker/backup-folder-open";
    const CHECK_INTERVAL = 6 * 60 * 60 * 1000; 

    
    const NS = "dsh-update-checker";
    const ZH = {
      "banner.title": "DeepSeek Harness 有新版本可用",
      "banner.latest": "最新版本 {version}",
      "banner.current": "当前版本 {version}",
      "banner.hint":
        "更新方式：在部署目录执行 npm install @deepseek-ai/dsh@latest，然后重启 dsh web 服务",
      "banner.recheck": "重新检查",
      "banner.update": "立即更新",
      "banner.dismiss": "知道了",
      "banner.updating": "正在安装新版本…",
      "banner.safeNote":
        "关闭此页面不会中断更新：后台会继续完成安装并自动重启服务",
      "banner.restarting":
        "更新完成，正在重启服务…页面将短暂断开并自动重新连接，请稍候",
      "banner.updated": "更新完成（v{version}）",
      "banner.reloading": "正在刷新页面以加载新版本…",
      "banner.updateFailed": "更新失败：{error}",
      "banner.confirmUpdate":
        "将安装 @deepseek-ai/dsh 最新版并重启 dsh web 服务（页面会短暂断开），确定继续？",
      "banner.upToDate.title": "DeepSeek Harness 已是最新版本",
      "banner.upToDate.detail": "当前版本 {version}",
      "banner.ok": "确定",
      "banner.never": "不再提示",
      "banner.checkFailed.title": "检查更新失败",
      "banner.checkFailed.detail": "原因：{error}",
      "banner.retry": "重试",
      "banner.reload": "刷新页面",
      "banner.restartTimeout": "服务未在 {seconds} 秒内恢复，请手动刷新页面",
      "banner.desktopTitle": "DeepSeek Harness 桌面端有新版本",
      "banner.desktopHint":
        "桌面端更新由应用自身完成（更新通道 {channel}）：点击「打开更新窗口」，按提示下载并安装，应用会自动重启",
      "banner.openUpdateWindow": "打开更新窗口",
      "banner.desktopPreparing": "正在准备桌面端更新…",
      "banner.desktopDownloading": "正在通过桌面端下载更新",
      "banner.desktopVerifying": "正在校验安装包",
      "banner.desktopReady": "下载完成，等待安装确认",
      "banner.desktopInstalling": "正在安装并重启桌面端",
      "banner.desktopNativeNote":
        "下载与安装由桌面端 Electron 完成，插件不会修改签名应用内的内核",
      "banner.desktopManual":
        "当前页面无法调用桌面端更新窗口，请在应用菜单中使用「检查更新…」",
      "plugin.title": "有 {count} 个插件可更新",
      "plugin.vers": "{installed} → {latest}",
      "plugin.update": "更新",
      "plugin.updateAll": "全部更新",
      "plugin.recheck": "重新检查",
      "plugin.updating": "正在更新 {name}…",
      "plugin.updatingProgress": "正在更新 {name}…（{current}/{total}）",
      "plugin.retrying": "正在重试（第 {attempt}/{max} 次）…",
      "plugin.confirmedAfterDrop": "（连接中断后已核对：{name} 的目标版本已安装）",
      "plugin.busyRetry": "另一个插件正在更新，等待后自动重试…",
      "plugin.updateOk": "{name} 更新成功（{version}）",
      "plugin.updateFail": "{name} 更新失败：{error}",
      "plugin.persistWarn": "⚠ 本次更新未写入清单/锁文件，重装后可能回退旧版并再次提醒",
      "plugin.allDone": "全部插件已更新到最新版",
      "plugin.oneDone": "{name} 已更新到 v{version}",
      "plugin.someFailed": "{ok} 个成功，{fail} 个失败",
      "plugin.confirmAll": "将把 {count} 个插件更新到最新版，确定继续？",
      "plugin.confirmOne": "将把 {name} 更新到最新版，确定继续？",
      "plugin.checkFailed.title": "插件更新检查失败",
      "plugin.checkFailed.detail": "原因：{error}",
      "plugin.retry": "重试",
      "plugin.dismiss": "知道了",
      "plugin.cancelUpdate": "取消更新",
      "plugin.never": "不再提示",
      "plugin.exclude": "不再提醒",
      "plugin.restore": "恢复提醒",
      "plugin.excludedTitle": "已排除的插件（仍会检查其它插件）",
      "plugin.upToDate.title": "所有插件已是最新版本",
      "plugin.upToDate.detail": "已安装 {count} 个第三方插件",
      "plugin.ok": "确定",
      "settings.label": "检查更新",
      "settings.core": "DeepSeek Harness 主程序",
      "settings.plugins": "第三方插件",
      "settings.controls": "显示与控制",
      "settings.restartService": "重启服务",
      "settings.restartServiceConfirm": "将重启 dsh web 服务（页面会短暂断开并自动重连），确定继续？",
      "settings.restartOk": "重启已调度，服务恢复中…（页面将自动重连）",
      "settings.restartFail": "重启调度失败：{error}",
      "settings.floating": "显示悬浮窗",
      "settings.notify": "横幅提示",
      "settings.on": "开",
      "settings.off": "关",
      "settings.allowPre": "跟踪预发布版",
      "settings.allowPreHint": "开启后主框架可升级到 alpha/beta/rc 预发布版（默认关闭，仅跟踪稳定版）",
      "settings.suppressed": "横幅已被“不再提示”关闭",
      "settings.reEnable": "重新启用提示",
      "settings.refresh": "重新检查",
      "settings.updating": "检查中…",
      "settings.hasUpdate": "有更新",
      "settings.upToDate": "已是最新",
      "settings.rollbackState": "本机版本高于发布源（作者可能回退了版本）",
      "settings.errorState": "无法查询到发布源（库可能已被删除）",
      "settings.updatedTo": "已更新到 v{v}",
      "settings.updateFailed": "更新失败",
      "settings.restartHint": "（重启 dsh web 后生效）",
      "settings.autoRestarted": "（更新完成，服务已自动重启）",
      "settings.queued": "（还有 {n} 个排队）",
      "settings.updatingShort": "更新中…",
      "settings.queuedBtn": "已排队",
      "settings.rollback": "回滚",
      "settings.rollbackConfirm": "将把主程序回滚到备份中的 v{v}（先做现场快照），确定继续？",
      "settings.rollbackOk": "已回滚到 v{v}",
      "settings.rollbackFail": "回滚失败：{error}",
      "settings.pluginRollbackConfirm": "将把 {name} 回滚到备份版本，确定继续？",
      "settings.noBackup": "（无备份）",
      "settings.backupSection": "恢复与备份",
      "settings.backupFolder": "备份文件夹",
      "settings.backupFolderHint": "主程序与插件备份统一存放于此；删除备份缓存后将无法回滚",
      "settings.backupSave": "保存",
      "settings.backupBrowse": "浏览…",
      "settings.backupOpen": "打开文件夹",
      "settings.backupSaved": "备份文件夹已更新",
      "settings.backupSaveFail": "保存失败：{error}",
      "settings.backupCounts": "备份：主程序 {main} 个 / 插件 {plugin} 个",
      "settings.clearBackups": "删除备份文件缓存",
      "settings.clearBackupsConfirm": "将删除全部备份缓存（主程序与插件），确定继续？",
      "settings.clearBackupsOk": "已删除 {n} 个备份",
      "settings.clearBackupsFail": "删除失败：{error}",
      "settings.downloadSource": "默认下载源",
      "settings.downloadSourceHint": "在 npm 与 GitHub 版本一致时，首选下载地址",
      "settings.sourceGithub": "GitHub（默认）",
      "settings.sourceNpm": "npm",
      "settings.sourceSmart": "智能选择（先 GitHub，失败再 npm）",
      "settings.desktopRuntime": "更新由桌面端应用负责",
      "settings.desktopRuntimeHint":
        "当前运行在桌面端（Electron）：内核随签名应用打包在 app.asar 内，插件不做 npm 覆盖安装；主程序更新请使用应用自带更新窗口。",
      "settings.desktopOpenUpdate": "打开更新窗口",
      "settings.desktopChannel": "更新通道 {channel}",
      "settings.desktopFeed": "更新源：{feed}",
      "settings.desktopRestart": "重启桌面端应用",
      "settings.desktopRestartGuide":
        "插件更新在重启应用后生效：右键任务栏托盘图标选择「退出 DeepSeek Harness」，再重新打开应用。",
      "settings.desktopRestartConfirm":
        "桌面端由 Electron 管理，插件不会结束正在运行的进程。请用托盘菜单退出应用后再重新打开；确定查看指引？",
      "settings.desktopRestartHint": "（重启桌面端应用后生效）",
      "settings.desktopHintAllowPre":
        "桌面端跟随应用更新通道（nightly）分发，预发布开关对桌面端不适用。",
      "settings.desktopPluginSourceHint":
        "第三方插件更新不受影响；桌面端优先使用应用自带的 pnpm 与更新源。",
      "settings.profileLinkerHint":
        "该 profile 使用 pnpm 的 isolated 布局（node_modules/.pnpm）：插件条目是符号链接，列表已能识别全部插件；之后在 profile 里再跑 pnpm install 时，可能把刚更新过的插件目录重新链接回存储区。",
      "banner.brief": "v{from} → v{to}（{risk}）",
      "banner.briefNotes": "更新要点：{notes}",
      "risk.major": "大版本（可能有破坏性变更）",
      "risk.minor": "新功能",
      "risk.patch": "修复",
      "risk.pre": "预发布",
      "risk.same": "同版本",
      "risk.unknown": "未知",
    };
    const EN = {
      "banner.title": "A new DeepSeek Harness version is available",
      "banner.latest": "Latest {version}",
      "banner.current": "Installed {version}",
      "banner.hint":
        "To update: run `npm install @deepseek-ai/dsh@latest` in the deployment directory, then restart the dsh web service",
      "banner.recheck": "Re-check",
      "banner.update": "Update now",
      "banner.dismiss": "Dismiss",
      "banner.updating": "Installing the new version…",
      "banner.safeNote":
        "Closing this page will not interrupt the update: it keeps running in the background and restarts DSH when done",
      "banner.restarting":
        "Update complete — restarting the service… the page will disconnect briefly and reconnect, please wait",
      "banner.updated": "Update complete (v{version})",
      "banner.reloading": "Refreshing the page to load the new version…",
      "banner.updateFailed": "Update failed: {error}",
      "banner.confirmUpdate":
        "Install the latest @deepseek-ai/dsh and restart the dsh web service? The page will disconnect briefly.",
      "banner.upToDate.title": "DeepSeek Harness is up to date",
      "banner.upToDate.detail": "Current version {version}",
      "banner.ok": "OK",
      "banner.never": "Don't remind again",
      "banner.checkFailed.title": "Update check failed",
      "banner.checkFailed.detail": "Reason: {error}",
      "banner.retry": "Retry",
      "banner.reload": "Reload page",
      "banner.restartTimeout": "The service did not recover within {seconds}s, please reload manually",
      "banner.desktopTitle": "A new DeepSeek Harness Desktop version is available",
      "banner.desktopHint":
        "Desktop updates are installed by the application itself (channel {channel}): use “Open update window”, then follow the prompts; the app restarts for you",
      "banner.openUpdateWindow": "Open update window",
      "banner.desktopPreparing": "Preparing the desktop update…",
      "banner.desktopDownloading": "Downloading the update in the desktop app",
      "banner.desktopVerifying": "Verifying the installer",
      "banner.desktopReady": "Downloaded, waiting for install confirmation",
      "banner.desktopInstalling": "Installing and restarting the desktop app",
      "banner.desktopNativeNote": "Electron performs the download and install; the plugin never rewrites the signed runtime",
      "banner.desktopManual": "This page cannot reach the desktop update window; use “Check for Updates…” in the application menu",
      "plugin.title": "{count} plugins can be updated",
      "plugin.vers": "{installed} → {latest}",
      "plugin.update": "Update",
      "plugin.updateAll": "Update all",
      "plugin.recheck": "Re-check",
      "plugin.updating": "Updating {name}…",
      "plugin.updatingProgress": "Updating {name}… ({current}/{total})",
      "plugin.retrying": "Retrying ({attempt}/{max})…",
      "plugin.confirmedAfterDrop": "({name} already shows the target version after the dropped connection)",
      "plugin.busyRetry": "Another plugin is still updating — retrying automatically…",
      "plugin.updateOk": "{name} updated ({version})",
      "plugin.updateFail": "{name} update failed: {error}",
      "plugin.persistWarn": "⚠ Update was not persisted to the manifest/lockfile and may revert (and re-alert) after a reinstall",
      "plugin.allDone": "All plugins are up to date now",
      "plugin.oneDone": "{name} updated to v{version}",
      "plugin.someFailed": "{ok} succeeded, {fail} failed",
      "plugin.confirmAll": "Update {count} plugins to latest?",
      "plugin.confirmOne": "Update {name} to latest?",
      "plugin.checkFailed.title": "Plugin check failed",
      "plugin.checkFailed.detail": "Reason: {error}",
      "plugin.retry": "Retry",
      "plugin.dismiss": "Dismiss",
      "plugin.cancelUpdate": "Cancel update",
      "plugin.never": "Don't remind again",
      "plugin.exclude": "Don't remind",
      "plugin.restore": "Re-enable",
      "plugin.excludedTitle": "Excluded plugins (others are still checked)",
      "plugin.upToDate.title": "All plugins are up to date",
      "plugin.upToDate.detail": "{count} third-party plugins installed",
      "plugin.ok": "OK",
      "settings.label": "Update Check",
      "settings.core": "DeepSeek Harness",
      "settings.plugins": "Third-party plugins",
      "settings.controls": "Display & control",
      "settings.restartService": "Restart service",
      "settings.restartServiceConfirm": "Restart the dsh web service? The page will disconnect briefly and reconnect automatically.",
      "settings.restartOk": "Restart scheduled, service is recovering… (the page will reconnect)",
      "settings.restartFail": "Restart scheduling failed: {error}",
      "settings.floating": "Show floating banners",
      "settings.notify": "Banner notifications",
      "settings.on": "On",
      "settings.off": "Off",
      "settings.allowPre": "Track pre-release builds",
      "settings.allowPreHint": "Allow the main framework to upgrade to alpha/beta/rc pre-releases (off by default; stable only)",
      "settings.suppressed": "Banners suppressed via \"Don't remind\"",
      "settings.reEnable": "Re-enable notifications",
      "settings.refresh": "Re-check",
      "settings.updating": "Checking…",
      "settings.hasUpdate": "Update available",
      "settings.upToDate": "Up to date",
      "settings.rollbackState": "Local version is higher than the publish source (the author may have rolled back)",
      "settings.errorState": "No publish source found (the repo may have been deleted)",
      "settings.updatedTo": "Updated to v{v}",
      "settings.updateFailed": "Update failed",
      "settings.restartHint": " (restart dsh web to take effect)",
      "settings.autoRestarted": " (update complete, service auto-restarted)",
      "settings.queued": "({n} queued)",
      "settings.updatingShort": "Updating…",
      "settings.queuedBtn": "Queued",
      "settings.rollback": "Rollback",
      "settings.rollbackConfirm": "Roll the main program back to v{v} from the backup (a safety snapshot is taken first)?",
      "settings.rollbackOk": "Rolled back to v{v}",
      "settings.rollbackFail": "Rollback failed: {error}",
      "settings.pluginRollbackConfirm": "Roll {name} back to the backed-up version?",
      "settings.noBackup": "(no backup)",
      "settings.backupSection": "Backup & Restore",
      "settings.backupFolder": "Backup folder",
      "settings.backupFolderHint": "Main-program and plugin backups live here; clearing the backup cache makes rollback impossible",
      "settings.backupSave": "Save",
      "settings.backupBrowse": "Browse…",
      "settings.backupOpen": "Open folder",
      "settings.backupSaved": "Backup folder updated",
      "settings.backupSaveFail": "Save failed: {error}",
      "settings.backupCounts": "Backups: main {main} / plugins {plugin}",
      "settings.clearBackups": "Clear backup cache",
      "settings.clearBackupsConfirm": "This deletes ALL backups (main program and plugins). Continue?",
      "settings.clearBackupsOk": "Removed {n} backups",
      "settings.clearBackupsFail": "Clear failed: {error}",
      "settings.downloadSource": "Preferred download source",
      "settings.downloadSourceHint": "When npm and GitHub have the same version, prefer this source",
      "settings.sourceGithub": "GitHub (default)",
      "settings.sourceNpm": "npm",
      "settings.sourceSmart": "Smart (try GitHub first, then npm)",
      "settings.desktopRuntime": "Updates are owned by the desktop application",
      "settings.desktopRuntimeHint":
        "Running in Desktop (Electron): the runtime ships inside the signed app bundle (app.asar), so the plugin never overwrites it with npm. Use the application's own update window for main-program updates.",
      "settings.desktopOpenUpdate": "Open update window",
      "settings.desktopChannel": "Channel {channel}",
      "settings.desktopFeed": "Feed: {feed}",
      "settings.desktopRestart": "Restart the desktop application",
      "settings.desktopRestartGuide":
        "Plugin updates take effect after restarting the app: right-click the tray icon and choose “Quit DeepSeek Harness”, then reopen it.",
      "settings.desktopRestartConfirm":
        "Electron owns the desktop runtime, so the plugin will not kill a running process. Quit from the tray menu and reopen; show the guide?",
      "settings.desktopRestartHint": " (takes effect after restarting the desktop app)",
      "settings.desktopHintAllowPre":
        "Desktop follows the application update channel (nightly); the pre-release switch does not apply to Desktop.",
      "settings.desktopPluginSourceHint":
        "Third-party plugin updates are unchanged; Desktop prefers the application's bundled pnpm and update source.",
      "settings.profileLinkerHint":
        "This profile uses pnpm's isolated layout (node_modules/.pnpm): plugin entries are symlinks and the list resolves every plugin. A later pnpm install in the profile may relink a plugin directory back to the store after an update.",
      "banner.brief": "v{from} → v{to} ({risk})",
      "banner.briefNotes": "Notes: {notes}",
      "risk.major": "major (may break)",
      "risk.minor": "minor",
      "risk.patch": "patch",
      "risk.pre": "pre-release",
      "risk.same": "same",
      "risk.unknown": "unknown",
    };

    
    function fallbackT(key, params) {
      let text = ZH[key] !== undefined ? ZH[key] : key;
      if (params) {
        text = text.replace(/\{(\w+)\}/g, (m, name) =>
          name in params ? String(params[name]) : m
        );
      }
      return text;
    }

    function fetchStatus(url, force) {
      const u = force ? `${url}?fresh=1` : url;
      return fetch(u, { cache: "no-store" }).then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      });
    }

    const POST_TIMEOUT_MS = 240000;

    function postJsonOnce(url, body, timeoutMs) {
      const init = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      };
      let timer = null;
      if (typeof AbortController !== "undefined") {
        const controller = new AbortController();
        init.signal = controller.signal;
        timer = setTimeout(() => {
          try {
            controller.abort();
          } catch {
            
          }
        }, timeoutMs || POST_TIMEOUT_MS);
      }
      return fetch(url, init)
        .then((res) =>
          res
            .json()
            .catch(() => null)
            .then((data) => ({ status: res.status, httpOk: res.ok, data }))
        )
        .catch((err) => ({
          status: 0,
          httpOk: false,
          data: null,
          aborted: Boolean(err && (err.name === "AbortError" || err.code === 20)),
          networkError: String((err && err.message) || err),
        }))
        .finally(() => {
          if (timer) clearTimeout(timer);
        });
    }

    function isRetryablePost(result, retryCodes) {
      if (!result) return false;
      if (result.status === 0) return true;
      const data = result.data || {};
      if (retryCodes && data.code && retryCodes.indexOf(data.code) !== -1) return true;
      if (result.status === 409) return true;
      if (result.status === 502 || result.status === 503 || result.status === 504) return true;
      return false;
    }

    async function postJson(url, extra, opts) {
      const options = opts || {};
      const body = Object.assign({ confirm: true }, extra || {});
      const maxAttempts = Math.max(1, Number(options.maxAttempts) || 1);
      const busyDelay = Number(options.busyDelay) || 8000;
      const otherDelay = Number(options.otherDelay) || 5000;
      const onRetry = typeof options.onRetry === "function" ? options.onRetry : null;
      let last = null;
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        last = await postJsonOnce(url, body, options.timeoutMs);
        if (last.httpOk) return last.data || { ok: true };
        const retryable = isRetryablePost(last, options.retryCodes) && attempt < maxAttempts;
        if (!retryable) break;
        const busy = last.status === 409;
        if (onRetry) {
          try {
            onRetry({
              attempt,
              maxAttempts,
              delay: busy ? busyDelay : otherDelay,
              busy,
              status: last.status,
              data: last.data || null,
              aborted: Boolean(last.aborted),
            });
          } catch {
            
          }
        }
        await new Promise((r) => setTimeout(r, busy ? busyDelay : otherDelay));
      }
      if (last && last.httpOk) return last.data || { ok: true };
      const data = last && last.data && typeof last.data === "object" ? last.data : null;
      if (data && Object.keys(data).length) {
        return Object.assign({ ok: false }, data, { attempts: maxAttempts });
      }
      return {
        ok: false,
        error: last && last.aborted ? "request timed out" : (last && last.networkError) || `HTTP ${last ? last.status : "?"}`,
        code: last && last.aborted ? "ETIMEOUT" : "ENETWORK",
        attempts: maxAttempts,
      };
    }

    function desktopBridge() {
      if (typeof window === "undefined") return null;
      const bridge = window.dshDesktop;
      if (!bridge || !bridge.updates || typeof bridge.updates.open !== "function") return null;
      return bridge;
    }

    function isDesktopShell() {
      if (typeof window === "undefined") return false;
      try {
        if (window.location && String(window.location.protocol) === "dsh-app:") return true;
      } catch {
        
      }
      return desktopBridge() !== null;
    }

    function desktopPhaseLabel(phase, t) {
      if (phase === "downloading") return t("banner.desktopDownloading");
      if (phase === "verifying") return t("banner.desktopVerifying");
      if (phase === "ready") return t("banner.desktopReady");
      if (phase === "installing") return t("banner.desktopInstalling");
      return t("banner.desktopPreparing");
    }

    function useDesktopNativeState(enabled) {
      const [native, setNative] = react.useState(null);
      react.useEffect(() => {
        const bridge = desktopBridge();
        if (!enabled || !bridge) return undefined;
        let alive = true;
        try {
          bridge.updates
            .status()
            .then((state) => {
              if (alive) setNative(state || null);
            })
            .catch(() => {});
        } catch {
          
        }
        let off = null;
        try {
          off = bridge.updates.subscribe((state) => {
            if (alive) setNative(state || null);
          });
        } catch {
          off = null;
        }
        return () => {
          alive = false;
          if (typeof off === "function") off();
        };
      }, [enabled]);
      return native;
    }

    const RELOAD_GUARD_KEY = "dsh-update-checker-reloaded-instance";

    const PROGRESS_STALE_MS = 10 * 60 * 1000;

    function isStaleProgress(p) {
      if (!p || p.running !== true) return false;
      if (p.stale === true) return true;
      const at = Number(p.at || 0);
      return Boolean(at) && Date.now() - at > PROGRESS_STALE_MS;
    }

    function isLiveProgress(p) {
      if (!p || p.stale === true) return false;
      if (p.running === true) return !isStaleProgress(p);
      return Boolean(p.phase) && p.phase !== "done" && p.phase !== "error";
    }

    function useInstanceReloadProbe() {
      react.useEffect(() => {
        let stopped = false;
        let seen = null;
        const probe = () => {
          if (stopped) return;
          fetchStatus(STATUS_URL)
            .then((data) => {
              if (stopped || !data) return;
              const id = typeof data.instanceId === "string" && data.instanceId ? data.instanceId : null;
              if (!id) return;
              if (seen === null) {
                seen = id;
                return;
              }
              if (id === seen) return;
              let guarded = null;
              try {
                guarded = sessionStorage.getItem(RELOAD_GUARD_KEY);
              } catch {
                guarded = null;
              }
              if (guarded === id) return;
              try {
                sessionStorage.setItem(RELOAD_GUARD_KEY, id);
              } catch {
                
              }
              stopped = true;
              if (typeof window !== "undefined") window.location.reload();
            })
            .catch(() => {
              
            });
        };
        const timer = setInterval(probe, 5000);
        return () => {
          stopped = true;
          clearInterval(timer);
        };
      }, []);
    }

    
    let busy = false;

    
    
    
    
    const updater = {
      current: null, 
      listeners: new Set(),
      set(kind, name, extra) {
        this.current = kind ? Object.assign({ kind, name }, extra || {}) : null;
        this.emit();
      },
      patch(extra) {
        if (!this.current) return;
        this.current = Object.assign({}, this.current, extra || {});
        this.emit();
      },
      emit() {
        this.listeners.forEach((fn) => fn(this.current));
      },
      subscribe(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
      },
    };
    
    function useSharedUpdate() {
      const [shared, setShared] = react.useState(updater.current);
      react.useEffect(() => updater.subscribe(setShared), []);
      return shared;
    }

    const RUN_STATE_KEY = "dsh-uc-plugin-run";

    function readRunState() {
      try {
        const raw = sessionStorage.getItem(RUN_STATE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || !Array.isArray(data.queue)) return null;
        return data;
      } catch {
        return null;
      }
    }

    function writeRunState(state) {
      try {
        if (!state) sessionStorage.removeItem(RUN_STATE_KEY);
        else sessionStorage.setItem(RUN_STATE_KEY, JSON.stringify(state));
      } catch {
        
      }
    }

    const pluginRun = {
      queue: [],
      active: null,
      results: [],
      total: 0,
      runningName: null,
      running: false,
      retry: null,
      listeners: new Set(),
      snapshot() {
        return {
          queue: this.queue.map((x) => ({ type: x.type, name: x.name })),
          active: this.active,
          results: this.results.slice(),
          total: this.total,
          running: this.running,
          retry: this.retry,
        };
      },
      emit() {
        const snap = this.snapshot();
        this.listeners.forEach((fn) => {
          try {
            fn(snap);
          } catch {
            
          }
        });
      },
      subscribe(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
      },
      beginRunner() {
        if (this.running) return false;
        this.running = true;
        this.emit();
        return true;
      },
      endRunner() {
        this.running = false;
        this.retry = null;
        this.emit();
      },
      setActive(name) {
        this.active = name || null;
        this.runningName = name || null;
        this.emit();
      },
      setRetry(info) {
        this.retry = info || null;
        this.emit();
      },
      updateResults(next) {
        this.results = typeof next === "function" ? next(this.results.slice()) : (next || []).slice();
        this.emit();
      },
      updateTotal(next) {
        this.total = typeof next === "function" ? next(this.total) : Number(next) || 0;
        this.emit();
      },
      resetQueue() {
        this.queue = [];
        this.emit();
      },
      clearAll() {
        this.queue = [];
        this.results = [];
        this.total = 0;
        this.active = null;
        this.runningName = null;
        this.retry = null;
        this.running = false;
        this.emit();
      },
      adopt(state) {
        this.queue = Array.isArray(state.queue) ? state.queue.map((x) => ({ type: x.type || "plugin", name: x.name })) : [];
        this.results = Array.isArray(state.results) ? state.results.slice() : [];
        this.total = Number(state.total) || 0;
        this.active = state.active || null;
        this.runningName = this.active;
        this.emit();
      },
    };

    function usePluginRun() {
      const [snap, setSnap] = react.useState(() => pluginRun.snapshot());
      react.useEffect(() => pluginRun.subscribe(setSnap), []);
      return snap || pluginRun.snapshot();
    }

    
    
    
    const checkCoord = { main: false, plugin: false, listeners: new Set() };
    function markCheckDone(kind) {
      checkCoord[kind] = true;
      checkCoord.listeners.forEach((fn) => fn());
    }
    function useBothChecked() {
      const [both, setBoth] = react.useState(checkCoord.main && checkCoord.plugin);
      react.useEffect(() => {
        const fn = () => setBoth(checkCoord.main && checkCoord.plugin);
        checkCoord.listeners.add(fn);
        fn();
        return () => checkCoord.listeners.delete(fn);
      }, []);
      return both;
    }

    
    
    
    
    function waitMainUpdateFinish(timeoutMs) {
      const limit = timeoutMs || 15 * 60 * 1000;
      return new Promise((resolve) => {
        const startedAt = Date.now();
        const timer = setInterval(() => {
          fetch(UPDATE_PROGRESS_URL, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((p) => {
              if (!p) return;
              if (p.phase === "done") {
                clearInterval(timer);
                resolve({ ok: true, result: p.result || null });
              } else if (p.phase === "error") {
                clearInterval(timer);
                resolve({ ok: false, error: p.error || "update failed", code: p.code || null });
              } else if (Date.now() - startedAt > limit) {
                clearInterval(timer);
                resolve({ ok: false, error: "update worker timeout" });
              }
            })
            .catch(() => {  });
        }, 1000);
      });
    }

    
    function UpdateBanner(props) {
      const t = props.t || fallbackT;
      const [state, setState] = react.useState({
        status: "checking",
        data: null,
        error: null,
      });
      const [dismissed, setDismissed] = react.useState(false);
      const sharedUp = useSharedUpdate(); 
      const sharedMainUpdating = !!(sharedUp && sharedUp.kind === "main");
      const desktopShell = isDesktopShell();
      const nativeState = useDesktopNativeState(desktopShell);
      
      const bothChecked = useBothChecked();
      
      const updateSessionRef = react.useRef(false);
      
      const [progress, setProgress] = react.useState(null);
      const pollRef = react.useRef(null);
      const stopPoll = () => {
        if (pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      };
      const startPoll = () => {
        stopPoll();
        setProgress(null);
        pollRef.current = setInterval(() => {
          fetch(UPDATE_PROGRESS_URL, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((p) => {
              if (p) setProgress(p);
            })
            .catch(() => {});
        }, 600);
      };

      const runCheck = (force) => {
        if (busy) return;
        setState({ status: "checking", data: null, error: null });
        fetchStatus(STATUS_URL, force)
          .then((data) => {
            setState({ status: "done", data, error: null });
            markCheckDone("main");
          })
          .catch((err) => {
            console.error("[dsh-update-checker] check failed", err);
            setState({ status: "error", data: null, error: String(err && err.message ? err.message : err) });
            markCheckDone("main");
          });
      };

      const openDesktopUpdate = () => {
        const bridge = desktopBridge();
        stopPoll();
        setState({ status: "desktopOpening", data: state.data, error: null });
        if (!bridge) return;
        try {
          bridge.updates.open();
        } catch (err) {
          setState({
            status: "updateFailed",
            data: state.data,
            error: String((err && err.message) || err),
          });
        }
      };

      const startUpdate = () => {
        if (isDesktopShell() || (state.data && state.data.platform === "desktop")) return openDesktopUpdate();
        if (typeof window !== "undefined" && !window.confirm(t("banner.confirmUpdate"))) return;
        busy = true;
        updateSessionRef.current = true;
        updater.set("main", "@deepseek-ai/dsh");
        startPoll();
        setState({ status: "updating", data: state.data, error: null });
        postJson(UPDATE_URL)
          .then((res) => {
            if (!res || !res.ok) throw new Error((res && res.error) || "update failed");
            
            
            
            
            waitMainUpdateFinish().then((done) => {
              if (done.ok) {
                busy = false;
                updateSessionRef.current = false;
                stopPoll();
                updater.set(null);
                setState({ status: "updated", data: state.data, result: done.result || null });
                
                setTimeout(() => {
                  if (typeof window !== "undefined") window.location.reload();
                }, 1500);
              } else {
                busy = false;
                updateSessionRef.current = false;
                stopPoll();
                updater.set(null);
                setState({
                  status: "updateFailed",
                  data: state.data,
                  error: done.error || "update failed",
                });
              }
            });
          })
          .catch((err) => {
            busy = false;
            updateSessionRef.current = false;
            stopPoll();
            updater.set(null);
            setState({
              status: "updateFailed",
              data: state.data,
              error: String(err && err.message ? err.message : err),
            });
          });
      };

      react.useEffect(() => {
        runCheck();
        const timer = setInterval(runCheck, CHECK_INTERVAL);
        fetch(UPDATE_PROGRESS_URL, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((p) => {
            if (isLiveProgress(p)) {
              updateSessionRef.current = true;
              updater.set("main", "@deepseek-ai/dsh");
              startPoll();
              setState((prev) => ({ ...prev, status: "updating" }));
            }
          })
          .catch(() => {});
        return () => {
          clearInterval(timer);
          stopPoll(); 
        };
      }, []);

      useInstanceReloadProbe();

      
      react.useEffect(() => {
        if (state.status !== "restarting") return;
        let alive = true;
        let attempts = 0;
        const timer = setInterval(() => {
          attempts += 1;
          fetchStatus(STATUS_URL)
            .then(() => {
              if (!alive) return;
              clearInterval(timer);
              runCheck(true);
            })
            .catch(() => {
              if (!alive) return;
              if (attempts >= 30) {
                clearInterval(timer);
                setState({ status: "restartTimedOut", data: null, error: null });
              }
            });
        }, 2000);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, [state.status]);

      
      
      react.useEffect(() => {
        const coreSettled =
          dismissed ||
          (state.status === "done" && state.data && state.data.suppressUpToDate);
        if (coreSettled && typeof window !== "undefined") {
          window.dispatchEvent(new Event("dsh-update-core-done"));
        }
      }, [
        dismissed,
        state.status,
        state.data ? state.data.suppressUpToDate : false,
      ]);

      const d = state.data;

      const desktop = desktopShell || Boolean(d && d.platform === "desktop");
      const desktopChannel =
        d && d.desktop && d.desktop.channel
          ? String(d.desktop.channel)
          : d && d.runtime && d.runtime.updateChannel
            ? String(d.runtime.updateChannel)
            : "nightly";

      const nativePhase =
        nativeState && typeof nativeState.phase === "string" ? nativeState.phase : null;
      const nativeRunning =
        desktop && (nativePhase === "downloading" || nativePhase === "verifying" || nativePhase === "installing");
      const nativePercent =
        nativeState && typeof nativeState.percent === "number" ? Math.max(0, Math.min(100, nativeState.percent)) : null;

      if (nativeRunning) {
        return react.createElement(
          "div",
          { className: "dsh-update-banner" },
          react.createElement(
            "div",
            { className: "dsh-update-body" },
            react.createElement("div", { className: "dsh-update-title" }, t("banner.desktopTitle")),
            react.createElement(
              "div",
              { className: "dsh-update-status" },
              desktopPhaseLabel(nativePhase, t) +
                (nativeState && nativeState.version ? " · v" + String(nativeState.version) : "")
            ),
            nativePercent !== null
              ? react.createElement(
                  "div",
                  { className: "dsh140-progress" },
                  react.createElement("div", { className: "dsh140-progress-fill", style: { width: Math.max(2, nativePercent) + "%" } })
                )
              : null,
            react.createElement("div", { className: "dsh-update-hint" }, t("banner.desktopNativeNote"))
          )
        );
      }

      
      if (d && (d.floatingEnabled === false || d.notifyEnabled === false)) return null;

      
      
      if (dismissed) return null;

      
      if (state.status === "updating" || state.status === "restarting" || sharedMainUpdating) {
        const isUpdating = state.status === "updating" || sharedMainUpdating;
        return react.createElement(
          "div",
          { className: "dsh-update-banner" },
          react.createElement(
            "div",
            { className: "dsh-update-body" },
            react.createElement("div", { className: "dsh-update-title" }, t("banner.title")),
            react.createElement(
              "div",
              { className: "dsh-update-status" },
              isUpdating ? t("banner.updating") : t("banner.restarting")
            ),
            isUpdating && progress && progress.percent !== null && progress.percent !== undefined
              ? react.createElement(
                  "div",
                  { className: "dsh140-progress" },
                  react.createElement("div", { className: "dsh140-progress-fill", style: { width: Math.max(2, Math.min(100, progress.percent)) + "%" } })
                )
              : null,
            isUpdating && progress
              ? react.createElement(
                  "div",
                  { className: "dsh140-progress-text" },
                  String(progress.label || "更新中…") +
                    (progress.percent !== null && progress.percent !== undefined ? " " + progress.percent + "%" : "") +
                    (progress.detail ? " · " + progress.detail : "")
                )
              : null,
            isUpdating
              ? react.createElement("div", { className: "dsh-update-hint" }, t("banner.safeNote"))
              : null
          )
        );
      }

      
      if (state.status === "updated") {
        const ver =
          (state.result && state.result.installed) ||
          (state.data && state.data.latest) ||
          "?";
        return react.createElement(
          "div",
          { className: "dsh-update-banner" },
          react.createElement(
            "div",
            { className: "dsh-update-body" },
            react.createElement(
              "div",
              { className: "dsh-update-title dsh-plugin-ok" },
              t("banner.updated", { version: String(ver) })
            ),
            react.createElement(
              "div",
              { className: "dsh-update-detail" },
              t("banner.reloading")
            )
          )
        );
      }

      
      if (state.status === "updateFailed") {
        return react.createElement(
          "div",
          { className: "dsh-update-banner" },
          react.createElement(
            "div",
            { className: "dsh-update-body" },
            react.createElement("div", { className: "dsh-update-title" }, t("banner.title")),
            react.createElement(
              "div",
              { className: "dsh-update-detail" },
              t("banner.updateFailed", { error: state.error || "?" })
            ),
            react.createElement(
              "div",
              { className: "dsh-update-actions" },
              react.createElement(
                "button",
                { className: "dsh-update-btn", onClick: startUpdate },
                t("banner.update")
              ),
              react.createElement(
                "button",
                { className: "dsh-update-btn", onClick: () => setDismissed(true) },
                t("banner.dismiss")
              )
            )
          )
        );
      }

      
      if (state.status === "restartTimedOut") {
        return react.createElement(
          "div",
          { className: "dsh-update-banner" },
          react.createElement(
            "div",
            { className: "dsh-update-body" },
            react.createElement("div", { className: "dsh-update-title" }, t("banner.title")),
            react.createElement(
              "div",
              { className: "dsh-update-detail" },
              t("banner.restartTimeout", { seconds: "60" })
            ),
            react.createElement(
              "div",
              { className: "dsh-update-actions" },
              react.createElement(
                "button",
                { className: "dsh-update-btn dsh-update-btn-primary", onClick: () => (typeof window !== "undefined" ? window.location.reload() : null) },
                t("banner.reload")
              )
            )
          )
        );
      }

      
      
      if (!bothChecked) return null;

      
      const checkError =
        state.status === "error"
          ? state.error || "network error"
          : d && (d.latestError || d.installedError)
          ? d.latestError || d.installedError
          : null;
      if (checkError) {
        return react.createElement(
          "div",
          { className: "dsh-update-banner" },
          react.createElement(
            "div",
            { className: "dsh-update-body" },
            react.createElement("div", { className: "dsh-update-title" }, t("banner.checkFailed.title")),
            react.createElement(
              "div",
              { className: "dsh-update-detail" },
              t("banner.checkFailed.detail", { error: checkError })
            ),
            react.createElement(
              "div",
              { className: "dsh-update-actions" },
              react.createElement(
                "button",
                { className: "dsh-update-btn dsh-update-btn-primary", onClick: () => runCheck(true) },
                t("banner.retry")
              ),
              react.createElement(
                "button",
                { className: "dsh-update-btn", onClick: () => setDismissed(true) },
                t("banner.dismiss")
              )
            )
          )
        );
      }

      
      
      
      
      if (state.status !== "done" || !d) return null;

      if (d.hasUpdate) {
        const currentPart = d.installed
          ? " · " + t("banner.current", { version: String(d.installed) })
          : "";
        return react.createElement(
          "div",
          { className: "dsh-update-banner" },
          react.createElement(
            "div",
            { className: "dsh-update-body" },
            react.createElement("div", { className: "dsh-update-title" }, t("banner.title")),
            react.createElement(
              "div",
              { className: "dsh-update-detail" },
              t("banner.latest", { version: String(d.latest || "?") }),
              currentPart
            ),
            d.brief
              ? react.createElement(
                  "div",
                  { className: "dsh-update-detail" },
                  t("banner.brief", {
                    from: String(d.brief.from),
                    to: String(d.brief.to),
                    risk: t("risk." + (d.brief.risk || "unknown")),
                  }),
                  d.brief.notes && d.brief.notes.length
                    ? " · " + t("banner.briefNotes", { notes: String(d.brief.notes[0]) })
                    : null
                )
              : null,
            react.createElement("div", { className: "dsh-update-hint" },
              desktop ? t("banner.desktopHint", { channel: desktopChannel }) : t("banner.hint")),
            d.layoutNote
              ? react.createElement("div", { className: "dsh-update-detail" }, d.layoutNote)
              : null,
            react.createElement(
              "div",
              { className: "dsh-update-actions" },
              react.createElement(
                "button",
                { className: "dsh-update-btn", onClick: () => runCheck(true) },
                t("banner.recheck")
              ),
              desktop
                ? react.createElement(
                    "button",
                    { className: "dsh-update-btn dsh-update-btn-primary", onClick: openDesktopUpdate },
                    t("banner.openUpdateWindow")
                  )
                : react.createElement(
                    "button",
                    { className: "dsh-update-btn dsh-update-btn-primary", onClick: startUpdate },
                    t("banner.update")
                  ),
              react.createElement(
                "button",
                { className: "dsh-update-btn", onClick: () => setDismissed(true) },
                t("banner.dismiss")
              )
            )
          )
        );
      }

      
      if (d.suppressUpToDate) return null;

      
      const suppressNow = () => {
        postJson(SETTINGS_URL, { suppressUpToDate: true })
          .then((res) => {
            if (!res || !res.ok) throw new Error((res && res.error) || "suppress failed");
            setDismissed(true);
          })
          .catch((err) => {
            console.error("[dsh-update-checker] suppress failed", err);
            setDismissed(true); 
          });
      };

      return react.createElement(
        "div",
        { className: "dsh-update-banner" },
        react.createElement(
          "div",
          { className: "dsh-update-body" },
          react.createElement("div", { className: "dsh-update-title" }, t("banner.upToDate.title")),
          react.createElement(
            "div",
            { className: "dsh-update-detail" },
            t("banner.upToDate.detail", { version: String(d.installed || d.latest || "?") })
          ),
          d.layoutNote
            ? react.createElement("div", { className: "dsh-update-detail" }, d.layoutNote)
            : null,
          react.createElement(
            "div",
            { className: "dsh-update-actions" },
            react.createElement(
              "button",
              { className: "dsh-update-btn dsh-update-btn-primary", onClick: () => setDismissed(true) },
              t("banner.ok")
            ),
            react.createElement(
              "button",
              { className: "dsh-update-btn", onClick: suppressNow },
              t("banner.never")
            )
          )
        )
      );
    }

    
    function PluginBanner(props) {
      const t = props.t || fallbackT;
      const [state, setState] = react.useState({ status: "checking", data: null, error: null });
      const [dismissed, setDismissed] = react.useState(false);
      const [updatingName, setUpdatingName] = react.useState(null);
      const [results, setResults] = react.useState([]); 
      const [progress, setProgress] = react.useState(null); 
      const [lastBatchTotal, setLastBatchTotal] = react.useState(0); 
      
      const [coreDone, setCoreDone] = react.useState(false);
      const sharedUp = useSharedUpdate(); 
      const sharedPluginUpdating = !!(sharedUp && sharedUp.kind === "plugin" && !updatingName);

      const runCheck = (force) => {
        if (busy) return;
        setState({ status: "checking", data: null, error: null });
        fetchStatus(PLUGIN_STATUS_URL, force)
          .then((data) => {
            setState({ status: "done", data, error: null });
            markCheckDone("plugin");
          })
          .catch((err) => {
            console.error("[dsh-update-checker] plugin check failed", err);
            setState({ status: "error", data: null, error: String(err && err.message ? err.message : err) });
            markCheckDone("plugin");
          });
      };

      react.useEffect(() => {
        runCheck();
        const timer = setInterval(() => runCheck(), CHECK_INTERVAL);
        return () => clearInterval(timer);
      }, []);

      
      react.useEffect(() => {
        const handler = () => setCoreDone(true);
        if (typeof window !== "undefined") window.addEventListener("dsh-update-core-done", handler);
        return () => {
          if (typeof window !== "undefined") window.removeEventListener("dsh-update-core-done", handler);
        };
      }, []);

      const doUpdate = (name) => {
        if (busy) return;
        if (typeof window !== "undefined" && !window.confirm(t("plugin.confirmOne", { name }))) return;
        busy = true;
        updater.set("plugin", name);
        setUpdatingName(name);
        setProgress(null);
        setLastBatchTotal((state.data && state.data.plugins || []).filter((p) => p.hasUpdate).length);
        setResults([]);
        postJson(PLUGIN_UPDATE_URL, { name })
          .then((res) => {
            if (res && res.ok) {
              setResults([{ name, ok: true, version: res.installed || "?" }]);
            } else {
              setResults([{ name, ok: false, error: (res && res.error) || "update failed" }]);
            }
          })
          .catch((err) => {
            setResults([{ name, ok: false, error: String(err && err.message ? err.message : err) }]);
          })
          .finally(() => {
            busy = false;
            updater.set(null);
            setUpdatingName(null);
            runCheck(true);
          });
      };

      const doUpdateAll = () => {
        if (busy) return;
        const updatable = (state.data && state.data.plugins || []).filter((p) => p.hasUpdate);
        if (updatable.length === 0) return;
        if (typeof window !== "undefined" && !window.confirm(t("plugin.confirmAll", { count: updatable.length }))) return;
        busy = true;
        setLastBatchTotal(updatable.length);
        setResults([]);
        const results = [];
        const run = (i) => {
          if (i >= updatable.length) {
            busy = false;
            updater.set(null);
            setUpdatingName(null);
            setProgress(null);
            setResults(results);
            runCheck(true);
            return;
          }
          const p = updatable[i];
          updater.set("plugin", p.name);
          setUpdatingName(p.name);
          setProgress({ current: i + 1, total: updatable.length });
          postJson(PLUGIN_UPDATE_URL, { name: p.name })
            .then((res) => {
              if (res && res.ok) results.push({ name: p.name, ok: true, version: res.installed || "?" });
              else results.push({ name: p.name, ok: false, error: (res && res.error) || "update failed" });
            })
            .catch((err) => {
              results.push({ name: p.name, ok: false, error: String(err && err.message ? err.message : err) });
            })
            .then(() => run(i + 1));
        };
        run(0);
      };

      const suppressPlugin = () => {
        postJson(SETTINGS_URL, { suppressPluginBanner: true })
          .then((res) => {
            if (!res || !res.ok) throw new Error((res && res.error) || "suppress failed");
            setDismissed(true);
          })
          .catch((err) => {
            console.error("[dsh-update-checker] plugin suppress failed", err);
            setDismissed(true);
          });
      };

      const excludePlugin = (name, excluded) => {
        postJson(PLUGIN_EXCLUDE_URL, { name, excluded })
          .then((res) => {
            if (!res || !res.ok) throw new Error((res && res.error) || "exclude failed");
            runCheck(true);
          })
          .catch((err) => {
            console.error("[dsh-update-checker] plugin exclude failed", err);
          });
      };

      
      if (!coreDone) return null;
      if (dismissed && results.length === 0 && !updatingName) return null;
      const d = state.data;
      
      if (d && (d.floatingEnabled === false || d.notifyEnabled === false)) return null;

      
      if (updatingName) {
        const progTitle = progress && progress.total > 1
          ? t("plugin.updatingProgress", { current: progress.current, total: progress.total, name: updatingName })
          : t("plugin.updating", { name: updatingName });
        return react.createElement(
          "div",
          { className: "dsh-plugin-banner" },
          react.createElement(
            "div",
            { className: "dsh-plugin-body" },
            react.createElement("div", { className: "dsh-plugin-title" }, progTitle)
          )
        );
      }

      
      if (results.length > 0) {
        const okCount = results.filter((r) => r.ok).length;
        const failCount = results.length - okCount;
        const desktopPlugin = isDesktopShell() || Boolean(d && d.platform === "desktop");
        
        const title =
          failCount > 0
            ? t("plugin.someFailed", { ok: okCount, fail: failCount })
            : results.length === 1
              ? t("plugin.oneDone", { name: results[0].name, version: results[0].version })
              : t("plugin.allDone");
        return react.createElement(
          "div",
          { className: "dsh-plugin-banner" },
          react.createElement(
            "div",
            { className: "dsh-plugin-body" },
            react.createElement(
              "div",
              { className: "dsh-plugin-title " + (failCount > 0 ? "dsh-plugin-fail" : "dsh-plugin-ok") },
              title
            ),
            react.createElement(
              "div",
              { className: "dsh-plugin-results" },
              results.map((r) => {
                
                
                const p = r.persisted;
                const warnPersist =
                  r.ok &&
                  p &&
                  (p.error ||
                    (Array.isArray(p.manifest) &&
                      p.manifest.length > 0 &&
                      (!p.manifest.some((m) => m.changed) ||
                        !(Array.isArray(p.lockfile) && p.lockfile.every((l) => l.ok)))));
                return react.createElement(
                  "div",
                  { key: r.name },
                  react.createElement(
                    "div",
                    { className: "dsh-plugin-detail " + (r.ok ? "dsh-plugin-ok" : "dsh-plugin-fail") },
                    r.ok ? t("plugin.updateOk", { name: r.name, version: r.version }) : t("plugin.updateFail", { name: r.name, error: r.error })
                  ),
                  warnPersist
                    ? react.createElement(
                        "div",
                        { className: "dsh-plugin-detail dsh-plugin-warn" },
                        t("plugin.persistWarn")
                      )
                    : null
                );
              })
            ),
            desktopPlugin
              ? react.createElement("div", { className: "dsh-plugin-detail dsh-plugin-warn" }, t("settings.desktopRestartGuide"))
              : null,
            react.createElement(
              "div",
              { className: "dsh-plugin-actions" },
              react.createElement(
                "button",
                { className: "dsh-plugin-btn", onClick: () => {
                    
                    
                    if (lastBatchTotal > 0 && results.length >= lastBatchTotal) {
                      setResults([]);
                      setDismissed(true);
                    } else {
                      setResults([]);
                    }
                  } },
                t("plugin.dismiss")
              )
            )
          )
        );
      }

      
      if (state.status === "error" || (d && d.error)) {
        const err = state.status === "error" ? (state.error || "?") : (d && d.error);
        return react.createElement(
          "div",
          { className: "dsh-plugin-banner" },
          react.createElement(
            "div",
            { className: "dsh-plugin-body" },
            react.createElement("div", { className: "dsh-plugin-title" }, t("plugin.checkFailed.title")),
            react.createElement("div", { className: "dsh-plugin-detail" }, t("plugin.checkFailed.detail", { error: err })),
            react.createElement(
              "div",
              { className: "dsh-plugin-actions" },
              react.createElement(
                "button",
                { className: "dsh-plugin-btn dsh-plugin-btn-primary", onClick: () => runCheck(true) },
                t("plugin.retry")
              ),
              react.createElement(
                "button",
                { className: "dsh-plugin-btn", onClick: () => setDismissed(true) },
                t("plugin.dismiss")
              )
            )
          )
        );
      }

      
      if (sharedPluginUpdating) {
        return react.createElement(
          "div",
          { className: "dsh-plugin-banner" },
          react.createElement(
            "div",
            { className: "dsh-plugin-body" },
            react.createElement("div", { className: "dsh-plugin-title" }, t("plugin.title", { count: 1 })),
            react.createElement(
              "div",
              { className: "dsh-plugin-detail" },
              t("plugin.updating", { name: sharedUp.name })
            )
          )
        );
      }

      
      if (state.status !== "done" || !d) return null;

      const updatable = (d.plugins || []).filter((p) => p.hasUpdate);

      
      if (updatable.length === 0) {
        if (d.suppressPluginBanner) return null;
        return react.createElement(
          "div",
          { className: "dsh-plugin-banner" },
          react.createElement(
            "div",
            { className: "dsh-plugin-body" },
            react.createElement("div", { className: "dsh-plugin-title" }, t("plugin.upToDate.title")),
            react.createElement(
              "div",
              { className: "dsh-plugin-detail" },
              t("plugin.upToDate.detail", { count: (d.plugins || []).length })
            ),
            react.createElement(
              "div",
              { className: "dsh-plugin-actions" },
              react.createElement(
                "button",
                { className: "dsh-plugin-btn dsh-plugin-btn-primary", onClick: () => setDismissed(true) },
                t("plugin.ok")
              ),
              react.createElement(
                "button",
                { className: "dsh-plugin-btn", onClick: suppressPlugin },
                t("plugin.never")
              )
            )
          )
        );
      }
      
      if (d.suppressPluginBanner) return null;

      return react.createElement(
        "div",
        { className: "dsh-plugin-banner" },
        react.createElement(
          "div",
          { className: "dsh-plugin-body" },
          react.createElement("div", { className: "dsh-plugin-title" }, t("plugin.title", { count: updatable.length })),
          react.createElement(
            "div",
            { className: "dsh-plugin-list" },
            updatable.map((p) =>
              react.createElement(
                "div",
                { key: p.name, className: "dsh-plugin-row" },
                react.createElement("div", { className: "dsh-plugin-name" }, p.name),
                react.createElement("div", { className: "dsh-plugin-vers" }, t("plugin.vers", { installed: p.installed || "?", latest: p.latest || "?" })),
                react.createElement("div", { className: "dsh-plugin-spacer" }),
                react.createElement(
                  "button",
                  { className: "dsh-plugin-btn", onClick: () => doUpdate(p.name) },
                  t("plugin.update")
                ),
                react.createElement(
                  "button",
                  { className: "dsh-plugin-btn", onClick: () => excludePlugin(p.name, true), title: p.dir || "" },
                  t("plugin.exclude")
                )
              )
            )
          ),
          react.createElement(
            "div",
            { className: "dsh-plugin-actions" },
            react.createElement(
              "button",
              { className: "dsh-plugin-btn dsh-plugin-btn-primary", onClick: doUpdateAll },
              t("plugin.updateAll")
            ),
            react.createElement(
              "button",
              { className: "dsh-plugin-btn", onClick: () => runCheck(true) },
              t("plugin.recheck")
            ),
            react.createElement(
              "button",
              { className: "dsh-plugin-btn", onClick: () => setDismissed(true) },
              t("plugin.cancelUpdate")
            ),
            react.createElement(
              "button",
              { className: "dsh-plugin-btn", onClick: suppressPlugin },
              t("plugin.never")
            )
          )
        )
      );
    }

    
    
    function SettingsSection(props) {
      const t = props.t || fallbackT;
      const [core, setCore] = react.useState(null);
      const [plugs, setPlugs] = react.useState(null);
      const [settings, setSettings] = react.useState(null);
      const [err, setErr] = react.useState(null);
      const [busy, setBusy] = react.useState(false);
      const queueRef = { get current() { return pluginRun.queue; }, set current(v) { pluginRun.queue = Array.isArray(v) ? v : []; } };
      const updatingRef = { get current() { return pluginRun.runningName; }, set current(v) { pluginRun.runningName = v || null; } };
      const runSnap = usePluginRun();
      const updating = runSnap.active;
      const results = runSnap.results;
      const total = runSnap.total;
      const queuedNames = runSnap.queue.map((x) => x.name);
      const queuedCount = runSnap.queue.length;
      const runRetry = runSnap.retry;
      const setUpdating = (name) => pluginRun.setActive(name);
      const setResults = (next) => pluginRun.updateResults(next);
      const setTotal = (next) => pluginRun.updateTotal(next);
      const [backups, setBackups] = react.useState(null); 
      const [backupCfg, setBackupCfg] = react.useState(null); 
      const [backupPath, setBackupPath] = react.useState(""); 
      const [backupBusy, setBackupBusy] = react.useState(false);
      const sharedUp = useSharedUpdate(); 
      const sharedBusy = sharedUp !== null; 
      const desktopShell = isDesktopShell();
      const nativeState = useDesktopNativeState(desktopShell);
      
      const [progress, setProgress] = react.useState(null);
      const pollRef = react.useRef(null);
      const stopPoll = () => {
        if (pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      };
      const startPoll = () => {
        stopPoll();
        setProgress(null);
        pollRef.current = setInterval(() => {
          fetch(UPDATE_PROGRESS_URL, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((p) => {
              if (p) setProgress(p);
            })
            .catch(() => {});
        }, 600);
      };
      react.useEffect(() => {
        fetch(UPDATE_PROGRESS_URL, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((p) => {
            if (isLiveProgress(p)) {
              updater.set("main", "@deepseek-ai/dsh");
              startPoll();
              setUpdating("main");
            }
          })
          .catch(() => {});
        return () => {
          stopPoll();
        };
      }, []);

      useInstanceReloadProbe();

      const syncQueueState = () => {
        pluginRun.emit();
      };

      const retryNotice = (task, info) => {
        pluginRun.setRetry({
          name: task.name,
          attempt: info.attempt,
          maxAttempts: info.maxAttempts,
          busy: Boolean(info.busy),
          at: Date.now(),
        });
        updater.set(task.type === "main" ? "main" : "plugin", task.name, {
          retry: { attempt: info.attempt, maxAttempts: info.maxAttempts, busy: Boolean(info.busy) },
        });
      };

      const reconcilePluginUpdate = async (task) => {
        try {
          const fresh = await fetchStatus(PLUGIN_STATUS_URL, true);
          if (!fresh) return false;
          setPlugs(fresh);
          const item = (fresh.plugins || []).find((p) => p.name === task.name);
          if (item && item.hasUpdate === false) {
            setResults((prev) => [
              ...prev,
              { name: task.name, ok: true, text: t("plugin.confirmedAfterDrop", { name: task.name }) },
            ]);
            return true;
          }
        } catch {
          
        }
        return false;
      };

      const processNext = async () => {
        if (!pluginRun.running) {
          if (!pluginRun.beginRunner()) return;
        }
        const task = queueRef.current.shift();
        syncQueueState();
        if (!task) {
          updatingRef.current = null;
          setUpdating(null);
          updater.set(null);
          pluginRun.endRunner();
          setTotal(0);
          writeRunState(null);
          stopPoll();
          load();
          return;
        }
        updater.set(task.type === "main" ? "main" : "plugin", task.name);
        if (task.type === "main") startPoll(); else stopPoll();
        updatingRef.current = task.name;
        setUpdating(task.name);
        pluginRun.setRetry(null);
        try {
          if (task.type === "main") {
            const r = await postJson(UPDATE_URL, null, {
              maxAttempts: 4,
              busyDelay: 8000,
              otherDelay: 5000,
              retryCodes: ["E_RESTART_PENDING", "EPLUGINBUSY"],
              onRetry: (info) => retryNotice(task, info),
            });
            if (r && r.ok) {
              const done = await waitMainUpdateFinish();
              if (done.ok) {
                const installed = (done.result && done.result.installed) || "?";
                setResults((prev) => [
                  ...prev,
                  { name: task.name, ok: true, text: t("settings.updatedTo", { v: installed }) + t("settings.autoRestarted") },
                ]);
                setCore((prev) => (prev ? { ...prev, installed, hasUpdate: false } : prev));
              } else {
                setResults((prev) => [
                  ...prev,
                  { name: task.name, ok: false, text: t("settings.updateFailed") + "：" + (done.error || "?") },
                ]);
              }
            } else {
              setResults((prev) => [
                ...prev,
                { name: task.name, ok: false, text: (r && r.error) || t("settings.updateFailed") },
              ]);
            }
          } else {
            const r = await postJson(PLUGIN_UPDATE_URL, { name: task.name }, {
              maxAttempts: 8,
              busyDelay: 8000,
              otherDelay: 5000,
              retryCodes: ["EPLUGINBUSY"],
              onRetry: (info) => retryNotice(task, info),
            });
            if (r && r.ok) {
              setResults((prev) => [...prev, { name: task.name, ok: true, text: t("settings.updatedTo", { v: r.installed || "?" }) + (desktop ? t("settings.desktopRestartHint") : "") }]);
              
              setPlugs((prev) =>
                prev
                  ? {
                      ...prev,
                      plugins: (prev.plugins || []).map((p) =>
                        p.name === task.name ? { ...p, installed: r.installed || p.installed, hasUpdate: false } : p
                      ),
                    }
                  : prev
              );
            } else {
              const reconciled = await reconcilePluginUpdate(task);
              if (!reconciled) {
                setResults((prev) => [...prev, { name: task.name, ok: false, text: (r && r.error) || t("settings.updateFailed") }]);
              }
            }
          }
        } catch (e) {
          const reconciled = task.type === "plugin" ? await reconcilePluginUpdate(task) : false;
          if (!reconciled) {
            setResults((prev) => [...prev, { name: task.name, ok: false, text: String((e && e.message) || e) }]);
          }
        } finally {
          stopPoll();
          updatingRef.current = null;
          setUpdating(null);
          pluginRun.setRetry(null);
          processNext();
        }
      };
      
      const enqueue = (task) => {
        if (queueRef.current.some((x) => x.name === task.name) || updatingRef.current === task.name) return;
        queueRef.current.push(task);
        setTotal((prev) => prev + 1);
        syncQueueState();
        if (!pluginRun.running) processNext();
      };
      const desktop = desktopShell || Boolean(core && core.platform === "desktop");
      const desktopChannel =
        core && core.desktop && core.desktop.channel
          ? String(core.desktop.channel)
          : core && core.runtime && core.runtime.updateChannel
            ? String(core.runtime.updateChannel)
            : "nightly";
      const desktopFeed =
        core && core.desktop && core.desktop.feedUrl
          ? String(core.desktop.feedUrl)
          : core && core.runtime && core.runtime.feedUrl
            ? String(core.runtime.feedUrl)
            : "";

      const openDesktopUpdate = () => {
        const bridge = desktopBridge();
        if (!bridge) {
          setResults((prev) => [...prev, { name: "@deepseek-ai/dsh", ok: true, text: t("banner.desktopManual") }]);
          return;
        }
        try {
          bridge.updates.open();
        } catch (e) {
          setResults((prev) => [...prev, { name: "@deepseek-ai/dsh", ok: false, text: String((e && e.message) || e) }]);
        }
      };

      const runMainUpdate = () => {
        if (desktop) return openDesktopUpdate();
        if (typeof window !== "undefined" && !window.confirm(t("banner.confirmUpdate"))) return;
        enqueue({ type: "main", name: "@deepseek-ai/dsh" });
      };
      const runPluginUpdate = (name) => {
        
        enqueue({ type: "plugin", name });
      };
      
      const runUpdateAll = () => {
        const updatable = plugs && plugs.plugins ? plugs.plugins.filter((p) => p.hasUpdate) : [];
        if (!updatable.length) return;
        if (typeof window !== "undefined" && !window.confirm(t("plugin.confirmAll", { count: updatable.length }))) return;
        const fresh = updatable.filter((p) => !queueRef.current.some((x) => x.name === p.name) && updatingRef.current !== p.name);
        if (!fresh.length) return;
        fresh.forEach((p) => queueRef.current.push({ type: "plugin", name: p.name }));
        setTotal((prev) => prev + fresh.length);
        syncQueueState();
        if (!pluginRun.running) processNext();
      };

      const load = (force = false) => {
        setErr(null);
        Promise.all([
          fetchStatus(STATUS_URL, force),
          fetchStatus(PLUGIN_STATUS_URL, force),
          fetch("/dsh-update-checker/settings.json", { cache: "no-store" }).then((r) => r.json()),
          fetch(BACKUPS_URL, { cache: "no-store" }).then((r) => r.json()).catch(() => null),
          fetch(BACKUP_SETTINGS_URL, { cache: "no-store" }).then((r) => r.json()).catch(() => null),
        ])
          .then(([c, p, s, b, bc]) => { setCore(c); setPlugs(p); setSettings(s); setBackups(b); setBackupCfg(bc); setBackupPath((bc && bc.backupRoot) || ""); })
          .catch((e) => setErr(String((e && e.message) || e)));
      };
      react.useEffect(() => {
        load(false);
        const restored = readRunState();
        if (restored && Array.isArray(restored.queue) && restored.queue.length) {
          if (!pluginRun.running) {
            pluginRun.adopt(restored);
            processNext();
          }
        } else if (!pluginRun.running && (pluginRun.queue.length || pluginRun.results.length)) {
          pluginRun.emit();
        }
      }, []);

      react.useEffect(() => {
        if (pluginRun.running || pluginRun.queue.length || pluginRun.results.length) {
          writeRunState({
            queue: pluginRun.queue.map((x) => ({ type: x.type, name: x.name })),
            results: pluginRun.results.slice(),
            total: pluginRun.total,
            active: pluginRun.active,
            at: Date.now(),
          });
        } else {
          writeRunState(null);
        }
      }, [runSnap]);

      
      const refreshCore = () => {
        setErr(null);
        fetchStatus(STATUS_URL, true).then(setCore).catch((e) => setErr(String((e && e.message) || e)));
      };
      const refreshPlugs = () => {
        setErr(null);
        fetchStatus(PLUGIN_STATUS_URL, true).then(setPlugs).catch((e) => setErr(String((e && e.message) || e)));
      };

      const setExcluded = (name, excluded) => {
        if (busy) return;
        setBusy(true);
        postJson(PLUGIN_EXCLUDE_URL, { name, excluded })
          .then(resetAfterExclude)
          .catch(() => {  })
          .finally(() => setBusy(false));
      };

      const resetAfterExclude = () => {
        fetchStatus(PLUGIN_STATUS_URL, true)
          .then(setPlugs)
          .catch(() => {  });
      };

      const saveSetting = (patch) => {
        if (busy) return;
        setBusy(true);
        postJson("/dsh-update-checker/settings", patch)
          .then((res) => { if (res && res.settings) setSettings(res.settings); })
          .catch(() => {  })
          .finally(() => setBusy(false));
      };

      
      const mainRollbackTarget = () => {
        const list = (backups && backups.main) || [];
        return list[0] || null;
      };
      const runMainRollback = () => {
        const tgt = mainRollbackTarget();
        if (!tgt) return;
        if (typeof window !== "undefined" && !window.confirm(t("settings.rollbackConfirm", { v: tgt.installed || "?" }))) return;
        setBusy(true);
        postJson(ROLLBACK_URL)
          .then((r) => {
            if (r && r.ok) {
              setResults((prev) => [...prev, { name: "@deepseek-ai/dsh", ok: true, text: t("settings.rollbackOk", { v: r.installed || "?" }) + t("settings.restartHint") }]);
            } else {
              setResults((prev) => [...prev, { name: "@deepseek-ai/dsh", ok: false, text: (r && r.error) || t("settings.rollbackFail", { error: "?" }) }]);
            }
            load();
          })
          .catch((e) => {
            setResults((prev) => [...prev, { name: "@deepseek-ai/dsh", ok: false, text: t("settings.rollbackFail", { error: String((e && e.message) || e) }) }]);
            load();
          })
          .finally(() => setBusy(false));
      };
      const pluginBackupFor = (p) => {
        const list = (backups && backups.plugins) || [];
        return list.find((b) => b.kind === "plugin" && (b.pkgName === p.name || b.name === p.name)) || null;
      };
      const runPluginRollback = (p) => {
        const b = pluginBackupFor(p);
        if (!b) return;
        if (typeof window !== "undefined" && !window.confirm(t("settings.pluginRollbackConfirm", { name: p.name }))) return;
        setBusy(true);
        postJson(PLUGIN_ROLLBACK_URL, { id: b.id })
          .then((r) => {
            if (r && r.ok) {
              setResults((prev) => [...prev, { name: p.name, ok: true, text: t("settings.rollbackOk", { v: r.installed || "?" }) }]);
            } else {
              setResults((prev) => [...prev, { name: p.name, ok: false, text: (r && r.error) || t("settings.rollbackFail", { error: "?" }) }]);
            }
            load();
          })
          .catch((e) => {
            setResults((prev) => [...prev, { name: p.name, ok: false, text: t("settings.rollbackFail", { error: String((e && e.message) || e) }) }]);
            load();
          })
          .finally(() => setBusy(false));
      };

      const el = react.createElement;

      
      const saveBackupRoot = () => {
        if (backupBusy) return;
        const p = (backupPath || "").trim();
        if (!p || (backupCfg && p === backupCfg.backupRoot)) return;
        setBackupBusy(true);
        postJson(BACKUP_ROOT_URL, { path: p })
          .then((r) => {
            if (r && r.ok) {
              setResults((prev) => [...prev, { name: t("settings.backupFolder"), ok: true, text: t("settings.backupSaved") }]);
              load();
            } else {
              setResults((prev) => [...prev, { name: t("settings.backupFolder"), ok: false, text: t("settings.backupSaveFail", { error: (r && r.error) || "?" }) }]);
            }
          })
          .catch((e) => setResults((prev) => [...prev, { name: t("settings.backupFolder"), ok: false, text: t("settings.backupSaveFail", { error: String((e && e.message) || e) }) }]))
          .finally(() => setBackupBusy(false));
      };
      const clearBackups = () => {
        if (backupBusy) return;
        if (typeof window !== "undefined" && !window.confirm(t("settings.clearBackupsConfirm"))) return;
        setBackupBusy(true);
        postJson(BACKUPS_CLEAR_URL)
          .then((r) => {
            if (r && r.ok) {
              setResults((prev) => [...prev, { name: t("settings.clearBackups"), ok: true, text: t("settings.clearBackupsOk", { n: r.removed || 0 }) }]);
              load();
            } else {
              setResults((prev) => [...prev, { name: t("settings.clearBackups"), ok: false, text: t("settings.clearBackupsFail", { error: (r && r.error) || "?" }) }]);
            }
          })
          .catch((e) => setResults((prev) => [...prev, { name: t("settings.clearBackups"), ok: false, text: t("settings.clearBackupsFail", { error: String((e && e.message) || e) }) }]))
          .finally(() => setBackupBusy(false));
      };
      
      const browseBackupRoot = () => {
        if (backupBusy) return;
        setBackupBusy(true);
        fetch(BACKUP_FOLDER_PICK_URL, { cache: "no-store" })
          .then((r) => r.json())
          .then((r) => {
            if (r && r.ok && r.picked && r.path) {
              setBackupPath(r.path);
              return postJson(BACKUP_ROOT_URL, { path: r.path }).then((res) => {
                if (res && res.ok) {
                  setResults((prev) => [...prev, { name: t("settings.backupFolder"), ok: true, text: t("settings.backupSaved") }]);
                } else {
                  setResults((prev) => [...prev, { name: t("settings.backupFolder"), ok: false, text: t("settings.backupSaveFail", { error: (res && res.error) || "?" }) }]);
                }
                load();
              });
            }
          })
          .catch((e) => setResults((prev) => [...prev, { name: t("settings.backupFolder"), ok: false, text: t("settings.backupSaveFail", { error: String((e && e.message) || e) }) }]))
          .finally(() => setBackupBusy(false));
      };
      
      const openBackupFolder = () => {
        if (backupBusy) return;
        setBackupBusy(true);
        fetch(BACKUP_FOLDER_OPEN_URL, { cache: "no-store" })
          .catch(() => {})
          .finally(() => setBackupBusy(false));
      };
      
      
      const [restartMsg, setRestartMsg] = react.useState(null);
      const runRestartService = () => {
        if (desktop) {
          setRestartMsg({ ok: true, text: t("settings.desktopRestartGuide") });
          return;
        }
        if (busy) return;
        if (typeof window !== "undefined" && !window.confirm(t("settings.restartServiceConfirm"))) return;
        setBusy(true);
        setRestartMsg(null);
        postJson(RESTART_URL)
          .then((r) => {
            if (r && r.ok) setRestartMsg({ ok: true, text: t("settings.restartOk") });
            else setRestartMsg({ ok: false, text: t("settings.restartFail", { error: (r && r.error) || "?" }) });
          })
          .catch((e) => setRestartMsg({ ok: false, text: t("settings.restartFail", { error: String((e && e.message) || e) }) }))
          .finally(() => setBusy(false));
      };
      const st = {
        card: { display: "flex", flexDirection: "column", gap: 10, maxWidth: 640 },
        box: { border: "1px solid rgba(128,128,128,.3)", borderRadius: 8, padding: "10px 12px" },
        h: { fontWeight: 600, marginBottom: 6 },
        row: { display: "flex", alignItems: "center", gap: 8, padding: "2px 0" },
        name: { fontWeight: 500, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 },
        vers: { color: "#9ca3af", fontSize: 12, whiteSpace: "nowrap" },
        dot: { width: 10, height: 10, borderRadius: "50%", flex: "none", display: "inline-block" },
        list: { maxHeight: 300, overflowY: "auto", scrollbarWidth: "thin", paddingRight: 4 },
        btn: { background: "transparent", border: "1px solid rgba(128,128,128,.5)", borderRadius: 6, padding: "3px 12px", fontSize: 12, cursor: "pointer" },
        btnOn: { background: "rgba(52,211,153,.18)", borderColor: "#34d399", color: "#34d399", fontWeight: 600 },
        btnOff: { background: "transparent", borderColor: "rgba(128,128,128,.5)", color: "#9ca3af" },
        btnUpd: { background: "transparent", border: "1px solid rgba(128,128,128,.5)", borderRadius: 6, padding: "3px 12px", fontSize: 12, cursor: "pointer", flex: "none" },
        btnUpdDisabled: { background: "transparent", border: "1px solid rgba(128,128,128,.35)", color: "#6b7280", borderRadius: 6, padding: "3px 12px", fontSize: 12, cursor: "default", flex: "none" },
        headRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 },
        muted: { color: "#9ca3af", fontSize: 12 },
        err: { color: "#f87171", fontSize: 12 },
      };
      
      
      const lamp = (p) => {
        const status = (p && p.status) || (p && p.hasUpdate ? "update" : "latest");
        const bg = status === "update" ? "#eab308" : status === "latest" ? "#34d399" : "#ef4444";
        const title =
          status === "update"
            ? t("settings.hasUpdate")
            : status === "latest"
              ? t("settings.upToDate")
              : status === "rollback"
                ? t("settings.rollbackState")
                : t("settings.errorState");
        return el("span", { style: { ...st.dot, background: bg }, title });
      };

      
      const CloudDownIcon = () =>
        el("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", style: { verticalAlign: "-2px", marginRight: 4, flex: "none" } },
          el("path", { d: "M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25" }),
          el("line", { x1: "12", y1: "11", x2: "12", y2: "21" }),
          el("polyline", { points: "9 18 12 21 15 18" }));

      const updBtn = (disabled, onClick, label, showIcon) =>
        el("button", { style: disabled ? st.btnUpdDisabled : st.btnUpd, disabled: !!disabled, onClick: onClick },
          showIcon ? CloudDownIcon() : null,
          label);

      const coreBusy = updating === "main" || queuedNames.includes("@deepseek-ai/dsh");
      const coreRow = core
        ? el("div", { style: st.row },
            lamp(core),
            el("span", { style: st.name }, desktop ? "@deepseek-ai/dsh（桌面端）" : "@deepseek-ai/dsh"),
            el("span", { style: st.vers }, (core.installed || "?") + " → " + (core.latest || "?")),
            core.hasUpdate ? updBtn(false, runMainUpdate, t("settings.desktopOpenUpdate"), !desktop)
              : (desktop ? updBtn(false, openDesktopUpdate, t("settings.desktopOpenUpdate"), true) : null),
            desktop ? null : (mainRollbackTarget() ? updBtn(busy || !!updating, runMainRollback, t("settings.rollback"), false) : null))
        : el("div", { style: st.muted }, t("settings.updating"));

      const desktopInfo = desktop
        ? el("div", { style: { ...st.muted, marginTop: 4, display: "flex", flexDirection: "column", gap: 2 } },
            el("div", null, t("settings.desktopRuntimeHint")),
            el("div", null, t("settings.desktopChannel", { channel: desktopChannel }) + (desktopFeed ? " · " + t("settings.desktopFeed", { feed: desktopFeed }) : "")),
            core && core.runtime && core.runtime.electron
              ? el("div", null, "Electron " + String(core.runtime.electron) + (core.runtime.appRoot ? " · " + String(core.runtime.appRoot) : ""))
              : null)
        : null;

      const pluginRows = plugs && plugs.plugins
        ? plugs.plugins.map((p) => {
            const pBusy = updating === p.name || queuedNames.includes(p.name);
            const pRb = pluginBackupFor(p);
            return el("div", { key: p.name, style: st.row },
              lamp(p),
              el("span", { style: st.name, title: p.dir || "" }, p.name),
              el("span", { style: { ...st.vers, color: p.latest ? undefined : "#f87171" } }, p.latest
                ? (p.installed || "?") + " → " + p.latest + (p.source === "github" || p.source === "both" ? "  [GH" + (p.source === "both" ? "/npm]" : "]") : "")
                : (p.error || "获取失败")),
              p.hasUpdate ? updBtn(pBusy, () => runPluginUpdate(p.name), pBusy ? (updating === p.name ? t("settings.updatingShort") : t("settings.queuedBtn")) : t("plugin.update"), !pBusy) : null,
              pRb ? updBtn(busy || !!updating, () => runPluginRollback(p), t("settings.rollback"), false) : null,
              updBtn(busy || !!updating, () => setExcluded(p.name, true), t("plugin.exclude"), false));
          })
        : [];

      const excludedRows = plugs && plugs.excluded && plugs.excluded.length > 0
        ? plugs.excluded.map((p) =>
            el("div", { key: p.name, style: st.row },
              el("span", { style: st.name, title: p.dir || "" }, p.name),
              el("span", { style: st.vers }, (p.installed || "?") + (p.latest ? " → " + p.latest : "")),
              el("span", { style: { flex: 1 } }),
              updBtn(busy || !!updating, () => setExcluded(p.name, false), t("plugin.restore"), false)))
        : [];

      
      const toggleSwitch = (label, on, onClick) =>
        el("div", { style: st.row },
          el("span", { style: st.name }, label),
          el("span", { className: "dsh-toggle" + (on ? " on" : ""), onClick: onClick, title: on ? t("settings.on") : t("settings.off") }));

      
      
      
      const notifyOn = !!(
        settings
          ? settings.notifyEnabled !== false && !(settings.suppressUpToDate || settings.suppressPluginBanner)
          : true
      );
      const floatingOn = settings ? settings.floatingEnabled !== false : true;
      const allowPreOn = settings ? settings.allowPrerelease === true : false;
      const toggles = [
        toggleSwitch(t("settings.floating"), floatingOn, () => saveSetting({ floatingEnabled: !floatingOn })),
        toggleSwitch(t("settings.notify"), notifyOn, () => {
          if (notifyOn) saveSetting({ notifyEnabled: false });
          else saveSetting({ notifyEnabled: true, suppressUpToDate: false, suppressPluginBanner: false });
        }),
        desktop
          ? null
          : toggleSwitch(t("settings.allowPre"), allowPreOn, () => saveSetting({ allowPrerelease: !allowPreOn })),
      ];
      const allowPreHint = desktop
        ? el("div", { className: "dsh140-mut", style: { width: "100%" } }, t("settings.desktopHintAllowPre"))
        : el("div", { className: "dsh140-mut", style: { width: "100%" } }, t("settings.allowPreHint"));

      const srcOptions = [
        { value: "github", label: t("settings.sourceGithub") },
        { value: "npm", label: t("settings.sourceNpm") },
        { value: "smart", label: t("settings.sourceSmart") },
      ];
      
      const sourceRow = desktop
        ? el("div", { className: "dsh140-mut" }, t("settings.desktopPluginSourceHint"))
        : el("div", { style: { ...st.row, flexWrap: "wrap" } },
            el("span", { style: st.name }, t("settings.downloadSource")),
            el("select", {
              value: (settings && settings.downloadSource) || "github",
              onChange: (e) => saveSetting({ downloadSource: e.target.value }),
              style: { background: "transparent", border: "1px solid rgba(128,128,128,.5)", borderRadius: 6, padding: "3px 8px", fontSize: 12, color: "inherit" },
            },
              srcOptions.map((o) => el("option", { key: o.value, value: o.value }, o.label))),
            el("div", { className: "dsh140-mut", style: { width: "100%" } }, t("settings.downloadSourceHint")));

      const coreHead = el("div", { style: st.headRow },
        el("span", { style: { fontWeight: 600 } }, t("settings.core")),
        el("span", { style: { flex: 1 } }),
        el("button", { style: st.btn, onClick: refreshCore, disabled: !!updating }, t("settings.refresh")));
      const updatableCount = plugs && plugs.plugins ? plugs.plugins.filter((p) => p.hasUpdate).length : 0;
      const plugsHead = el("div", { style: st.headRow },
        el("span", { style: { fontWeight: 600 } }, t("settings.plugins") + (plugs && plugs.plugins ? "（" + plugs.plugins.length + "）" : "")),
        el("span", { style: { flex: 1 } }),
        updatableCount > 0 ? el("button", { style: st.btnUpd, onClick: runUpdateAll, disabled: !!updating }, CloudDownIcon(), t("plugin.updateAll")) : null,
        el("button", { style: st.btn, onClick: refreshPlugs, disabled: !!updating }, t("settings.refresh")));

      const profileLinkerHint = plugs && plugs.runtime && plugs.runtime.profileLinker === "isolated"
        ? el("div", { className: "dsh140-mut", style: { paddingBottom: 2 } }, t("settings.profileLinkerHint"))
        : null;

      const serverUpdating =
        plugs && plugs.updating && plugs.updating.stale !== true && plugs.updating.name ? plugs.updating : null;
      const activeUpdating = updating || (sharedUp ? sharedUp.name : null) || (serverUpdating ? serverUpdating.name : null);
      const mainUpdating = activeUpdating === "@deepseek-ai/dsh"; 
      const retryingText = runRetry
        ? t("plugin.retrying", { attempt: runRetry.attempt, max: runRetry.maxAttempts }) +
          (runRetry.busy ? " " + t("plugin.busyRetry") : "")
        : null;
      const msgBox = results.length > 0 || updating || sharedBusy || activeUpdating
        ? el("div", { style: { marginTop: 4, border: activeUpdating ? "1px solid rgba(79,140,255,.45)" : "1px solid rgba(128,128,128,.25)", borderRadius: 6, padding: "8px 10px", background: activeUpdating ? "rgba(79,140,255,.07)" : "transparent", display: "flex", flexDirection: "column", gap: 2 } },
            activeUpdating
              ? el("div", { style: { color: "#4f8cff", fontSize: 12, fontWeight: 600 } },
                  t("plugin.updating", { name: activeUpdating }) +
                  (total > 1 ? "（" + results.length + "/" + total + "）" : "") +
                  (queuedCount > 0 ? " " + t("settings.queued", { n: queuedCount }) : ""))
              : null,
            retryingText
              ? el("div", { style: { color: "#f59e0b", fontSize: 12 } }, retryingText)
              : null,
            mainUpdating && progress && progress.percent !== null && progress.percent !== undefined
              ? el("div", { className: "dsh140-progress", style: { width: "100%" } },
                  el("div", { className: "dsh140-progress-fill", style: { width: Math.max(2, Math.min(100, progress.percent)) + "%" } }))
              : null,
            mainUpdating && progress
              ? el("div", { className: "dsh140-progress-text" },
                  String(progress.label || "更新中…") +
                    (progress.percent !== null && progress.percent !== undefined ? " " + progress.percent + "%" : "") +
                    (progress.detail ? " · " + progress.detail : ""))
              : null,
            results.map((r) =>
              el("div", { key: r.name + ":" + r.text, style: { color: r.ok ? "#34d399" : "#f87171", fontSize: 12 } },
                (r.ok ? "✓ " : "✗ ") + r.name + "：" + r.text)))
        : null;

      return el("div", { style: st.card },
        el("div", { style: st.box }, coreHead, coreRow, desktopInfo),
        el("div", { style: st.box }, plugsHead, profileLinkerHint, el("div", { style: st.list }, pluginRows.length ? pluginRows : el("div", { style: st.muted }, t("settings.updating")))),
        excludedRows.length ? el("div", { style: st.box }, el("div", { style: st.h }, t("plugin.excludedTitle")), el("div", { style: st.list }, excludedRows)) : null,
        msgBox,
        el("div", { style: st.box },
          el("div", { style: st.h }, t("settings.controls")),
          toggles,
          allowPreHint,
          sourceRow,
          desktop
            ? el("div", { style: { ...st.muted, paddingTop: 2 } }, t("settings.desktopRestartGuide"))
            : el("div", { style: st.row },
                el("span", { style: st.name }, t("settings.restartService")),
                el("button", { className: "dsh140-btn", onClick: runRestartService, disabled: busy, style: st.btnUpd }, t("settings.restartService"))),
          restartMsg
            ? el("div", { style: { color: restartMsg.ok ? "#34d399" : "#f87171", fontSize: 12 } }, (restartMsg.ok ? "✓ " : "✗ ") + restartMsg.text)
            : null,
          err ? el("div", { style: st.err }, "错误：" + err) : null),
        el("div", { style: st.box },
          el("div", { style: st.h }, t("settings.backupSection")),
          backupCfg
            ? el("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
                el("div", { style: st.row },
                  el("span", { style: st.name }, t("settings.backupFolder")),
                  el("span", { className: "dsh140-mono", style: { fontSize: 11, wordBreak: "break-all" } }, String(backupCfg.backupRoot || ""))),
                el("div", { className: "dsh140-mut" }, t("settings.backupFolderHint")),
                el("div", { style: st.row },
                  el("input", { style: { flex: 1, minWidth: 0, background: "transparent", border: "1px solid rgba(128,128,128,.4)", borderRadius: 6, padding: "4px 8px", fontSize: 12, color: "inherit" }, value: backupPath, onChange: (e) => setBackupPath(e.target.value), onKeyDown: (e) => { if (e.key === "Enter") saveBackupRoot(); }, placeholder: String(backupCfg.backupRoot || "") }),
                  el("button", { className: "dsh140-btn", onClick: browseBackupRoot, disabled: backupBusy }, backupBusy ? t("settings.updatingShort") : t("settings.backupBrowse")),
                  el("button", { className: "dsh140-btn", onClick: openBackupFolder, disabled: backupBusy }, t("settings.backupOpen"))),
                el("div", { style: st.row },
                  el("span", { className: "dsh140-mut" }, t("settings.backupCounts", { main: backupCfg.mainCount || 0, plugin: backupCfg.pluginCount || 0 })),
                  el("span", { style: { flex: 1 } }),
                  el("button", { className: "dsh140-btn", onClick: clearBackups, disabled: backupBusy, style: { borderColor: "rgba(248,113,113,.5)", color: "#f87171" } }, t("settings.clearBackups"))))
            : el("div", { style: st.muted }, t("settings.updating"))));
    }

    
    function startBannerDrag(el, e) {
      const startX = e.clientX;
      const startY = e.clientY;
      const r = el.getBoundingClientRect();
      const origLeft = r.left;
      const origTop = r.top;
      const onMove = (ev) => {
        el.style.left = Math.max(0, origLeft + (ev.clientX - startX)) + "px";
        el.style.top = Math.max(0, origTop + (ev.clientY - startY)) + "px";
        el.style.transform = "none";
        ev.preventDefault();
      };
      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
      e.preventDefault();
    }

    function onBannerMouseDown(e) {
      const banner = e.target && e.target.closest ? e.target.closest(".dsh-update-banner, .dsh-plugin-banner") : null;
      if (!banner) return;
      if (e.target.closest && e.target.closest("button, a, input, textarea, .dsh-plugin-list, .dsh-plugin-results")) return;
      startBannerDrag(banner, e);
    }

    function apply(ctx) {
      ctx.effect(() => {
        if (typeof document === "undefined") return;
        document.addEventListener("mousedown", onBannerMouseDown);
        return () => document.removeEventListener("mousedown", onBannerMouseDown);
      });
      ctx.inject(["slots", "locale"], (scope) => {
        const locale = ctx.get("locale");
        if (locale !== undefined) {
          ctx.effect(
            () => locale.register(NS, { zh: ZH, en: EN }),
            "dsh-update-checker: dictionaries"
          );
        }
        
        
        const sectionT = locale !== undefined ? locale.bind(NS) : fallbackT;
        
        const optsMain = { name: "shell.overlay", id: "dsh-update-checker", order: 1000 };
        if (locale !== undefined) optsMain.locale = NS;
        scope.slots.inject("shell.overlay", () =>
          scope.slots.register(optsMain, UpdateBanner)
        );
        
        const optsPlugin = { name: "shell.overlay", id: "dsh-update-checker-plugins", order: 1001 };
        if (locale !== undefined) optsPlugin.locale = NS;
        scope.slots.inject("shell.overlay", () =>
          scope.slots.register(optsPlugin, PluginBanner)
        );
        
        const optsSection = { name: "settings.section", id: "dsh-update-checker", order: 40, label: () => sectionT("settings.label") };
        if (locale !== undefined) optsSection.locale = NS;
        scope.slots.inject("settings.section", () =>
          scope.slots.register(optsSection, SettingsSection)
        );
      });
    }
    exports.apply = apply;
    exports.inject = ["slots"];
    return module.exports;
  },
});
