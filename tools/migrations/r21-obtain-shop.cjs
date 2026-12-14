'use strict';
// R21：饰品卡片显示等级、属性、获取方式（问号事件 / 本包商店 / 战斗奖励…）；详情加“获取方式”；商店先选关键词再列推荐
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

// 1. 工具函数
swap(`function r13List(cat){`, `// R21：饰品的等级 / 属性 / 获取方式（资料库：wiki 卡包页面的问号事件 + 通用规则）
function r21Kb(n){const en=english(n);return (en&&KB_LOOKUP(en))||null}
function r21Meta(n){const k=r21Kb(n);if(!k)return '';return [k.tier?k.tier+'级':'',k.keyword||'无体系'].filter(Boolean).join(' · ')}
function r21Src(n,p){const k=r21Kb(n);if(!k)return '';const ev=(k.obtain||[]).filter(o=>!p||packKeyNorm(o.pack)===packKeyNorm(p));
 if(ev.length){const o=ev.find(o=>o.when!=='fail')||ev[0];return '问号事件'+(o.check?' · '+o.check+'检定':'')}
 if(k.recipe)return '固定合成';if(p&&r20PackGifts(p).includes(n))return '本包商店 / 通关可选';if(k.type==='通用')return '战斗奖励 / 商店';
 return k.packs?'限定：'+k.packs.split('；')[0]:''}
function r21Tile(n,extra,p){n=canonical(n);const name=escapeHTML(n),pred=state.r12Prediction.includes(n),meta=r21Meta(n),src=r21Src(n,p);return \`<div class="r16tile"><button class="r13tile" data-owned-gift="\${name}" \${pred?'disabled':''} aria-pressed="\${got(n)}" title="\${name} · 点击记录">\${giftImage(n)}<span>\${name}\${got(n)?' ✓':''}</span>\${extra?\`<small>\${escapeHTML(extra)}</small>\`:''}\${meta?\`<small class="r21meta">\${escapeHTML(meta)}</small>\`:''}\${src?\`<small class="r21src">\${escapeHTML(src)}</small>\`:''}</button><button class="r16info" data-item="\${name}" title="效果、来源、配方">详情</button></div>\`}
function r21ObtainCard(n){const k=r21Kb(n);if(!k)return '';
 const rows=(k.obtain||[]).map(o=>\`<p>· <b>\${escapeHTML(o.pack)}</b> 问号事件「\${escapeHTML(o.event)}」选项\${escapeHTML(o.option)}：\${o.check?escapeHTML(o.check)+'检定'+(o.when==='fail'?'失败也能拿到':'成功获得'):'直接获得'}\${o.deadly?'（⚠ 检定失败会让检定的人格阵亡）':''}</p>\`);
 const extra=[];if(k.recipe)extra.push('固定合成：'+k.recipe);
 if(k.type==='通用')extra.push('通用饰品：战斗后的奖励卡、任意商店、随机合成都可能出现');
 else if(k.packs)extra.push('卡包专属（'+k.packs.replace(/；/g,'、')+'）：走到这个卡包的楼层时，商店可能刷到；也可能在卡包下方可选（通关奖励）里；随机合成可能出本层卡包专属');
 return \`<div class="panelCard"><b>获取方式</b>\${rows.join('')}\${extra.map(t=>\`<p>· \${escapeHTML(t)}</p>\`).join('')}<p class="minor">问号事件来自 wiki 卡包页面；其余为 wiki 通用规则和视频作者的说法。</p></div>\`}
// 商店：关键词按钮（先选关键词再列推荐，页面更薄）
function r21Chips(){const ks=[...(TEAM_PICKS[state.team]?.keywords||[]),'通用','本队推荐'];return \`<div class="r21chips">\${ks.map(c=>\`<button data-r21-cat="\${escapeHTML(c)}" class="\${r13Cat===c?'on':''}">\${c==='本队推荐'?'全部推荐':escapeHTML(c)}</button>\`).join('')}</div>\`}
function r13List(cat){`);

// 2. 饰品/路线页的目标饰品、商店“本层”区：用带等级和获取方式的卡片
swap(`targets.map((n,i)=>r13Tile(n,got(n)?'已获得':i===0?'优先':'目标'))`, `targets.map((n,i)=>r21Tile(n,got(n)?'已获得':i===0?'优先':'目标',p))`);
js = js.replace(/(function r20FloorShop\(\)\{[\s\S]*?)ex\.map\(n=>r13Tile\(n,tag\(n\)\)\)/, (m, a) => a + 'ex.map(n=>r21Tile(n,tag(n),p))');
js = js.replace(/(function r20FloorShop\(\)\{[\s\S]*?)general\.map\(n=>r13Tile\(n,tag\(n\)\)\)/, (m, a) => a + 'general.map(n=>r21Tile(n,tag(n),p))');

// 3. 详情：加“获取方式”
swap("html+=`<div class=\"panelCard\"><b>本局记录</b>", "html+=r21ObtainCard(name);html+=`<div class=\"panelCard\"><b>本局记录</b>");

// 4. 商店：默认不选关键词，只显示本层区 + 关键词按钮；选了关键词才出现三档
js = js.replace(/let r13Cat='本队推荐'/, "let r13Cat=''");
js = js.split("r13Cat='本队推荐'").join("r13Cat=''");
swap(`function r13Shop(){`, `function r13Shop(){if(!r13Cat)return \`<div class="r13shophead"><b>商店 · \${escapeHTML(TEAM_SHORT[state.team]||'')}</b></div>\${r20FloorShop()}\${r21Chips()}<p class="minor">点一个关键词，只看这个体系里本队用得上的饰品。</p>\`;`);
swap("</div>${r20FloorShop()}<div class=\"r13rankgrid\">", "</div>${r20FloorShop()}${r21Chips()}<div class=\"r13rankgrid\">");
swap(`r13Cats=['本队推荐',`, `r13Cats=['','本队推荐',`);
swap(`$('sheetBody').addEventListener('click',e=>{const b=e.target.closest('[data-r13-page]');`, `$('sheetBody').addEventListener('click',e=>{const c=e.target.closest('[data-r21-cat]');if(c){r13Cat=r13Cat===c.dataset.r21Cat?'':c.dataset.r21Cat;update();return}});
$('sheetBody').addEventListener('click',e=>{const b=e.target.closest('[data-r13-page]');`);
js = js.split("r13Cats.map(x=>[x,x])").join("r13Cats.map(x=>[x,x||'选择关键词'])");
// 由子弹画下的句点：作者说的“契约（给敌人施加委托目标）”是本包专属的默示契约更新，不是通用的特别合约
js = js.split("'由子弹画下的句点':[['黑焰烟斗','A'],['齿轮碎片','A'],['特别合约','B']]").join("'由子弹画下的句点':[['黑焰烟斗','A'],['齿轮碎片','A'],['默示契约更新','B']]");
fs.writeFileSync(OJS, CRLF ? js.replace(/\n/g, '\r\n') : js, 'utf8');

const CSS = path.join(WEB, 'overlay.css'); let css = fs.readFileSync(CSS, 'utf8');
if (!css.includes('.r21chips')) css += `
.r13tile small.r21meta{color:#c3d1e1;font-size:10px}.r13tile small.r21src{color:#9fd0a8;font-size:10px}
.r21chips{display:flex;gap:3px;flex-wrap:wrap;margin:3px 0}.r21chips button{font-size:12px;padding:2px 8px;min-width:0}
.r21chips button.on{background:#76582f;color:#ffe4b1;border-color:#e5bd76}
`;
fs.writeFileSync(CSS, css, 'utf8');
console.log('饰品获取方式 / 商店关键词 已完成');
