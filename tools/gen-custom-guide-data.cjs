'use strict';
// R75：“自己做攻略”用的资料 → src/web/custom-guide-data.js
// 人格：limbus-kb\人格表.csv；卡包：src/web/pack-floors.js。
// 分享码按编号认人格和卡包，所以两张编号表都只在末尾追加，不删、不改顺序（按 wiki 名 / 卡包名对上旧表）。
// 用法：node tools/gen-custom-guide-data.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), WEB = path.join(ROOT, 'src', 'web');
const OUT = path.join(WEB, 'custom-guide-data.js');
const SINNERS = ['李箱', '浮士德', '堂吉诃德', '良秀', '默尔索', '鸿璐', '希斯克利夫', '以实玛利', '罗佳', '辛克莱', '奥提斯', '格里高尔'];
const parse = line => { const out = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
const rows = fs.readFileSync(path.join(ROOT, '..', 'limbus-kb', '人格表.csv'), 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1).map(parse);

let oldIds = [], oldPacks = [], oldEgos = [], oldGifts = [];
if (fs.existsSync(OUT)) { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(OUT, 'utf8'), c); oldIds = c.window.MD_CG_IDS || []; oldPacks = c.window.MD_CG_PACKS || []; oldEgos = c.window.MD_CG_EGOS || []; oldGifts = c.window.MD_CG_GIFTS || []; }

// 人格编号表：[罪人序号 0–11, 中文名, wiki 名]
const ids = oldIds.map(x => [...x]);
const byWiki = new Map(ids.map((x, i) => [x[2], i]));
for (const [, sinnerCn, cn, sinnerEn, idEn] of rows) {
  const s = SINNERS.indexOf(sinnerCn); if (s < 0 || !idEn) continue;
  const wiki = `${idEn} ${sinnerEn}`;
  if (byWiki.has(wiki)) { ids[byWiki.get(wiki)][1] = cn; continue; } // 中文名可以更新，编号不变
  byWiki.set(wiki, ids.length); ids.push([s, cn, wiki]);
}
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WEB, 'pack-floors.js'), 'utf8'), ctx);
const packs = [...oldPacks];
for (const name of Object.keys(ctx.window.MD_PACK_FLOORS)) if (!packs.includes(name)) packs.push(name);

// 卡包专属饰品：limbus-kb\卡包表.csv 的“专属饰品”列（；分隔）
const packGifts = {};
for (const r of fs.readFileSync(path.join(ROOT, '..', 'limbus-kb', '卡包表.csv'), 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1).map(parse)) {
  // R76：卡包表的名字常多空格（“20区的奇迹 复刻”“4号线 - 第3区段”），按去掉空格后对到工具里用的名字
  const g = (r[6] || '').split(/[；;]/).map(s => s.trim()).filter(Boolean); const key = String(r[0] || '').replace(/\s+/g, '');
  const name = packs.find(p => p.replace(/\s+/g, '') === key) || r[0]; if (name && g.length) packGifts[name] = g;
}
// R76：EGO 编号表 [罪人序号, wiki 名]，来自 custom-guide-wiki.js（tools/fetch-cg-wiki.cjs），同样只在末尾追加
const egos = oldEgos.map(x => [...x]);
const WIKI = path.join(WEB, 'custom-guide-wiki.js');
if (fs.existsSync(WIKI)) { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(WIKI, 'utf8'), c);
  for (const e of (c.window.MD_CG_WIKI || {}).egos || []) if (!egos.some(x => x[1] === e.wiki)) egos.push([e.s, e.wiki]); }
// R79：起始饰品 / 开局观测编号表（仅末尾追加，保持分享码稳定性），来自 kb-gifts.js（MD_KB_GIFTS）+ packGifts
const gifts = [...oldGifts];
const seenG = new Set(gifts);
const KB_PATH = path.join(WEB, 'kb-gifts.js');
if (fs.existsSync(KB_PATH)) {
  const kc = { window: {} }; vm.createContext(kc); vm.runInContext(fs.readFileSync(KB_PATH, 'utf8'), kc);
  for (const g of Object.values(kc.window.MD_KB_GIFTS || {})) {
    const cn = g && String(g.cn || '').trim();
    if (cn && !seenG.has(cn)) { seenG.add(cn); gifts.push(cn); }
  }
}
for (const list of Object.values(packGifts)) {
  for (const cn of list) {
    const s = String(cn || '').trim();
    if (s && !seenG.has(s)) { seenG.add(s); gifts.push(s); }
  }
}
fs.writeFileSync(OUT, `// 自动生成：node tools/gen-custom-guide-data.cjs（R75 自己做攻略）。
// 分享码按下面编码表认人格、卡包、EGO 和饰品：只能在末尾追加，不能删、不能改顺序。
window.MD_CG_SINNERS = ${JSON.stringify(SINNERS)};
window.MD_CG_IDS = ${JSON.stringify(ids)};
window.MD_CG_PACKS = ${JSON.stringify(packs)};
window.MD_CG_PACK_GIFTS = ${JSON.stringify(packGifts)};
window.MD_CG_EGOS = ${JSON.stringify(egos)};
window.MD_CG_GIFTS = ${JSON.stringify(gifts)};
`, 'utf8');
console.log(`✓ 人格 ${ids.length}（新增 ${ids.length - oldIds.length}），卡包 ${packs.length}（新增 ${packs.length - oldPacks.length}），EGO ${egos.length}（新增 ${egos.length - oldEgos.length}），饰品 ${gifts.length}（新增 ${gifts.length - oldGifts.length}）`);
