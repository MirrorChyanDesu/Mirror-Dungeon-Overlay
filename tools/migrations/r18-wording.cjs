'use strict';
// R18 一次性迁移：把黑话、字幕错字、会误解的说法改成直白的话（可重复运行）
const fs = require('fs'), path = require('path');
const { WEB } = require('../datafile.cjs');
const FIXES = [
  // [文件, 旧, 新]
  ['burn-lineups.js', '3+3 走 5 亡命徒', '3+3 只能吃到亡命之徒的 5 人档'],
  ['burn-lineups.js', '走 8 亡命徒时可考虑琥珀色的黄昏', '凑满 8 名弹药人格（亡命之徒最高档）时可考虑琥珀色的黄昏'],
  ['burn-lineups.js', '拇指辛替换黎明辛，走 8 亡命徒。', '拇指辛替换黎明辛，凑满 8 名弹药人格吃亡命之徒最高档。'],
  ['burn-lineups.js', '按本攻略版本走 5 亡命徒。', '按本攻略版本只吃亡命之徒 5 人档。'],
  ['overlay.js', "'八亡命徒路线，", "'亡命之徒 8 人档路线，"],
  ['video-guides.js', '20区可能拿开心小金', '20区的奇迹复刻可能拿快乐的毛绒玩偶'],
  ['video-guides.js', '作者对开心小金与部分呼吸组件有积极评价', '作者对快乐的毛绒玩偶与部分呼吸组件有积极评价'],
  ['video-guides.js', '不要盲目全程纯P', '不要全程开自动（P 键胜率模式）'],
  ['video-guides.js', '不能盲纯P', '不能开自动（P 键胜率模式）硬打'],
  ['video-guides.js', '打完可在网站导出通关清单，不必重新跟完整视频。', '打完记下阵容和饰品，作为下次更高制约的参考。'],
  ['video-guides.js', '白色领巾开局给20层不等于', '白色领巾开局给20层胜机不等于'],
  ['video-guides.js', '第1层 · 经济与冰足迹前置', '第1层 · 经济与霜冻足迹前置'],
  ['video-guides.js', '早期可获取冰足迹材料', '早期可获取霜冻足迹材料'],
  ['video-guides.js', '也有内鬼代价', '也有“内鬼”副作用（会干扰我方）'],
  ['video-guides.js', '部分“内鬼效果”对组队影响没那', '部分“内鬼”副作用对组队影响没那'],
];
let n = 0;
for (const [f, from, to] of FIXES) {
  const file = path.join(WEB, f); let s = fs.readFileSync(file, 'utf8');
  if (!s.includes(from)) { if (!s.includes(to)) console.log('没找到：', f, from); continue; }
  s = s.split(from).join(to); fs.writeFileSync(file, s, 'utf8'); n++;
}
console.log(`措辞修正 ${n} 处`);
