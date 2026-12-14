'use strict';
// 公共工具：路径、同步源码、启动软件、通过调试端口操作界面
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const RUNTIME = path.join(ROOT, 'runtime');
const APP_DIR = path.join(RUNTIME, 'resources', 'app');
const EXE = path.join(RUNTIME, 'MirrorDungeonOverlay.exe');
const DEV_PROFILE = path.join(ROOT, '.dev-profile');
const KB = path.resolve(ROOT, '..', 'limbus-kb');
const DEBUG_PORT = 9333;

function copyDir(from, to) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

/** 把 src/ 同步到 runtime/resources/app（整体替换，删掉的文件也会删掉） */
function sync() {
  if (!fs.existsSync(EXE)) throw Error('找不到运行环境 runtime/MirrorDungeonOverlay.exe');
  copyDir(SRC, APP_DIR);
}

// 只处理从本项目 runtime/ 启动的进程，不碰你平时打开的那份软件
const PS_FILTER = `Get-Process MirrorDungeonOverlay -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith('${RUNTIME.replace(/'/g, "''")}', 'OrdinalIgnoreCase') }`;
const ps = cmd => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { encoding: 'utf8' });
function isRunning() {
  try { return ps(`(${PS_FILTER} | Measure-Object).Count`).trim() !== '0'; } catch { return false; }
}
function stop() {
  try { ps(`${PS_FILTER} | Stop-Process -Force`); } catch {}
  for (let i = 0; i < 20 && isRunning(); i++) execFileSync('powershell.exe', ['-NoProfile', '-Command', 'Start-Sleep -Milliseconds 250']);
}

/** 启动软件。fresh=true 时清空开发用的用户数据，模拟第一次打开 */
function launch({ fresh = false } = {}) {
  if (fresh) fs.rmSync(DEV_PROFILE, { recursive: true, force: true });
  else fs.rmSync(path.join(DEV_PROFILE, 'overlay-startup-errors.log'), { force: true });
  fs.mkdirSync(DEV_PROFILE, { recursive: true });
  const child = spawn(EXE, [`--remote-debugging-port=${DEBUG_PORT}`], {
    detached: true, stdio: 'ignore', env: { ...process.env, MD_OVERLAY_PROFILE: DEV_PROFILE }
  });
  child.unref();
  return child.pid;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** 连接主窗口的调试端口，返回 { eval, screenshot, close } */
async function connect(timeoutMs = 20000) {
  const until = Date.now() + timeoutMs; let page;
  while (Date.now() < until) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      page = list.find(p => p.type === 'page' && p.url.includes('overlay.html'));
      if (page) break;
    } catch {}
    await sleep(400);
  }
  if (!page) throw Error('20 秒内没有连上软件的调试端口（软件可能没启动，或已有一个实例在运行）');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(Error('调试端口连接失败')); });
  let id = 0; const pending = new Map(); const events = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method) events.push(m); };
  const send = (method, params = {}) => new Promise((ok, bad) => { const i = ++id; pending.set(i, m => m.error ? bad(Error(method + ': ' + m.error.message)) : ok(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  return {
    events,
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw Error('页面脚本出错：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async screenshot(file) {
      // 窗口被最小化或挡住时截图可能一直等，10 秒超时
      const r = await Promise.race([send('Page.captureScreenshot', { format: 'png' }), new Promise((_, bad) => setTimeout(() => bad(Error('截图超时（窗口可能被最小化或隐藏）')), 10000))]);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      return file;
    },
    close() { ws.close(); }
  };
}

module.exports = { ROOT, SRC, RUNTIME, APP_DIR, EXE, DEV_PROFILE, KB, DEBUG_PORT, sync, launch, stop, isRunning, connect, sleep };
