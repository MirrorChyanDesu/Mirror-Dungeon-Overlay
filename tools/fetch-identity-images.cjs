'use strict';
// 下载推荐人格的头像（wiki.gg 的 “<人格> <罪人> Profile.png”）到 src/web/assets/wiki/ids/，生成 src/web/identity-images.js
// 人格名单在 src/web/team-lineups.js 里（字段 wiki）。用法：node tools/fetch-identity-images.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const { SRC } = require('./lib.cjs');
const WEB = path.join(SRC, 'web'), OUT = path.join(WEB, 'assets', 'wiki', 'ids');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; personal-wiki-reader/1.0)' };
const API = 'https://limbuscompany.wiki.gg/api.php?format=json&formatversion=2&action=query&';
// wiki 有频率限制：每次请求间隔 0.4 秒，429 时等一会儿重试
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = async url => { for (let i = 0; i < 5; i++) { await wait(400); const r = await fetch(url, { headers: UA }); if (r.status === 429) { await wait(4000 * (i + 1)); continue; } if (!r.ok) throw Error(r.status + ' ' + url); return r; } throw Error('429 重试仍失败 ' + url); };
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(WEB, 'team-lineups.js'), 'utf8'), ctx); vm.runInContext(fs.readFileSync(path.join(WEB, 'solo-teams.js'), 'utf8'), ctx); // R24：五个单通队伍
vm.runInContext(fs.readFileSync(path.join(WEB, 'support-ids.js'), 'utf8'), ctx); // R26：关键支援
vm.runInContext(fs.readFileSync(path.join(WEB, 'backup-passives.js'), 'utf8'), ctx); // R55：作者后台被动
vm.runInContext(fs.readFileSync(path.join(WEB, 'custom-guide-data.js'), 'utf8'), ctx); // R75：自己做攻略要全部人格
const titles = [...new Set([...(ctx.window.MD_CG_IDS || []).map(x => x[2]),...Object.values(ctx.window.MD_BACKUP_PASSIVES || {}).flat().flatMap(r => r[1]).filter(x => x[0]).map(x => ({ wiki: x[0] })), ...Object.values(ctx.window.MD_SUPPORT_IDS || {}).flat().map(x => ({ wiki: x[0] })), ...Object.values(ctx.window.MD_TEAM_LINEUPS).flatMap(t => Object.values(t.ids || {})).map(m => m.wiki)].filter(Boolean).map(x => x.wiki || x))];
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
const slug = s => norm(s).slice(0, 60);
// R76：人格表英文名和 wiki 页面名差空格时，用 fetch-cg-wiki.cjs 查到的真页面名
const ALIAS_FILE = path.join(WEB, '..', '..', '..', 'limbus-kb', 'raw', 'wiki-cg', 'identity-titles.json');
const ALIAS = fs.existsSync(ALIAS_FILE) ? JSON.parse(fs.readFileSync(ALIAS_FILE, 'utf8')) : {};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const map = {}, failed = [];
  for (const title of titles) {
    try {
      const pre = `assets/wiki/ids/${slug(title)}.png`; if (fs.existsSync(path.join(WEB, pre))) { map[title] = './' + pre; continue; } // 已下载过就不再请求
      const j = await (await get(API + 'prop=images&imlimit=500&redirects=1&titles=' + encodeURIComponent(ALIAS[title] || title))).json();
      const files = (j.query.pages[0].images || []).map(i => i.title);
      const want = norm(title);
      const file = files.find(f => /Profile\.png$/i.test(f) && norm(f.replace(/^File:/, '').replace(/ Profile\.png$/i, '')) === want)
        || files.find(f => /Profile\.png$/i.test(f) && norm(f).includes(want));
      if (!file) throw Error('没找到头像文件');
      const info = await (await get(API + 'prop=imageinfo&iiprop=url&titles=' + encodeURIComponent(file))).json();
      const url = info.query.pages[0].imageinfo?.[0]?.url; if (!url) throw Error('没有图片地址 ' + file);
      const rel = `assets/wiki/ids/${slug(title)}.png`, dest = path.join(WEB, rel);
      if (!fs.existsSync(dest)) fs.writeFileSync(dest, Buffer.from(await (await get(url)).arrayBuffer()));
      map[title] = './' + rel;
    } catch (e) { failed.push(title + '：' + e.message); }
  }
  // 头像原图较大，统一缩到 120px 高
  const ps = `Add-Type -AssemblyName System.Drawing; Get-ChildItem -LiteralPath '${OUT.replace(/'/g, "''")}' -File | ForEach-Object {
    $img = [System.Drawing.Image]::FromFile($_.FullName); $h = $img.Height; $w = $img.Width
    if ($h -le 130) { $img.Dispose(); return }
    $nh = 120; $nw = [int]($w * $nh / $h); $bmp = New-Object System.Drawing.Bitmap $nw, $nh; $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($img, 0, 0, $nw, $nh); $g.Dispose(); $img.Dispose()
    $tmp = $_.FullName + '.tmp'; $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose(); Move-Item -Force -LiteralPath $tmp -Destination $_.FullName }`;
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'inherit' });
  fs.writeFileSync(path.join(WEB, 'identity-images.js'), `// 自动生成：node tools/fetch-identity-images.cjs。人格头像来自 limbuscompany.wiki.gg，版权归 Project Moon。\nwindow.MD_IDENTITY_IMG = ${JSON.stringify(map, null, 1)};\n`, 'utf8');
  console.log(`人格头像 ${Object.keys(map).length} / ${titles.length}`);
  if (failed.length) console.log('失败：\n  ' + failed.join('\n  '));
})();
