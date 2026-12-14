'use strict';
// 从资料库(../limbus-kb)生成 src/web/kb-gifts.js：英文名 → 零协会中文名、等级、效果、出处
// 资料库更新后重新运行：node tools/gen-kb-data.cjs
const fs = require('fs'), path = require('path');
const { KB, SRC } = require('./lib.cjs');
const kb = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const info = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'build-info.json'), 'utf8'));
const recipeOf = new Map(kb.recipes.map(r => [r.result, r.cnInputs.join('＋')]));
// 问号事件给的饰品（wiki 卡包页面）：英文名 → [{pack, event, option, check, when, deadly}]
const EVENT_CN = { 'The Chicken Strife': '炸鸡对决', 'Tango of Poultry Passion': '鸡群的激情探戈' };
const enToCn = new Map(kb.gifts.map(g => [g.en, g.cn]));
const eventLabel = e => {
  e = e.replace(/<ref>[\s\S]*?<\/ref>/g, '').trim();
  if (EVENT_CN[e]) return EVENT_CN[e];
  const hard = /Hard Event (\d+)$/i.exec(e); if (hard) return '困难事件 ' + hard[1];
  const m = /^(.*?)\s+Event(?:\s+(\d+))?$/i.exec(e);
  if (!m) return e;
  return m[1].split(/\s*&\s*/).map(x => enToCn.get(x.trim()) || x.trim()).join(' & ') + ' 事件' + (m[2] ? ' ' + m[2] : '');
};
const obtainOf = {};
for (const p of kb.packs) for (const e of p.events || []) if (e.gift) (obtainOf[e.gift] = obtainOf[e.gift] || []).push({ pack: p.cn || p.en, event: eventLabel(e.event), option: e.option, check: e.check.join('+'), when: e.when, deadly: e.deadly });
const gifts = {};
for (const g of kb.gifts) {
  if (!g.en) continue;
  gifts[g.en] = { cn: g.cn, tier: g.tier, keyword: g.keyword, type: g.type, packs: g.packs, recipe: recipeOf.get(g.en) || '', effect: g.effect, img: g.img || '', obtain: obtainOf[g.en] || [] };
}
const out = `// 自动生成，请勿手改。来源：limbus-kb（零协会汉化 + wiki.gg + 灰机wiki），资料库构建于 ${info.builtAt.slice(0, 10)}
// 重新生成：node tools/gen-kb-data.cjs
window.MD_KB_GIFTS = ${JSON.stringify(gifts, null, 1)};
window.MD_KB_PACKS = ${JSON.stringify(Object.fromEntries(kb.packs.filter(p => p.cn && p.img).map(p => [p.cn, p.img])), null, 1)};
// 卡包中文名 → 卡包专属饰品（中文名），给“本层可能刷到”用
window.MD_KB_PACK_GIFTS = ${JSON.stringify(Object.fromEntries(kb.packs.filter(p => p.cn).map(p => [p.cn, [...new Set([
  ...p.uniq.map(en => (kb.gifts.find(g => g.en === en) || {}).cn),
  ...kb.gifts.filter(g => String(g.packs || '').split('；').includes(p.cn)).map(g => g.cn)
].filter(Boolean))]]).filter(([, a]) => a.length)), null, 1)};
window.MD_KB_LOOKUP = (function () {
  const norm = s => String(s || '').toLowerCase().replace(/[’‘\`]/g, "'").replace(/\\s*\\((md|mirror dungeon)\\)\\s*$/i, '').replace(/\\s+/g, ' ').trim();
  const idx = {}; for (const [en, v] of Object.entries(window.MD_KB_GIFTS)) idx[norm(en)] = v;
  return en => idx[norm(en)] || null;
})();
// 中文名 → 英文名（找图片、找效果用）
window.MD_KB_EN = (function () { const m = {}; for (const [en, v] of Object.entries(window.MD_KB_GIFTS)) if (v.cn && !m[v.cn]) m[v.cn] = en; return m; })();
`;
fs.writeFileSync(path.join(SRC, 'web', 'kb-gifts.js'), out, 'utf8');
console.log(`已生成 src/web/kb-gifts.js：${Object.keys(gifts).length} 件饰品`);
