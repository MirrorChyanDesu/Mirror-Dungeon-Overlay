'use strict';
// R21：阵容页的选择框改为“配队方案”，推荐人格头像跟着方案变；新增“玩法”页签；商店“本层可能刷到”拆成本包专属 / 通用推荐
const fs = require('fs'), path = require('path');
const { WEB } = require('../datafile.cjs');
const OJS = path.join(WEB, 'overlay.js'); let js = fs.readFileSync(OJS, 'utf8');
const CRLF = js.includes('\r\n'); js = js.replace(/\r\n/g, '\n');
const swap = (from, to) => {
  if (js.includes(to) && (!js.includes(from) || to.includes(from))) return;
  const n = js.split(from).length - 1;
  if (n !== 1) throw Error(`overlay.js：“${from.slice(0, 60)}”出现 ${n} 次，预期 1 次`);
  js = js.replace(from, to);
};
const D = '$';

// 1. 推荐人格：按配队方案显示
js = js.replace(/function r20Lineup\(\)\{[\s\S]*?\nfunction r12Setup\(\)\{/, () => `function r21VarKey(){return state.team==='burnVideo'?state.burnLineup:state.team==='wedgeVideo'?(state.r12Wedge==='six'?'six':'seven'):(state.r20Pinky==='few'?'few':'full')}
function r21VariantSelect(){if(state.team==='burnVideo')return r12Select('r12Lineup',Object.entries(LINEUPS).map(([k,v])=>[k,v.label]),state.burnLineup);if(state.team==='wedgeVideo')return r12Select('r12Wedge',[['seven','7人 · 3楔子+2黎明+2呼吸'],['six','6人 · 3楔子+LCCB良秀+呼吸+震颤']],state.r12Wedge==='six'?'six':'seven');return r12Select('r20Pinky',[['full','蜘蛛巢人格充足 · 送掉队友'],['few','蜘蛛巢人格不足 · 真单通']],state.r20Pinky==='few'?'few':'full')}
function r20Lineup(){const L=(window.MD_TEAM_LINEUPS||{})[state.team];if(!L)return '';const V=L.variants[r21VarKey()]||Object.values(L.variants)[0];const img=w=>(window.MD_IDENTITY_IMG||{})[w]||'';
 const card=([k,tag])=>{const m=L.ids[k];if(!m)return '';return \`<div class="r20id" title="\${escapeHTML(m.cn)}">\${img(m.wiki)?\`<img src="\${escapeHTML(img(m.wiki))}" alt="\${escapeHTML(m.cn)}">\`:'<span class="r13Missing">缺图</span>'}<b>\${escapeHTML(m.nick||m.cn.split(' ').pop())}</b>\${tag?\`<small>\${escapeHTML(tag)}</small>\`:''}</div>\`};
 const extra=(V.extra||[]).map(t=>\`<div class="r20id r21extra"><span class="r21q">＋</span><b>\${escapeHTML(t)}</b></div>\`).join('');
 return \`<div class="r20lineup"><b>推荐人格 <small>按顺位；缺核心人格就不建议玩这队</small></b><div class="r20ids">\${V.members.map(card).join('')}\${extra}</div><p class="minor">\${escapeHTML(V.order)}</p><details><summary>技能替换 / EGO（作者推荐）</summary>\${L.skills.map(([w,t])=>\`<p><b>\${escapeHTML(w)}：</b>\${escapeHTML(t)}</p>\`).join('')}<p><b>EGO</b></p>\${L.ego.map(e=>\`<p>· \${escapeHTML(e)}</p>\`).join('')}</details></div>\`}
// 玩法页签：这队怎么玩（来自攻略）
function r21Play(){const L=(window.MD_TEAM_LINEUPS||{})[state.team]||{};return \`<div class="panelCard r21play"><b>玩法 · \${escapeHTML(TEAM_SHORT[state.team]||'')}</b>\${L.need?\`<p class="r20hint">\${escapeHTML(L.need)}</p>\`:''}\${(L.play||[]).map(p=>\`<p>· \${escapeHTML(p)}</p>\`).join('')}<p class="minor">攻略来源：B站UP主 锈町Rusty · AI 根据视频总结，细节请对照原视频。</p></div>\`}
function r12Setup(){`);

// 2. 阵容卡片：队伍选择框（顶部已有）换成配队方案；旧的方案选择、成员文字、小指良说明都移走
swap(`<p>${D}{r12Select('r12Team',[['burnVideo','拇指 × 黎明 · 烧震'],['wedgeVideo','楔子 × 黎明 · 呼震'],['pinkyVideo','小指良 · 伪单通']],state.team)}</p>${D}{r20Lineup()}`,
     `<p>${D}{r21VariantSelect()}</p>${D}{r20Lineup()}`);
js = js.replace(/\$\{r20Lineup\(\)\}\$\{b\?`<p>\$\{r12Select\('r12Lineup'[\s\S]*?state\.r12Wedge\)\}<\/p>`\}/, () => "${r20Lineup()}${b?`<label>一号位 ${r12Select('burnLead',lineup().leads.map(x=>[x,x]),burnLead())}</label>`:''}");
// 3. 新的选择框要能保存
swap(`else if(id==='r12Wedge')state.r12Wedge=v;`, `else if(id==='r12Wedge')state.r12Wedge=v;else if(id==='r20Pinky')state.r20Pinky=v;`);
// 4. 开局页签：阵容 → 玩法 → 星光 / 初始 → 预测 → 完整路线
swap(`r15Rail(['阵容','星光 / 初始','预测','完整路线'],cards.map(x=>x.outerHTML));`,
     `r15Rail(['阵容','玩法','星光 / 初始','预测','完整路线'],[cards[0].outerHTML,r21Play(),...cards.slice(1).map(x=>x.outerHTML)]);`);

// 5. 商店“本层可能刷到”：本包专属 和 通用推荐 分开
js = js.replace(/function r20FloorShop\(\)\{[\s\S]*?\n(?=function r13List)/, () => `function r20FloorShop(){if(!state.floor)return '';const p=activePack();const rank=n=>({S:0,A:1,B:2})[teamGrade(n)]??3;const tag=n=>({S:'推荐',A:'实用',B:'普通'})[teamGrade(n)]||'';
 const ex=r20PackGifts(p).filter(n=>teamGrade(n)&&!got(n)).sort((a,b)=>rank(a)-rank(b)).slice(0,6);
 const general=r13List('本队推荐').filter(g=>g.grade!=='B'&&r13Availability(g).startsWith('商店')&&!got(g.name)&&!ex.includes(g.name)).sort((a,b)=>rank(a.name)-rank(b.name)).map(g=>g.name).slice(0,4);
 return \`<section class="r20floorshop"><h3>本层卡包专属 <small>\${escapeHTML(p||'')}</small></h3>\${ex.length?\`<div class="r13tiles">\${ex.map(n=>r13Tile(n,tag(n))).join('')}</div>\`:'<p class="minor">这个卡包没有本队用得上的专属饰品</p>'}\${general.length?\`<h3>通用推荐 <small>不限卡包，任何一层的商店都可能刷到</small></h3><div class="r13tiles">\${general.map(n=>r13Tile(n,tag(n))).join('')}</div>\`:''}</section>\`}
`);
fs.writeFileSync(OJS, CRLF ? js.replace(/\n/g, '\r\n') : js, 'utf8');

const CSS = path.join(WEB, 'overlay.css'); let css = fs.readFileSync(CSS, 'utf8');
if (!css.includes('.r21extra')) css += `
.r21extra .r21q{width:48px;height:48px;display:flex;align-items:center;justify-content:center;border:1px dashed #54728c;border-radius:4px;margin:0 auto 1px;font-size:20px;color:#c3d1e1}
.r21extra b{white-space:normal!important;font-weight:normal;color:#c3d1e1}
.r21play p{margin:3px 0}.r20floorshop h3+.r13tiles+h3{margin-top:4px}
`;
fs.writeFileSync(CSS, css, 'utf8');
console.log('配队方案 / 玩法页签 / 商店拆分 已完成');
