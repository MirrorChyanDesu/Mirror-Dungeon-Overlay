'use strict';
// R78：把 dist/web（网页版 + 一键更新文件）也推到 CNB 的 gh-pages 分支，并打标签 desktop-<对外版本>。
// 国内玩家一键更新先从 CNB 下载：https://cnb.cool/MouranKK/Mirror-Dungeon-Overlay/-/git/raw/<分支或标签>/<路径>
// publish-web.cjs 会自动调用；也可以单独跑：node tools/publish-cnb-web.cjs（要先有 dist/web）
// 令牌：项目上一层文件夹里的 token.txt（不要提交、不要打印）。令牌只通过环境变量交给 git，不出现在命令行参数里。
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ver = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'package.json'), 'utf8')).publicVersion, tag = 'desktop-' + ver;
const TOKEN_FILE = process.env.CNB_TOKEN_FILE || path.join(ROOT, '..', 'token.txt');
const REPO = 'https://cnb.cool/MouranKK/Mirror-Dungeon-Overlay.git';
const token = fs.readFileSync(TOKEN_FILE, 'utf8').replace(/^\uFEFF/, '').trim();
const hide = s => String(s).split(token).join('***');
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_COUNT: '2',
  GIT_CONFIG_KEY_0: 'http.https://cnb.cool/.extraHeader', GIT_CONFIG_VALUE_0: 'Authorization: Basic ' + Buffer.from('cnb:' + token).toString('base64'),
  GIT_CONFIG_KEY_1: 'credential.helper', GIT_CONFIG_VALUE_1: '' };
const WEB = path.join(ROOT, 'dist', 'web');
if (!fs.existsSync(path.join(WEB, 'desktop', 'manifest.json'))) throw new Error('没有 dist/web，先跑 node tools/build-web.cjs');
const tmp = path.join(os.tmpdir(), 'md-cnb-pages');
fs.rmSync(tmp, { recursive: true, force: true }); fs.cpSync(WEB, tmp, { recursive: true });
const git = (...a) => { try { return execFileSync('git', a, { cwd: tmp, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() } catch (e) { throw new Error(hide((e.stderr || '') + e.message)) } };
try {
  git('init', '-q', '-b', 'gh-pages');
  git('remote', 'add', 'origin', REPO);
  // 先取回上一版（只要最新一次），这样只上传变了的文件
  try { git('fetch', '-q', '--depth=1', 'origin', 'gh-pages'); console.log('已取回 CNB 上一版，只传变了的文件'); } catch { console.log('CNB 上还没有 gh-pages，第一次要传全部（约 45MB，慢的话 10 分钟左右）'); }
  git('-c', 'core.autocrlf=false', 'add', '-A');
  git('-c', 'user.name=MouranKK', '-c', 'user.email=MouranKK@users.noreply.cnb.cool', 'commit', '-q', '-m', `网页版（测试版 ${ver}）`);
  console.log('正在推送到 CNB…');
  git('push', '-q', '-f', 'origin', 'HEAD:refs/heads/gh-pages');
  git('tag', '-f', tag);
  git('push', '-q', '-f', 'origin', 'refs/tags/' + tag);
  console.log(`✓ CNB 已推送 gh-pages 和标签 ${tag}（提交 ${git('rev-parse', '--short', 'HEAD')}）`);
} catch (e) { console.error('CNB 推送失败：' + hide(e.message)); process.exitCode = 1; }
finally { fs.rmSync(tmp, { recursive: true, force: true }); }
