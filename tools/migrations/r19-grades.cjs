'use strict';
// R19：商店改为“本队推荐”——按各队视频作者的原话分档（team-picks.js），默认直接显示本队有用的饰品，不用先选分类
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
const swapAll = (from, to) => { js = js.split(from).join(to); };

swap(`const r13Cats=['通用','呼吸法','烧伤','震颤','流血','破裂','沉沦','充能','斩击','突刺','打击'];
let r13Cat='通用',r13Page='floor';
const r13Grade={S:'推荐',A:'实用',B:'普通'};
const r13Pool=[...new Map((KNOW.gifts||[]).filter(g=>!g.isStatusNotGift).map(g=>[g.category+'|'+g.name,g])).values()];`,
`const r13Cats=['本队推荐','通用','呼吸法','烧伤','震颤','流血','破裂','沉沦','充能','斩击','突刺','打击'];
let r13Cat='本队推荐',r13Page='floor';
const r13Grade={S:'推荐',A:'实用',B:'普通'};
// R19：分档来自各队视频作者的原话（team-picks.js），不再用 Steam 社区通用榜
const TEAM_PICKS=window.MD_TEAM_PICKS||{};
const r13KbCat=k=>({'呼吸':'呼吸法'})[k]||k||'通用';
const r13Pool=(()=>{const m=new Map((KNOW.gifts||[]).filter(g=>!g.isStatusNotGift).map(g=>[g.name,g]));
 for(const t of Object.values(TEAM_PICKS))for(const n of [...t.S,...t.A])if(!m.has(n)){const en=window.MD_KB_EN?.[n],kb=en&&KB_LOOKUP(en);if(kb)m.set(n,{name:n,english:en,category:r13KbCat(kb.keyword),tier:kb.tier,source:kb.recipe?'固定合成：'+kb.recipe:kb.packs?'卡包：'+kb.packs.replace(/；/g,'、'):'通用饰品：战斗奖励、商店、随机合成都可能出现'})}
 return [...m.values()]})();
function teamGrade(n){const p=TEAM_PICKS[state.team];if(!p)return '';if(p.S.includes(n))return 'S';if(p.A.includes(n))return 'A';const g=r13Pool.find(x=>x.name===n);return g&&p.keywords.includes(g.category)?'B':''}
function r13Tier(g){const en=g.english||window.MD_KB_EN?.[g.name];const t=(en&&KB_LOOKUP(en)?.tier)||g.tier||'';return t?t+'级':''}`);
swap(`function r13List(cat){return r13Pool.filter(g=>g.category===cat)}`,
     `function r13List(cat){const pool=r13Pool.map(g=>({...g,grade:teamGrade(g.name)}));return cat==='本队推荐'?pool.filter(g=>g.grade):pool.filter(g=>g.category===cat)}`);
// 商店页：三档都显示（商店买得到的排前面），每件标等级和“限定/合成”
js = js.replace(/function r13Shop\(\)\{[^\n]*\n/, () =>
`function r13Shop(){const list=r13List(r13Cat);const buyable=g=>r13Availability(g).startsWith('商店');return \`<div class="r13shophead"><button data-r13-page="floor">‹ 本层</button><b>商店 · \${escapeHTML(TEAM_SHORT[state.team]||'')}</b>\${r12Select('r13Cat',r13Cats.map(x=>[x,x]),r13Cat)}</div><div class="r13rankgrid">\${['S','A','B'].map(grade=>{const a=list.filter(g=>g.grade===grade).sort((x,y)=>(buyable(x)?0:1)-(buyable(y)?0:1));return \`<section class="r13rankcol"><h3>\${r13Grade[grade]} <small>\${a.length}</small></h3><div class="r13tiles">\${a.map(g=>r13Tile(g.name,[r13Tier(g),buyable(g)?'':'限定'].filter(Boolean).join(' · '))).join('')||'<small>无</small>'}</div></section>\`}).join('')}</div><small class="minor">推荐＝视频作者明确说必拿；实用＝作者推荐；普通＝符合本队体系、作者没特别提。等级(I–IV)来自 wiki。标“限定”的要在对应卡包里拿或固定合成，点“详情”看出处。</small>\`}
`);
// 切换到商店页 / 换队伍时默认看“本队推荐”
swapAll(`r13Cat=state.team==='wedgeVideo'?'呼吸法':isPinky()?'通用':'烧伤'`, `r13Cat='本队推荐'`);
// 饰品详情：显示本队评级
swap(`实战评级：<b>\${escapeHTML(md.grade||'未评级')}</b>`, `本队评级：<b>\${escapeHTML(({S:'推荐',A:'实用',B:'普通'})[teamGrade(name)]||'作者未提及')}</b>`);
fs.writeFileSync(OJS, CRLF ? js.replace(/\n/g, '\r\n') : js, 'utf8');

const HTML = path.join(WEB, 'overlay.html'); let html = fs.readFileSync(HTML, 'utf8');
if (!html.includes('team-picks.js')) html = html.replace('<script src="./wiki-images.js?v=R19"></script>', '<script src="./wiki-images.js?v=R19"></script>\n<script src="./team-picks.js?v=R19"></script>');
fs.writeFileSync(HTML, html, 'utf8');
console.log('商店分档已改为本队推荐');
