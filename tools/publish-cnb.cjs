// 把安装包传到 CNB 国内下载镜像（https://cnb.cool/MouranKK/Mirror-Dungeon-Overlay/-/releases）。
// 用法：node tools/publish-cnb.cjs [版本号]   （默认用 src/package.json 的 publicVersion）
// 令牌：项目上一层文件夹里的 token.txt（CNB 访问令牌，权限 repo-code / repo-release 读写）。不要提交到 git。
// 每传 5% 显示一次进度。同名附件会覆盖。
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.join(__dirname, '..');
const ver = process.argv[2] || require(path.join(ROOT, 'src', 'package.json')).publicVersion;
const zip = path.join(ROOT, '..', '镜牢指挥条_最新版', `镜牢指挥条_${ver}.zip`);
const notesPath = path.join(ROOT, 'dist', '发布文案', `5-更新说明-${ver}.txt`);
const TOKEN_FILE = process.env.CNB_TOKEN_FILE || path.join(ROOT, '..', 'token.txt');
const REPO = '/MouranKK/Mirror-Dungeon-Overlay';

const token = fs.readFileSync(TOKEN_FILE, 'utf8').replace(/^\uFEFF/, '').trim();
const H = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.cnb.api+json', 'Content-Type': 'application/json' };
const hide = s => String(s).split(token).join('***');

async function api(method, p, body) {
  const r = await fetch('https://api.cnb.cool' + REPO + p, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${p} -> ${r.status} ${t.slice(0, 500)}`);
  return t ? JSON.parse(t) : {};
}

function put(url, file, size) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request({ method: 'PUT', hostname: u.hostname, path: u.pathname + u.search,
      headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': size } }, res => {
      let t = ''; res.on('data', d => t += d); res.on('end', () => res.statusCode < 300 ? resolve() : reject(new Error('上传失败 ' + res.statusCode + ' ' + t.slice(0, 300))));
    });
    req.on('error', reject);
    let sent = 0, next = 5; const t0 = Date.now();
    const rs = fs.createReadStream(file, { highWaterMark: 256 * 1024 });
    rs.on('data', chunk => {
      sent += chunk.length;
      const pct = Math.floor(sent / size * 100);
      if (pct >= next) {
        const sec = (Date.now() - t0) / 1000, kbs = sent / 1024 / Math.max(sec, 1);
        const left = Math.round((size - sent) / 1024 / Math.max(kbs, 1) / 60);
        console.log(`已传 ${pct}%（${(sent / 1048576).toFixed(0)}MB / ${(size / 1048576).toFixed(0)}MB，${kbs.toFixed(0)} KB/s，约剩 ${left} 分钟）`);
        next = pct - pct % 5 + 5;
      }
    });
    rs.pipe(req);
  });
}

(async () => {
  if (!fs.existsSync(zip)) throw new Error('找不到安装包：' + zip + '（先 npm run package）');
  const notes = fs.existsSync(notesPath) ? fs.readFileSync(notesPath, 'utf8').replace(/^\uFEFF/, '') : `镜牢指挥条 ${ver}`;
  let rel = (await api('GET', '/-/releases')).find(x => x.tag_name === ver);
  if (!rel) rel = await api('POST', '/-/releases', { tag_name: ver, name: ver, body: notes, target_commitish: 'main' });
  console.log('CNB 发布页', ver, '已就绪');
  const name = `MirrorDungeonOverlay-${ver}.zip`;
  const size = fs.statSync(zip).size;
  const up = await api('POST', `/-/releases/${rel.id}/asset-upload-url`, { asset_name: name, size, overwrite: true });
  await put(up.upload_url, zip, size);
  if (up.verify_url) {
    const v = await fetch(up.verify_url, { method: 'POST', headers: H });
    if (!v.ok) throw new Error('确认上传失败 ' + v.status);
  }
  console.log(`完成：https://cnb.cool${REPO}/-/releases/download/${ver}/${name}`);
})().catch(e => { console.error(hide(e.message)); process.exit(1); });
