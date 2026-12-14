'use strict';
// 生成 src/web/pack-floors.js：卡包在困难 / 极限镜牢（15 牢）能出现的楼层，来自 limbus-kb/卡包表.csv
// 用法：node tools/gen-pack-floors.cjs
const fs = require('fs'), path = require('path');
const KB = path.resolve(__dirname, '..', '..', 'limbus-kb', '卡包表.csv');
const parseRow = l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim());
const rows = fs.readFileSync(KB, 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1).map(parseRow);
const out = {};
for (const r of rows) {
  const name = (r[0] || '').replace(/\s+/g, ''); const cell = r.slice(3).filter(x => /^\d+F|^-$/.test(x)); const hard = cell.length > 1 ? cell[1] : cell[0];
  if (!name || hard === undefined) continue;
  const nums = [...hard.matchAll(/(\d+)F/g)].map(m => +m[1]);
  out[name] = nums.length ? [Math.min(...nums), Math.max(...nums)] : [];
}
// R54：卡包表.csv 缺“自黎明后贯穿而来”这一行，楼层按 overlay-knowledge（5–10层）补上
if (!out['自黎明后贯穿而来']) out['自黎明后贯穿而来'] = [5, 10];
fs.writeFileSync(path.join(__dirname, '..', 'src', 'web', 'pack-floors.js'),
  '// 自动生成（tools/gen-pack-floors.cjs）：15 牢里每个卡包能出现的楼层 [最低, 最高]，[] 表示不出现\nwindow.MD_PACK_FLOORS = ' + JSON.stringify(out) + ';\n');
console.log('卡包楼层：' + Object.keys(out).length + ' 个');
