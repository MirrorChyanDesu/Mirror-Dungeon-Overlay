'use strict';
// R38e：下载推荐 EGO 的头像（wiki.gg “<页面名> Icon.png”）到 src/web/assets/wiki/ego/，生成 src/web/ego-images.js
// EGO 名单在 src/web/ego-pics.js。用法：node tools/fetch-ego-images.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const { SRC } = require('./lib.cjs');
const WEB = path.join(SRC, 'web'), OUT = path.join(WEB, 'assets', 'wiki', 'ego');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; personal-wiki-reader/1.0)' };
const API = 'https://limbuscompany.wiki.gg/api.php?format=json&formatversion=2&action=query&';
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = async url => { for (let i = 0; i < 5; i++) { await wait(400); const r = await fetch(url, { headers: UA }); if (r.status === 429) { await wait(4000 * (i + 1)); continue; } if (!r.ok) throw Error(r.status + ' ' + url); return r; } throw Error('429 重试仍失败 ' + url); };
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(WEB, 'ego-pics.js'), 'utf8'), ctx);
const titles = [...new Set(Object.values(ctx.window.MD_EGO_PICS).flat().map(x => x[2]))];
const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '').slice(0, 60);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const map = {}, failed = [];
  for (const t of titles) {
    const rel = `assets/wiki/ego/${slug(t)}.png`;
    if (fs.existsSync(path.join(WEB, rel))) { map[t] = './' + rel; continue; }
    try {
      const j = await (await get(API + 'prop=imageinfo&iiprop=url&titles=' + encodeURIComponent('File:' + t + ' Icon.png'))).json();
      const url = j.query.pages[0].imageinfo?.[0]?.url; if (!url) throw Error('wiki 上没有这张图');
      fs.writeFileSync(path.join(WEB, rel), Buffer.from(await (await get(url)).arrayBuffer())); map[t] = './' + rel;
    } catch (e) { failed.push(t + '：' + e.message); }
  }
  fs.writeFileSync(path.join(WEB, 'ego-images.js'), '// 自动生成（tools/fetch-ego-images.cjs）：EGO wiki 页面名 → 本地图片\nwindow.MD_EGO_IMG = ' + JSON.stringify(map, null, 1) + ';\n');
  console.log(`EGO 图片：${Object.keys(map).length} / ${titles.length}`); if (failed.length) console.log('没下到：\n  ' + failed.join('\n  '));
})();
