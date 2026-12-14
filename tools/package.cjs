'use strict';
// 打包：生成可以直接发给别人的 Windows 压缩包 + 源码包 + SHA256 校验
// 用法：node tools/package.cjs           先跑语法/名称检查，再打包
//       node tools/package.cjs --no-check
// 输出（用户只看 分享镜牢指挥条_最新版 这一个文件夹，里面只有两样东西）：
//   镜牢指挥条.zip   发给别人的包
//   镜牢指挥条.lnk   双击直接打开最新版（指向 dist/镜牢指挥条/程序/镜牢指挥条.exe，打包时自动更新这个文件夹）
//   源码包、SHA256 校验放在 dist/_build 里，平时看不到
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const lib = require('./lib.cjs');
const { ROOT, SRC, RUNTIME } = lib;

const pkg = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'));
const tag = 'R' + pkg.version.split('.')[1];
// 对外版本号（压缩包、文件夹、使用说明里显示的），内部开发仍用 Rxx
const pub = pkg.publicVersion || tag;
const DIST = path.join(ROOT, 'dist');
const name = `MirrorDungeonOverlay-${tag}-Windows`;
// 压缩包最外层文件夹用中文名，和正在运行的旧版本文件夹（MirrorDungeonOverlay-Rxx-Windows）分开
// 对外不带版本号（用户要求）。临时文件夹放在 dist/_build 里，不碰用户可能正在运行的 dist/镜牢指挥条
const stage = path.join(DIST, '_build', '镜牢指挥条');

if (!process.argv.includes('--no-check')) execFileSync(process.execPath, [path.join(__dirname, 'check.cjs')], { stdio: 'inherit' });

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const { zipFolder } = require('./zip.cjs');
function zip(folder, out) { fs.rmSync(out, { force: true }); zipFolder(folder, out); }

// 1. 组装 Windows 包
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
// 压缩包里只有：使用说明.txt + 「程序」文件夹
const win = path.join(stage, '程序');
fs.cpSync(RUNTIME, win, { recursive: true, filter: s => !s.startsWith(path.join(RUNTIME, 'resources', 'app')) });
fs.cpSync(SRC, path.join(win, 'resources', 'app'), { recursive: true });
fs.cpSync(path.join(ROOT, 'release-extras'), stage, { recursive: true });
// 程序文件名用中文（用户 2026-11-29 要求）；一键更新只换 resources/app，已经在用的玩家 exe 名字不变
const EXE_NAME = '镜牢指挥条.exe';
fs.renameSync(path.join(win, 'MirrorDungeonOverlay.exe'), path.join(win, EXE_NAME));

// 2. 校验文件：exe + 所有程序文件
const appFiles = walk(path.join(win, 'resources', 'app')).filter(f => !/[\\/]assets[\\/]/.test(f));
const sums = [path.join(win, EXE_NAME), ...appFiles].map(f => `${sha(f)}  ${path.relative(stage, f).replace(/\\/g, '/')}`);
// 校验文件放在 dist 里给自己核对，不放进压缩包
fs.writeFileSync(path.join(DIST, '_build', `SHA256SUMS-${tag}.txt`), sums.join('\n') + '\n', 'utf8');

// 3. 压缩
const OUT = path.join(ROOT, '..', '镜牢指挥条_最新版'); fs.mkdirSync(OUT, { recursive: true });
// 文件名带对外版本号（用户要求）；输出文件夹里只留最新的一个压缩包
const winZip = path.join(OUT, `镜牢指挥条_${pub}.zip`);
for (const old of fs.readdirSync(OUT)) if (/^镜牢指挥条.*.zip$/.test(old) && path.join(OUT, old) !== winZip) fs.rmSync(path.join(OUT, old), { force: true });
zip(stage, winZip);
const srcName = `MirrorDungeonOverlay-${tag}-Source`;
const srcStage = path.join(DIST, '_build', srcName);
fs.rmSync(srcStage, { recursive: true, force: true });
fs.cpSync(SRC, srcStage, { recursive: true });
fs.cpSync(path.join(ROOT, 'docs'), path.join(srcStage, 'docs'), { recursive: true });
const srcZip = path.join(DIST, '_build', `${srcName}.zip`);
zip(srcStage, srcZip);

fs.rmSync(path.join(DIST, '镜牢指挥条.zip'), { force: true }); // 旧位置的包，避免两份

// 4. 更新自己用的程序文件夹 + 输出文件夹里的快捷方式
//    程序正开着时不动它（用户规矩：不关用户正在运行的程序），提示关掉后再打包一次
const live = path.join(DIST, '镜牢指挥条');
const exe = path.join(live, '程序', EXE_NAME);
// 命令写进带 BOM 的 UTF-8 .ps1 再运行，中文路径才不会乱码
const ps = cmd => { const f = path.join(DIST, '_build', 'tmp.ps1'); fs.writeFileSync(f, '\ufeff' + cmd, 'utf8');
  try { return execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', f], { encoding: 'utf8' }).trim(); } finally { fs.rmSync(f, { force: true }); } };
const running = ps(`Get-Process MirrorDungeonOverlay, 镜牢指挥条 -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '${live.replace(/'/g, "''")}\*' } | Measure-Object | ForEach-Object Count`) !== '0';
let liveMsg;
if (running) {
  liveMsg = '⚠ 程序正在运行，没有更新 dist/镜牢指挥条。关掉程序后再运行一次 npm run package 即可';
} else {
  fs.rmSync(live, { recursive: true, force: true });
  fs.cpSync(stage, live, { recursive: true });
  liveMsg = '✓ 已更新 dist/镜牢指挥条（双击 分享/镜牢指挥条_最新版 里的快捷方式打开）';
}
const lnk = path.join(OUT, '打开最新版.lnk');
for (const old of [path.join(ROOT, '镜牢指挥条.zip'), path.join(ROOT, '镜牢指挥条.lnk')]) fs.rmSync(old, { force: true }); // 以前放在项目根目录的旧位置
const q = p => "'" + p.replace(/'/g, "''") + "'";
// 2026-12-04：WScript.Shell 在非中文系统区域设置下存不了中文路径，改用 IShellLinkW（Unicode）
const LNK_CS = 'using System;using System.Runtime.InteropServices;using System.Runtime.InteropServices.ComTypes;using System.Text;public static class LnkMaker{[ComImport,Guid("00021401-0000-0000-C000-000000000046")]class ShellLink{}[ComImport,InterfaceType(ComInterfaceType.InterfaceIsIUnknown),Guid("000214F9-0000-0000-C000-000000000046")]interface IShellLinkW{void GetPath([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder f,int c,IntPtr p,int fl);void GetIDList(out IntPtr p);void SetIDList(IntPtr p);void GetDescription([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder s,int c);void SetDescription([MarshalAs(UnmanagedType.LPWStr)]string s);void GetWorkingDirectory([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder s,int c);void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)]string s);void GetArguments([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder s,int c);void SetArguments([MarshalAs(UnmanagedType.LPWStr)]string s);void GetHotkey(out short h);void SetHotkey(short h);void GetShowCmd(out int i);void SetShowCmd(int i);void GetIconLocation([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder s,int c,out int i);void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)]string s,int i);void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)]string s,int r);void Resolve(IntPtr h,int f);void SetPath([MarshalAs(UnmanagedType.LPWStr)]string s);}public static void Make(string lnk,string target,string dir){var l=(IShellLinkW)new ShellLink();l.SetPath(target);l.SetWorkingDirectory(dir);l.SetIconLocation(target,0);((IPersistFile)l).Save(lnk,true);}}';
ps(`Add-Type -TypeDefinition @'
${LNK_CS}
'@
[LnkMaker]::Make(${q(lnk)}, ${q(exe)}, ${q(path.dirname(exe))})`);

const mb = f => (fs.statSync(f).size / 1048576).toFixed(1) + ' MB';
console.log(`✓ 打包完成（对外 ${pub}，内部 ${pkg.version}）\n  ${path.relative(ROOT, winZip)}  ${mb(winZip)}  SHA256 ${sha(winZip).slice(0, 16)}…\n  ${path.relative(ROOT, srcZip)}  ${mb(srcZip)}
${liveMsg}`);
