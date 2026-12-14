'use strict';
// R38：生成一键更新用的文件（放进 dist/web，和网页版一起推到 gh-pages）
//   dist/web/desktop/manifest.json：版本号、Electron 版本、更新说明、src 里每个文件的 SHA256 和大小
//   dist/web/desktop/<非 web 文件>：main.cjs、preload.cjs、package.json 等（web/ 下的文件网页版本来就有，直接用根目录的）
// 发布后要在 gh-pages 那次提交上打标签 desktop-<版本>，jsDelivr 镜像按标签取文件
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), OUT = path.join(ROOT, 'dist', 'web', 'desktop');
const pkg = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'));
const exe = path.join(ROOT, 'runtime', 'MirrorDungeonOverlay.exe');
const electron = execFileSync(exe, ['-e', 'process.stdout.write(process.versions.electron)'], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' }).trim();
const notesFile = path.join(ROOT, 'dist', '发布文案', `5-更新说明-${pkg.publicVersion}.txt`);
const notes = fs.existsSync(notesFile) ? fs.readFileSync(notesFile, 'utf8').split(/\r?\n/).filter(l => /^\d+\./.test(l)).map(l => l.replace(/^\d+\.\s*/, '')) : [];
const files = {};
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { const b = fs.readFileSync(p); files[path.relative(SRC, p).split(path.sep).join('/')] = [crypto.createHash('sha256').update(b).digest('hex'), b.length]; } } })(SRC);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const f of Object.keys(files).filter(f => !f.startsWith('web/'))) { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.copyFileSync(path.join(SRC, f), path.join(OUT, f)); }
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ version: pkg.publicVersion, electron, notes, files }));
console.log(`更新文件：版本 ${pkg.publicVersion}，Electron ${electron}，${Object.keys(files).length} 个文件`);
