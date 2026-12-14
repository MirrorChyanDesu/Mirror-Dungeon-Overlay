'use strict';
// R38：发布网页版 + 一键更新文件（对外发布时用，发布前要先问用户）
// 1. node tools/build-web.cjs（生成 dist/web 和 dist/web/desktop/manifest.json）
// 2. 把 dist/web 作为单独一次提交强推到 gh-pages
// 3. 在这次提交上打标签 desktop-<对外版本>（jsDelivr 镜像按标签取文件，国内下载靠它）
// 4. 刷新 jsDelivr 上 @gh-pages 的 manifest 缓存，让老版本程序马上看到新版
// 用法：node tools/publish-web.cjs
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'package.json'), 'utf8'));
const ver = pkg.publicVersion, tag = 'desktop-' + ver, REPO = 'https://github.com/MouranKK/Mirror-Dungeon-Overlay.git';
execFileSync(process.execPath, [path.join(__dirname, 'build-web.cjs')], { stdio: 'inherit' });
const tmp = path.join(os.tmpdir(), 'md-gh-pages');
fs.rmSync(tmp, { recursive: true, force: true }); fs.cpSync(path.join(ROOT, 'dist', 'web'), tmp, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: tmp, encoding: 'utf8' }).trim();
git('init', '-q', '-b', 'gh-pages');
git('-c', 'core.autocrlf=false', 'add', '-A');
git('-c', 'user.name=MouranKK', '-c', 'user.email=MouranKK@users.noreply.github.com', 'commit', '-q', '-m', `网页版（测试版 ${ver}）`);
git('remote', 'add', 'origin', REPO);
git('push', '-q', '-f', 'origin', 'gh-pages');
git('tag', '-f', tag);
git('push', '-q', '-f', 'origin', 'refs/tags/' + tag);
console.log(`✓ 已推送 gh-pages 和标签 ${tag}（提交 ${git('rev-parse', '--short', 'HEAD')}）`);
fetch('https://purge.jsdelivr.net/gh/MouranKK/Mirror-Dungeon-Overlay@gh-pages/desktop/manifest.json')
  .then(r => console.log('jsDelivr 刷新：' + r.status)).catch(e => console.log('jsDelivr 刷新失败（几小时内会自己更新）：' + e.message))
  .finally(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    // R78：同时推到 CNB（国内一键更新的第一来源）
    try { execFileSync(process.execPath, [path.join(__dirname, 'publish-cnb-web.cjs')], { stdio: 'inherit' }); }
    catch { console.log('⚠ CNB 没推上去；一键更新会自动改用 GitHub / jsDelivr。可以之后单独跑 node tools/publish-cnb-web.cjs'); }
  });
