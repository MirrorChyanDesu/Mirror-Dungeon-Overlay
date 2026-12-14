'use strict';
// 生成 src/web/gift-positions.js：饰品“第N顺位人格专属”在 +0 / + / ++ 各自的顺位（来自 limbus-kb/raw/llc/CN 零协会原文）
// 用法：node tools/gen-gift-positions.cjs
const fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..', '..', 'limbus-kb', 'raw', 'llc', 'CN');
const strip = s => String(s || '').replace(/<[^>]+>/g, '');
const out = {};
for (const f of fs.readdirSync(DIR).filter(f => /^EGOgift/i.test(f))) {
  const j = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  for (const g of (j.dataList || [])) {
    const m = strip(g.desc).match(/\[第([^\]]*?)顺位人格专属\]/); if (!m) continue;
    const base = g.name.replace(/\+*$/, ''), lv = (g.name.match(/\+*$/) || [''])[0].length;
    const nums = m[1].split(/[、,，]/).map(x => +x.replace(/[^\d]/g, '')).filter(Boolean);
    (out[base] = out[base] || [null, null, null])[lv] = nums;
  }
}
// 没有强化版本的，沿用上一级
for (const v of Object.values(out)) for (let i = 1; i < 3; i++) if (!v[i]) v[i] = v[i - 1];
fs.writeFileSync(path.join(__dirname, '..', 'src', 'web', 'gift-positions.js'),
  '// 自动生成（tools/gen-gift-positions.cjs）：饰品顺位专属条款 [+0, +, ++] 各自生效的顺位（零协会原文）\nwindow.MD_GIFT_POS = ' + JSON.stringify(out) + ';\n');
console.log('顺位专属饰品：' + Object.keys(out).length + ' 个');
