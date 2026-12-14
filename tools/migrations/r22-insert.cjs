'use strict';
// R22：把 R22 代码块插到 overlay.js 初始化之前；加载 adversities.js；追加样式
// 用法：node tools/migrations/r22-insert.cjs <r22-block.js>
const fs = require('fs'), path = require('path');
const { WEB } = require('../datafile.cjs');
const OJS = path.join(WEB, 'overlay.js'); let s = fs.readFileSync(OJS, 'utf8');
const CR = s.includes('\r\n'); s = s.replace(/\r\n/g, '\n');
if (!s.includes('===== R22')) {
  const b = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n');
  const m = '// R14 initialization.';
  if (s.split(m).length !== 2) throw Error('找不到初始化标记');
  s = s.replace(m, b + m);
  fs.writeFileSync(OJS, CR ? s.replace(/\n/g, '\r\n') : s);
}
const HTML = path.join(WEB, 'overlay.html'); let h = fs.readFileSync(HTML, 'utf8');
if (!h.includes('adversities.js')) h = h.replace('<script src="./overlay.js?v=R18"></script>', '<script src="./adversities.js?v=R22"></script>\n<script src="./overlay.js?v=R22"></script>').replace('overlay.css?v=R18', 'overlay.css?v=R22');
fs.writeFileSync(HTML, h);
const CSS = path.join(WEB, 'overlay.css'); let css = fs.readFileSync(CSS, 'utf8');
if (!css.includes('/* R22 */')) css += `
/* R22 */
.r22tile{flex-direction:row!important;align-items:center;gap:2px;background:#15253a;border:1px solid #2c4560;border-radius:6px;padding:1px 2px;min-width:0}
.r22tile .r13tile{flex-direction:row!important;align-items:center;justify-content:flex-start;text-align:left;gap:5px;padding:1px!important;flex:1;min-width:0;width:auto!important;font-size:12px}
.r22tile .r13tile img,.r22tile .r13Missing,.r14page .r22tile .r13Missing{width:30px!important;height:30px!important;margin:0!important}
.r13tile span.r22txt{display:flex!important;flex-direction:column;min-width:0;line-height:1.2;-webkit-line-clamp:unset}
.r22txt b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r22txt small{font-size:10px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r22tile .r16info{font-size:10px;padding:0 3px;align-self:center}
.r14page .r13tiles,.r14page .r14giftgrid,.r14page .r16checkgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:3px}
.r14page .r13rankgrid .r13tiles{grid-template-columns:1fr}
.r20floorshop h3{margin:3px 0 2px}
.r22recipe{display:flex;flex-direction:column;gap:2px;margin:2px 0}
.r22ing{display:flex;align-items:center;gap:6px;text-align:left;background:#15253a;border:1px solid #2c4560;border-radius:6px;padding:2px 4px}
.r22ing img,.r22ing .r13Missing{width:30px;height:30px;object-fit:contain}
.r22ing span{display:flex;flex-direction:column;line-height:1.25}.r22ing small{font-size:11px;color:#c3d1e1}.r22ing small.r21src{color:#9fd0a8}
.r22newrun{font-size:12px;padding:1px 8px;background:#4d3420;border:1px solid #c58a4a;color:#ffe0b8;border-radius:6px}
.r22adv{display:flex;flex-direction:column;gap:3px}
.r22advhead{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}.r22advhead small{color:#c3d1e1;font-size:11px}
.r22advrow{display:flex;gap:6px;align-items:flex-start;padding:3px 5px;border-radius:6px;border:1px solid #2c4560;background:#15253a;cursor:pointer}
.r22advrow span{display:flex;flex-direction:column;line-height:1.3}.r22advrow b{font-size:12px}.r22advrow i{font-style:normal;font-weight:400;font-size:11px}
.r22advrow small{font-size:11px;color:#b9c9d6}.r22advrow small.why{color:#e8dcc0}
.r22advrow.adv-ok{border-color:#5f9a6e}.r22advrow.adv-ok i{color:#9fe0ad}
.r22advrow.adv-maybe{border-color:#9a8a55}.r22advrow.adv-maybe i{color:#ead59a}
.r22advrow.adv-avoid{border-color:#a05a55}.r22advrow.adv-avoid i{color:#f0a49c}
#r22team{display:none;font-size:12px!important;width:auto!important;max-width:120px;padding:0 7px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600!important}
body.r22run #r22team{display:block}
body.r22run:not(.r22teamOpen) #team{display:none}
body.r22run .toolbar #settings{margin-left:auto}
#r22strip,#r22unstrip{display:none}
html.mdStrip body{overflow:hidden}
html.mdStrip #summary,html.mdStrip #sheet,html.mdStrip #reference,html.mdStrip #extras,html.mdStrip .foot,html.mdStrip #phases,html.mdStrip #team,html.mdStrip #r22team,html.mdStrip #settings{display:none!important}
html.mdStrip .toolbar{-webkit-app-region:drag;height:40px;box-sizing:border-box;border-bottom:0}
html.mdStrip .toolbar button,html.mdStrip .toolbar select{-webkit-app-region:no-drag}
html.mdStrip #r22strip{display:flex;flex:1;min-width:0;align-items:center;gap:5px;font-size:13px;color:#f3e3c0}
#r22strip img{width:26px;height:26px;object-fit:contain;flex-shrink:0}
#r22strip b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.r22stripgift{display:flex;align-items:center;gap:3px;min-width:0;color:#9fd0a8}.r22stripgift small{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.mdStrip #r22unstrip{display:block}
`;
fs.writeFileSync(CSS, css);
console.log('R22 已插入');
