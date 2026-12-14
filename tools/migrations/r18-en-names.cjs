'use strict';
// R18：卡包目标和收集核对里还有英文饰品名 → 换成零协会中文名；修正体检复刻烧伤专属列表
const fs = require('fs'), path = require('path');
const { KB } = require('../lib.cjs');
const { read, write, WEB } = require('../datafile.cjs');
const kb = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const norm = s => String(s).toLowerCase().replace(/[’‘]/g, "'").trim();
const cnOf = new Map(kb.gifts.filter(g => g.en).map(g => [norm(g.en), g.cn]));

// 1. overlay-knowledge.js 的卡包资料：值恰好是英文饰品名的字符串 → 中文名
const know = read('overlay-knowledge.js'); let n = 0;
const fix = v => {
  if (typeof v === 'string') { const cn = cnOf.get(norm(v)); if (cn) { n++; return cn; } return v; }
  if (Array.isArray(v)) return v.map(fix);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]));
  return v;
};
know.data.packs = fix(know.data.packs); write('overlay-knowledge.js', know);

// 2. overlay.js：收集核对里的两组英文名
const OJS = path.join(WEB, 'overlay.js'); let js = fs.readFileSync(OJS, 'utf8');
const swaps = [
  // 体检复刻的 4 件烧伤专属（原来误放了破裂饰品“荆棘战斗靴”）
  ["['Combustion Gloves','Spiked Combat Boots','Re-ignition Plug','Embers']", "['试验提取：红艳煞','点火手套','重燃火花塞','余火']"],
  ["['Baekja Water Dropper','Flagroot Cane Sword','Crushed Wooden Manacle','Unadorned Sword-guard']", "['白瓷砚滴','菖蒲剑','粉碎的木制刑具','无纹的刀镡']"],
  ["add('The Book of the Homeland Swordplay'", "add('本国剑谱'"],
];
for (const [a, b] of swaps) { if (js.includes(a)) { js = js.split(a).join(b); n++; } }
fs.writeFileSync(OJS, js, 'utf8');
console.log(`英文名改中文 ${n} 处`);
