'use strict';
// R25：第二批——红神血充环指（组队，数据在 solo-teams.js）接入；烧震 / 呼震按作者路线省流图修正。已改过则跳过。
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', '..', 'src', 'web', 'overlay.js');
let s = fs.readFileSync(file, 'utf8');
if (s.includes('// ===== R25：')) { console.log('R25 已接入，跳过'); process.exit(0); }
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw Error(`期望 ${n} 处，找到 ${c} 处：${a.slice(0, 70)}`); s = s.split(a).join(b); };
// 卡片头像、组队 / 单通标签、下拉分组、阵容方案说明
rep("const pick={burnVideo:['dawnFaust','thumbRodion'],wedgeVideo:['wedgeOutis','dawnGregor'],pinkyVideo:['blade']}[id]||['core'];", "const pick={burnVideo:['dawnFaust','thumbRodion'],wedgeVideo:['wedgeOutis','dawnGregor'],pinkyVideo:['blade']}[id]||window.MD_SOLO_TEAMS?.[id]?.cardIds||['core'];");
rep("const kind=id=>window.MD_SOLO_TEAMS?.[id]?'单通':", "const kind=id=>window.MD_SOLO_TEAMS?.[id]?(window.MD_SOLO_TEAMS[id].kind||'单通'):");
rep("sel.innerHTML=g('组队',['burnVideo','wedgeVideo'])+g('单通 / 伪单通',['pinkyVideo',...Object.keys(window.MD_SOLO_TEAMS||{})]);", "const D=window.MD_SOLO_TEAMS||{},dk=Object.keys(D);sel.innerHTML=g('组队',['burnVideo','wedgeVideo',...dk.filter(k=>D[k].kind==='组队')])+g('单通 / 伪单通',['pinkyVideo',...dk.filter(k=>D[k].kind!=='组队')]);");
rep("r21VariantSelect=()=>SOLO()?'<small class=\"minor\">单通：核心人格1号位单独上场</small>':r24OldVarSel();", "r21VariantSelect=()=>SOLO()?(SOLO().kind==='组队'?'<small class=\"minor\">组队：按下面的阵容编入</small>':'<small class=\"minor\">单通：核心人格1号位单独上场</small>'):r24OldVarSel();");
// 开局卡片排序：组队在前
rep("return `<div class=\"r24teams\" role=\"radiogroup\" aria-label=\"选择队伍\">${TEAM_IDS.map(", "const D=window.MD_SOLO_TEAMS||{},order=[...TEAM_IDS].sort((a,b)=>(kind(a)==='组队'?0:1)-(kind(b)==='组队'?0:1));return `<div class=\"r24teams\" role=\"radiogroup\" aria-label=\"选择队伍\">${order.map(");
// 烧震：第4层憎恶与绝望；2号线放到5–10层
rep("const early=[first,'地狱鸡',flower?'落花':'由子弹画下的句点',flower?'由子弹画下的句点':'2号线'];", "const early=[first,'地狱鸡',flower?'落花':'由子弹画下的句点',flower?'由子弹画下的句点':'憎恶与绝望'];");
rep("   ...(flower?['2号线']:[]),\r\n", "   '2号线',\r\n");
// 呼震：第4层憎恶与绝望
rep("[first,'地狱鸡',flower?'落花':'由子弹画下的句点',flower?'由子弹画下的句点':'2号线','自黎明后贯穿而来','2号线',", "[first,'地狱鸡',flower?'落花':'由子弹画下的句点',flower?'由子弹画下的句点':'憎恶与绝望','自黎明后贯穿而来','2号线',");
// 呼震默认预测：作者本次不特别推荐霜冻路线
rep(":['贵宾卡','锐利的针与线','鬼附鞋'];", ":['贵宾卡','锐利的针与线','可用之处已尽，郁积的憎恶'];");
rep("const r12GiftOptions=['赤红纠缠的蜘蛛巢',", "const r12GiftOptions=['可用之处已尽，郁积的憎恶','赤红纠缠的蜘蛛巢',");
s = s.replace('// R14 initialization.', fs.readFileSync(path.join(__dirname, 'r25-block.js.txt'), 'utf8') + '// R14 initialization.');
fs.writeFileSync(file, s);
console.log('R25 已接入');
