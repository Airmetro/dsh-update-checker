import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const PS1_NATIVE = "D:\\AI办公\\dsh-update-checker-180\\scripts\\restart-watchdog.ps1";
const PS_EXE = "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe";
const source = readFileSync(new URL("./restart-watchdog.ps1", import.meta.url), "utf8");

function extractFunction(text, name) {
  const start = text.indexOf(`function ${name}`);
  assert.ok(start >= 0, `function ${name} exists`);
  const end = text.indexOf("\nfunction ", start);
  return end > start ? text.slice(start, end) : text.slice(start);
}

function psRun(body, files = {}) {
  const dir = mkdtempSync(join(tmpdir(), "duc-ps-"));
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content, "utf8");
    const file = join(dir, "probe.ps1");
    writeFileSync(file, body, "utf8");
    const res = spawnSync(PS_EXE, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", file], {
      encoding: "utf8",
      timeout: 120000,
    });
    return { status: res.status, stdout: String(res.stdout || ""), stderr: String(res.stderr || "") };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function argListScript(fn, json) {
  return {
    body: [
      "function W([string]$m) { }",
      fn,
      "$json = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot 'args.json'))",
      "$list = @(Get-NodeArgList $json)",
      "Write-Output ('COUNT=' + $list.Count)",
      "foreach ($a in $list) { Write-Output ('ARG=' + $a) }",
    ].join("\r\n"),
    files: { "args.json": JSON.stringify(json) },
  };
}

test("issue #47: 旧的 @($json | ConvertFrom-Json) 把 4 个参数塌缩成 1 个（本测试固定该事实）", () => {
  const out = psRun(
    [
      "$json = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot 'args.json'))",
      "$old = @($json | ConvertFrom-Json)",
      "Write-Output ('OLD=' + $old.Count)",
    ].join("\r\n"),
    { "args.json": JSON.stringify(["C:\\path with space\\bin.js", "web", "--port", "3080"]) }
  );
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /OLD=1/, out.stdout);
});

test("issue #47: Get-NodeArgList 还原独立参数，含空格路径不被截断", () => {
  const fn = extractFunction(source, "Get-NodeArgList");
  const spec = argListScript(fn, ["C:\\path with space\\bin.js", "web", "--no-open", "--port", "3080"]);
  const out = psRun(spec.body, spec.files);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /COUNT=5/, out.stdout);
  assert.match(out.stdout, /ARG=C:\\path with space\\bin\.js/, out.stdout);
  assert.match(out.stdout, /ARG=web/);
  assert.match(out.stdout, /ARG=--no-open/);
  assert.match(out.stdout, /ARG=3080/);
});

test("issue #47: 单个塌缩字符串按空白拆分，而不是留下一个假参数", () => {
  const fn = extractFunction(source, "Get-NodeArgList");
  const spec = argListScript(fn, ["web --no-open --port 3080"]);
  const out = psRun(spec.body, spec.files);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /COUNT=4/, out.stdout);
});

test("issue #47: 空值与非 JSON 输入返回空数组而不是抛错", () => {
  const fn = extractFunction(source, "Get-NodeArgList");
  const body = [
    "function W([string]$m) { }",
    fn,
    "$a = @(Get-NodeArgList '')",
    "$b = @(Get-NodeArgList 'not json')",
    "$c = @(Get-NodeArgList ([System.IO.File]::ReadAllText((Join-Path $PSScriptRoot 'one.json'))))",
    "Write-Output ('A=' + $a.Count + ' B=' + $b.Count + ' C=' + $c.Count + ' C0=' + $c[0])",
  ].join("\r\n");
  const out = psRun(body, { "one.json": JSON.stringify(["solo"]) });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /A=0 B=0 C=1 C0=solo/, out.stdout);
});

test("issue #47: 脚本里已不存在数组套数组的写法，且改用 Get-NodeArgList", () => {
  assert.equal(/@\(\s*\$nodeArgsJson\s*\|\s*ConvertFrom-Json\s*\)/.test(source), false);
  assert.match(source, /Get-NodeArgList/);
  assert.match(source, /node args unusable/);
});

test("issue #47: 参数在杀进程之前校验（无可用命令时拒绝杀服务）", () => {
  const planAt = source.indexOf("node args unusable");
  const killAt = source.indexOf("killed PID");
  assert.ok(planAt > 0, "存在杀进程前的参数校验");
  assert.ok(killAt > 0, "存在杀进程步骤");
  assert.ok(planAt < killAt, "参数校验必须排在杀进程之前");
  assert.match(source, /refusing to kill the running service/);
});

test("issue #47: watchdog 脚本通过 PowerShell 语法解析", () => {
  const body = [
    "$target = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot 'target.txt'))",
    "$t = $null",
    "$e = $null",
    "[void][System.Management.Automation.Language.Parser]::ParseFile($target, [ref]$t, [ref]$e)",
    "if ($e.Count -gt 0) { $e | ForEach-Object { Write-Output ('ERR ' + $_.Message) } } else { Write-Output 'OK' }",
  ].join("\r\n");
  const out = psRun(body, { "target.txt": PS1_NATIVE });
  assert.match(out.stdout, /OK/, out.stdout + out.stderr);
});
