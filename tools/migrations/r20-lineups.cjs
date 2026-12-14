'use strict';
// R20：开局页最上面显示“推荐人格（带头像）+ 顺位 + 技能替换 / EGO”（数据：team-lineups.js；头像：identity-images.js）
const fs = require('fs'), path = require('path');
const { WEB } = require('../datafile.cjs');
const OJS = path.join(WEB, 'overlay.js'); let js = fs.readFileSync(OJS, 'utf8');
const CRLF = js.includes('\r\n'); js = js.replace(/\r\n/g, '\n');
const swap = (from, to) => {
  // 已改过就跳过：新文字已存在，且（原文已不在 或 新文字本身就包含原文）
  if (js.includes(to) && (!js.includes(from) || to.includes(from))) return;
  const n = js.split(from).length - 1;
  if (n !== 1) throw Error(`overlay.js：“${from.slice(0, 60)}”出现 ${n} 次，预期 1 次`);
  js = js.replace(from, to);
};
swap(`function r12Setup(){`, `function r20Lineup(){const L=(window.MD_TEAM_LINEUPS||{})[state.team];if(!L)return '';const img=w=>(window.MD_IDENTITY_IMG||{})[w]||'';
 const card=m=>\`<div class="r20id" title="\${escapeHTML(m.cn)}">\${img(m.wiki)?\`<img src="\${escapeHTML(img(m.wiki))}" alt="\${escapeHTML(m.cn)}">\`:'<span class="r13Missing">缺图</span>'}<b>\${escapeHTML(m.nick||m.cn.split(' ').pop())}</b>\${m.tag?\`<small>\${escapeHTML(m.tag)}</small>\`:''}</div>\`;
 return \`<div class="r20lineup"><b>推荐人格 <small>按顺位；缺核心人格就不建议玩这队</small></b><div class="r20ids">\${L.members.map(card).join('')}\${(L.alternates||[]).map(card).join('')}</div><p class="minor">\${escapeHTML(L.order)}</p><details><summary>需要哪些人格 / 缺人格怎么办</summary><p>\${escapeHTML(L.need)}</p><p>\${escapeHTML(L.fallback)}</p></details><details><summary>技能替换 / EGO（作者推荐）</summary>\${L.skills.map(([w,t])=>\`<p><b>\${escapeHTML(w)}：</b>\${escapeHTML(t)}</p>\`).join('')}<p><b>EGO</b></p>\${L.ego.map(e=>\`<p>· \${escapeHTML(e)}</p>\`).join('')}</details></div>\`}
function r12Setup(){`);
swap(`['pinkyVideo','小指良 · 伪单通']],state.team)}</p>`, `['pinkyVideo','小指良 · 伪单通']],state.team)}</p>\${r20Lineup()}`);
// 小指良的“机制”说明保留，技能/EGO 已在推荐人格区，不重复
js = js.replace(/<summary>机制 \/ 技能替换 \/ EGO（点开）<\/summary>/, '<summary>小指良机制（点开）</summary>');
js = js.replace(/<p><b>技能替换：<\/b>三技能多换。[^<]*<\/p><p><b>EGO：<\/b>[^<]*<\/p>/, '');
// 小指良原来的“放第1顺位…”一句与推荐人格区重复
js = js.replace('<p><b>蜘蛛巢之刃 良秀（小指良）</b>放第1顺位，其余位置编入蜘蛛巢人格。</p>', '');
fs.writeFileSync(OJS, CRLF ? js.replace(/\n/g, '\r\n') : js, 'utf8');

const HTML = path.join(WEB, 'overlay.html'); let html = fs.readFileSync(HTML, 'utf8');
if (!html.includes('team-lineups.js')) html = html.replace('<script src="./team-picks.js?v=R19"></script>', '<script src="./team-picks.js?v=R19"></script>\n<script src="./team-lineups.js?v=R20"></script>\n<script src="./identity-images.js?v=R20"></script>');
fs.writeFileSync(HTML, html, 'utf8');

const CSS = path.join(WEB, 'overlay.css'); let css = fs.readFileSync(CSS, 'utf8');
if (!css.includes('.r20lineup')) css += `
.r20goal,.r20goal+p{display:inline-block;margin:2px 4px 2px 0!important;vertical-align:middle}
.r20lineup{margin:2px 0}.r20lineup>b small{color:#c3d1e1;font-weight:normal;font-size:11px}
.r20ids{display:flex;gap:3px;overflow-x:auto;padding:2px 0;scrollbar-width:thin}
.r20id{flex:0 0 60px;text-align:center;font-size:11px;line-height:1.2}
.r20id img,.r20id .r13Missing{width:48px;height:48px;object-fit:cover;border-radius:4px;border:1px solid #54728c;display:block;margin:0 auto 1px}
.r20id b{display:block;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.r20id small{display:block;color:#efc67e;font-size:10px}
`;
fs.writeFileSync(CSS, css, 'utf8');
console.log('推荐人格区已加入');
