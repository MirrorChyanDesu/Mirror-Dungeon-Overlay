'use strict';
// R20：按用户试用反馈 + 小指良完整字幕修改（可重复运行）
const fs = require('fs'), path = require('path');
const { read, write, WEB } = require('../datafile.cjs');

// ================= 数据 =================
// 1. 作者署名：“秋听 / 秀听”都是“锈町”的语音识别错误
for (const f of ['video-guides.js', 'team-picks.js', 'overlay-store.js', 'md-r9-guides.js']) {
  const p = path.join(WEB, f); const s = fs.readFileSync(p, 'utf8');
  const t = s.replace(/秋听|秀听/g, '锈町Rusty').replace(/锈町Rusty瓦夜/g, '锈町Rusty 瓦夜');
  if (t !== s) fs.writeFileSync(p, t, 'utf8');
}
const vg = read('video-guides.js');
Object.assign(vg.data.pinkyVideo, {
  caption: '攻略来源：B站UP主 锈町Rusty（小指良伪单通视频）· AI 根据视频字幕总结，细节请对照原视频。',
  sourceLabel: 'B站UP主 锈町Rusty：《15牢最新小指良（蜘蛛巢之刃良秀）单通配队》字幕',
  caution: 'AI 根据视频字幕总结，名称已按零协会译名校正；字幕里的“小质量 / 小脊梁 / 五粮液”等都是“小指良”的识别错误。',
});
write('video-guides.js', vg);

// 2. 小指良每层：按完整字幕修正和补充
const store = read('overlay-store.js'); const P = store.data.pinkyVideo;
const set = (i, o) => { P[i] = { ...P[i], ...o }; };
set(1, { map: '无法去爱的冰封的哀嚎受击时施加大量沉沦，对闪避型的小指良有点受限，但卡包难度低；也可以选下方带经济饰品（如贪婪之锤）的卡包。' });
set(2, { map: '炸鸡对决：白拿两件，保留鸡腿相关。鸡群的激情探戈三个分支：①脏污的针与线（要检定、需有体系饰品）②探戈鸡酱料（稳定拿到）③锐利的针与线（50%）——选稳定的②。' });
set(3, {
  goal: '想做“山茶花、眼镜和送达的信”就走落花拿山茶花枝（之后基本必走无改变者拿眼镜；小指良闪避、启动压力小，这两个包都好打）；否则走由子弹画下的句点拿黑焰烟斗和齿轮碎片。',
  map: '黑焰烟斗无条件给守备两层强壮；齿轮碎片加伤泛用；默示契约更新效果不错，但无体系、难拿。',
  avoid: '作者提醒：齿轮碎片那个事件第一次检定失败，检定的人格会直接阵亡，单通时务必小心。',
});
set(4, {
  gifts: ['灰色星座的加护', '精神屏蔽力场', '可用之处已尽，郁积的憎恶', '未被选中之人'],
  goal: '作者仍建议去憎恶与绝望：必拿灰色星座的加护；盾牌（精神屏蔽力场：修改抗性、给守护）对单通帮助大；翅膀（可用之处已尽，郁积的憎恶）配合后期每回合减理智的苦难能稳定拿强壮；未被选中之人、魔法少女的爱之礼物看到也可以拿。',
  map: '泪锋之剑效果小气，可以当合成材料。',
});
set(5, { gifts: ['枷锁', '节拍器'], map: '2号线：枷锁是独特的生命乘区；节拍器看到也拿。走了落花的话，这几层安排无改变者拿破碎的眼镜（下方可选必有眼镜）。' });
set(6, { map: '作者提醒：霍恩海姆这一战单通不好处理，先拿足续航饰品再去。' });
set(7, { map: '登场专用音响（打击吸血）要充分挨打才有用，闪避型的小指良收益存疑；流血型可以拿血象降临和安息之地合成，但收益不稳定，作者建议拿到音响后只保留散件。' });
set(8, {
  goal: '拿黑色三角帽和精心分类的药材（药材按“连”效果判定，小指良也能吃到）；白色领巾、榜样、身体适应用装置、折断的枪尖用不上。包内5个事件之一会给诅咒饰品空洞的自尊，2个问号节点约 2/5 概率遇到；胜利6场后变成骑士的自尊（移除所有混乱阈值等），作者认为值得专门来。',
  map: '事件检定：赤红纠缠的蜘蛛巢加12点，二技能每枚硬币4点×3＝12点，基本不会失败。空洞的自尊只扣攻击技能的理智，靠闪避和守备能撑过6场。',
});
set(9, {
  packs: ['经验记忆', '肉斩骨断复刻', '20区的奇迹复刻', 'WARP快车谋杀案复刻'],
  gifts: ['白瓷砚滴', '菖蒲剑', '粉碎的木制刑具', '无纹的刀镡', '捕绳'],
  goal: '经验记忆：三件斩击饰品（菖蒲剑、粉碎的木制刑具、无纹的刀镡）、一件呼吸饰品（捕绳）和白瓷砚滴都建议拿，最好从下方可选里拿（无体系饰品不好刷）。白瓷砚滴没有掩护防御也能吃到迅捷和按速度加伤。观测了红色流苏的话这里能合本国剑谱。',
  avoid: '肉斩骨断复刻也可以去：木质酒杯看到必拿（无体系，不强求），陈旧的刀柄给斩击和色欲威力，刀刃的追伤很小气；尽量合本国剑谱。',
});
set(10, {
  goal: '时间杀人时间复刻对小指良收益一般，主要为了紧急授予型搜查官徽章（下方可选，优先级极高；也可以在包内商店非定向刷新找）。开局已观测徽章就不用来。',
  map: 'WARP快车谋杀案复刻：卡包难度很高，可能要用 EGO 清怪；拿生物发电电池和心脏反应模块，血液结晶可对付大量流血的 Boss；不要合四级充能饰品（有阵营要求，触发不了）。',
  shop: ['紧急授予型搜查官徽章看到就买。', '20区的奇迹复刻：快乐的毛绒玩偶推荐从下方可选拿；合不出也要拿巨大的礼物袋（2层守护）。作者提醒这个包也有检定失败直接阵亡的事件。', '再补回血、拼点和攻击加成。'],
});
set(12, { goal: '身负重担者们：燃烧的命运小指良很容易吃满，建议13层及之前打掉。第一个 Boss 终末日历会被敌方烧伤和制约一直磨血，要速战速决。' });
set(13, { goal: '拉·曼却领之主：家人的怨恨是流血型的通用强壮/回血饰品，作者推荐；小指良是闪避型，比较好应对这里的红币，难度相对低。' });
set(14, { goal: '插翅虎：为了指挥官——小指良三技能是暴怒，暴怒共鸣容易凑；作者觉得插翅虎是卡包池里很好打的 Boss，14层去也可以。' });
set(15, { goal: '最后一层打熟悉的软柿子包。仲春夜之梦2的可米的小小礼物是通用加强；小指良能自己解除混乱，所以“内鬼”副作用不那么明显，但仍然有，介意可以不拿。' });
write('overlay-store.js', store);

// ================= overlay.js =================
const OJS = path.join(WEB, 'overlay.js'); let js = fs.readFileSync(OJS, 'utf8');
const CRLF = js.includes('\r\n'); js = js.replace(/\r\n/g, '\n');
const swap = (from, to) => {
  // 已改过就跳过：新文字已存在，且（原文已不在 或 新文字本身就包含原文）
  if (js.includes(to) && (!js.includes(from) || to.includes(from))) return;
  const n = js.split(from).length - 1;
  if (n !== 1) throw Error(`overlay.js：“${from.slice(0, 60)}”出现 ${n} 次，预期 1 次`);
  js = js.replace(from, to);
};
const D = '$';
js = js.replace(/秋听两份字幕整理/g, '锈町Rusty 视频字幕整理').replace(/小指良视频 AI 总结整理（非原稿）/g, 'AI 根据锈町Rusty 视频字幕总结');
js = js.replace(/秋听/g, '锈町Rusty');

// 3. 路线：被手动换掉的预设卡包顺延到后面的楼层；“稳定通关 / 优先饰品成型”真正改路线
swap(`const used=new Set(),out=[];
 for(let f=1;f<=15;f++){const base=STORE[state.team][f]?.packs||[], pool=[...new Set([preferred[f-1],...base].filter(Boolean))]`,
`preferred=r20Goal(preferred);
 const used=new Set(),out=[],carry=[];
 for(let f=1;f<=15;f++){const base=STORE[state.team][f]?.packs||[], pool=[...new Set([...carry,preferred[f-1],...base].filter(Boolean))]`);
swap(`out.push(pick);if(pick)used.add(pick);}
 return out;`,
`out.push(pick);if(pick)used.add(pick);
  // 这一层没走预设包（被手动替换或暂时不能出现）→ 预设包顺延到后面的楼层
  const want=preferred[f-1];if(want&&want!==pick&&!used.has(want)&&!carry.includes(want))carry.push(want);
  const ci=carry.indexOf(pick);if(ci>=0)carry.splice(ci,1);}
 return out;`);
swap(`function r12Plan(){`, `// R20：路线目标。稳定通关＝难包往后、11层起少打高危包、13层起走软柿子；优先饰品成型＝必去专属饰品多的包、11–12层打紫色编码
const R20_HARD_MID=['WARP快车谋杀案复刻','20区的奇迹复刻'];
const R20_SOFT=['插翅虎','仲春夜之梦2','血腥味','精灵童话','永劫的枷锁','去·海·边·激·蟹'];
function r20Goal(plan){plan=[...plan];const stable=state.r12Goal!=='gifts';
 let mid=plan.slice(4,10),late=plan.slice(10,15);
 const tk=mid.indexOf('时间杀人时间复刻');const pinTk=tk===5;
 let core=pinTk?mid.slice(0,5):mid;
 if(stable){core=[...core.filter(n=>!R20_HARD_MID.includes(n)),...core.filter(n=>R20_HARD_MID.includes(n))];
  const keep=late.filter(n=>n!=='紫色编码'&&!R20_SOFT.includes(n)).slice(0,2);
  const soft=[...late.filter(n=>R20_SOFT.includes(n)),...R20_SOFT.filter(n=>!late.includes(n))];
  late=[...new Set([...keep,...soft])].slice(0,5);}
 else{if(!core.includes('自黎明后贯穿而来')&&!(pinTk?[...core,'时间杀人时间复刻']:core).includes('自黎明后贯穿而来')){const i=core.findIndex(n=>R20_HARD_MID.includes(n)||n==='1号线');core[i>=0?i:core.length-1]='自黎明后贯穿而来';}
  const burnLike=state.team!=='wedgeVideo';late=[...new Set(['紫色编码',...(burnLike?['身负重担者们']:[]),...late])].slice(0,5);}
 mid=pinTk?[...core,'时间杀人时间复刻']:core;
 return [...plan.slice(0,4),...mid,...late];}
function r12Plan(){`);

// 4. 初始关键词：商店“本队推荐”里同体系的排前面；开局页给对应提示
swap(`function r13List(cat){`, `function r20KwFirst(list){const k=state.r12Initial;return [...list].sort((a,b)=>Number(b.category===k)-Number(a.category===k))}
function r13List(cat){`);
swap(`const a=list.filter(g=>g.grade===grade).sort((x,y)=>(buyable(x)?0:1)-(buyable(y)?0:1));`,
     `const a=r20KwFirst(list.filter(g=>g.grade===grade)).sort((x,y)=>(buyable(x)?0:1)-(buyable(y)?0:1));`);
swap(`推荐：${D}{b?`, `${D}{r20InitHint()}推荐：${D}{b?`);
swap(`function r12Setup(){`, `function r20InitHint(){const k=state.r12Initial;const t={'呼吸法':'选呼吸开局：开局送的烟斗先别急着用，等拿到雾化吸入器这类能叠呼吸的饰品再拿烟斗。','烧伤':'选烧伤开局：商店“本队推荐”里烧伤饰品会排在前面。','流血':'选流血开局：商店“本队推荐”里流血饰品会排在前面；地狱鸡可定向刷流血找脏污的针与线。','破裂':'选破裂开局：单通通用的选择，商店里破裂饰品排在前面。','震颤':'选震颤开局：商店里震颤饰品排在前面。'}[k];return t?\`<span class="r20hint">\${escapeHTML(t)}</span><br>\`:''}
// R20：小指良开局页的机制、技能替换和 EGO（锈町Rusty 视频字幕）
function r20PinkyNotes(){return \`<details class="r20notes"><summary>机制 / 技能替换 / EGO（点开）</summary><p><b>地魁星刀：</b>每个在场的蜘蛛巢队友在第一场战斗给5层，但每回合最多拿25层，所以第一回合放不出大招；第二回合靠三技能叠层，回合结束一定能到50层。</p><p><b>50层：</b>回合结束追击“空间斩·原”（算三技能，攻击容量5，能吃大衣回血），并移除她唯一的混乱线；下一回合出现强化大招“空间斩·残”。</p><p><b>技能替换：</b>三技能多换。不吃送达的信：015 或 006；要吃满送达的信：105 或 114。单通建议保留一个傲慢技能（二技能），能应对马蒂亚斯这类反击怪。</p><p><b>EGO：</b>3000大世界（同时吃三个体系加成）、五破终末火柴之光（多容量，能吃大衣）；注意“轻蔑”容量是1，吃不到大衣。不带 EGO 也能通关。</p></details>\`}
function r12Setup(){`);
swap(`<p class="minor">${D}{escapeHTML(video().caption||'')}</p>\`:`, `<p class="minor">${D}{escapeHTML(video().caption||'')}</p>${D}{r20PinkyNotes()}\`:`);

// 5. 商店：顶部“本层可能刷到”（当前卡包的专属饰品里本队用得上的 + 本队推荐的通用饰品）
swap(`function r13List(cat){`, `function r20PackGifts(p){const m=window.MD_KB_PACK_GIFTS||{};if(m[p])return m[p];const k=Object.keys(m).find(x=>packKeyNorm(x)===packKeyNorm(p));return k?m[k]:[]}
function r20FloorShop(){if(!state.floor)return '';const p=activePack();const rank=n=>({S:0,A:1,B:2})[teamGrade(n)]??3;
 const ex=r20PackGifts(p).filter(n=>teamGrade(n)&&!got(n)).sort((a,b)=>rank(a)-rank(b));
 const general=r13List('本队推荐').filter(g=>g.grade!=='B'&&r13Availability(g).startsWith('商店')&&!got(g.name)).sort((a,b)=>rank(a.name)-rank(b.name)).map(g=>g.name);
 const list=[...new Set([...ex,...general])].slice(0,8);
 return \`<section class="r20floorshop"><h3>本层可能刷到 <small>\${escapeHTML(p||'')}</small></h3><div class="r13tiles">\${list.map(n=>r13Tile(n,(ex.includes(n)?'本包 · ':'')+(({S:'推荐',A:'实用',B:'普通'})[teamGrade(n)]||''))).join('')||'<small>本层卡包没有本队用得上的专属饰品</small>'}</div></section>\`}
function r13List(cat){`);
swap(`</div><div class="r13rankgrid">`, `</div>${D}{r20FloorShop()}<div class="r13rankgrid">`);
js = js.replace(/<small class="minor">推荐＝视频作者明确说必拿[^<]*<\/small>/, '<small class="minor">AI 根据视频总结</small>');

// 6. 强化顺序移到收集核对，替换“当前待补…；未来目标不算遗漏。”；商店页不再显示
swap(`r13Shop().replace('<button data-r13-page="floor">‹ 本层</button>','')+r17TrialLine()`, `r13Shop().replace('<button data-r13-page="floor">‹ 本层</button>','')`);
js = js.replace(/<p class="minor">\$\{missing\.length\?'当前待补：'\+escapeHTML\(missing\.map\(x=>x\.n\)\.join\('、'\)\):'当前核心目标齐全'\}；未来目标不算遗漏。<\/p>/, () => '${r17TrialLine()}');

// 7. 饰品页上方的路线说明默认折叠，只露一行
swap("return `<div class=\"r16route\"><b>${escapeHTML(advice)}</b><p>${escapeHTML(reason)}</p>",
     "return `<details class=\"r16route\"><summary><b>${escapeHTML(advice)}</b></summary><p>${escapeHTML(reason)}</p>");
js = js.replace("<button data-open=\"bosses\">BOSS攻略</button></details></div>`}", "<button data-open=\"bosses\">BOSS攻略</button></details></details>`}");

// 8. 开局页：“路线目标”选择框放到队伍选择旁边（迷你条不用下拉就能看到），并说明会改什么
// 注意：这里不能用 swap（替换后的文字本来就是原文的一部分，swap 会误判“已改过”而跳过）
js = js.replace("<p>${r12Select('r12Goal',[['stable','稳定通关'],['gifts','优先饰品成型']],state.r12Goal)}</p></div><div class=\"panelCard\"><b>② 星之恩惠",
     "</div><div class=\"panelCard\"><b>② 星之恩惠");
swap("<b>① 阵容</b><p>${r12Select('r12Team',", "<b>① 阵容</b><p class=\"r20goal\">${r12Select('r12Goal',[['stable','稳定通关'],['gifts','优先饰品成型']],state.r12Goal)} <small>${state.r12Goal==='gifts'?'必去专属饰品多的包；11–12层打紫色编码':'难包往后；13层起走软柿子包'}</small></p><p>${r12Select('r12Team',");

fs.writeFileSync(OJS, CRLF ? js.replace(/\n/g, '\r\n') : js, 'utf8');

// ================= 样式 =================
const CSS = path.join(WEB, 'overlay.css'); let css = fs.readFileSync(CSS, 'utf8');
if (!css.includes('.r20floorshop')) css += `
/* R20 */
.r20floorshop{background:#213449;border:1px solid #6a5530;border-radius:5px;padding:3px 4px;margin:2px 0 4px}
.r20floorshop h3{margin:0 0 2px;font-size:13px;color:#efc67e}.r20floorshop h3 small{color:#c3d1e1;font-weight:normal}
.r20floorshop .r13tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:2px}
.r20hint{color:#efc67e}
.r20notes summary,.r16route summary{cursor:pointer}
details.r16route{padding:2px 4px}details.r16route>summary{list-style-position:inside}
`;
fs.writeFileSync(CSS, css, 'utf8');
console.log('R20 反馈修改完成');
