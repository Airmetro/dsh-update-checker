import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { buildWorkerSpawn, buildHiddenStartProcess, psQuotedArgument } from "../lib/index.js";

const isWin = process.platform === "win32";

async function waitForFile(file, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (existsSync(file)) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
}

test("issue #42: worker 从含空格的 profile 路径真的能启动（主路径：直接 spawn node）", async (t) => {
  const base = await mkdtemp(join(tmpdir(), "duc-space-"));
  const spacedDir = join(base, "Users", "John Smith", ".dsh", "profiles", "web", "node_modules", "dsh-update-checker", "scripts");
  const marker = join(base, "worker-started.txt");
  const script = join(spacedDir, "main-update-worker.mjs");
  try {
    await mkdir(spacedDir, { recursive: true });
    await writeFile(
      script,
      `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(marker)}, "pid=" + process.pid + " argv=" + JSON.stringify(process.argv.slice(2)));\n`,
      "utf8"
    );
    const spec = buildWorkerSpawn(process.platform, process.execPath, script);
    assert.equal(spec.file, process.execPath, "主路径不再经 PowerShell");
    assert.deepEqual(spec.args, [script]);
    const child = spawn(spec.file, spec.args, { stdio: "ignore", windowsHide: true, detached: spec.detached });
    child.unref();
    const started = await waitForFile(marker);
    assert.equal(started, true, "worker 必须真的启动（旧实现在含空格路径下写出 MODULE_NOT_FOUND 且静默失败）");
    const content = await readFile(marker, "utf8");
    assert.match(content, /^pid=\d+/);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test("issue #42: PowerShell 兜底命令给脚本路径加了引号（空格不会拆参数）", () => {
  const spaced = "C:\\Users\\John Smith\\.dsh\\profiles\\web\\node_modules\\dsh-update-checker\\scripts\\main-update-worker.mjs";
  const cmd = buildHiddenStartProcess("C:\\Program Files\\nodejs\\node.exe", [spaced]);
  assert.match(cmd, /Start-Process -WindowStyle Hidden/);
  assert.ok(cmd.includes(`'"${spaced}"'`), cmd);
  assert.equal(psQuotedArgument(spaced), `'"${spaced}"'`);
});

test("issue #42: 兜底命令本身可被 PowerShell 执行（含空格与中文路径，走 -Command 与生产一致）", { skip: !isWin }, async () => {
  const base = await mkdtemp(join(tmpdir(), "duc-psq-"));
  const marker = join(base, "probe.txt");
  const spaced = join(base, "draft  paper 中文", "probe.mjs");
  try {
    await mkdir(join(base, "draft  paper 中文"), { recursive: true });
    await writeFile(spaced, `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(marker)}, "ok");\n`, "utf8");
    const inner = buildHiddenStartProcess(process.execPath, [spaced]);
    const ps = spawn(
      "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", inner],
      { stdio: "ignore", windowsHide: true }
    );
    await new Promise((r) => ps.on("exit", r));
    assert.equal(await waitForFile(marker, 20000), true, `兜底启动命令必须真的跑起来（脚本：${spaced}）`);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test("issue #42: 宿主不再用 stdio:ignore 吞掉 worker 的 stderr（源码断言）", async () => {
  const source = await readFile(new URL("../lib/index.js", import.meta.url), "utf8");
  assert.match(source, /dsh-update-checker-worker\.err\.log/);
  assert.match(source, /main-update-worker-exit/);
  assert.match(source, /E_WORKER_START/);
  assert.match(source, /WORKER_START_GRACE_MS/);
});

test("issue #42: worker 一启动就写进度（宿主据此判断它真的接管了）", async () => {
  const worker = await readFile(new URL("./main-update-worker.mjs", import.meta.url), "utf8");
  const startAt = worker.indexOf("main-update-worker-start");
  const writeAt = worker.indexOf('phase: "start"', startAt);
  assert.ok(startAt > 0 && writeAt > startAt, "worker-start 之后立即写一条 start 进度");
  const info = await stat(new URL("./main-update-worker.mjs", import.meta.url));
  assert.ok(info.size > 0);
});
