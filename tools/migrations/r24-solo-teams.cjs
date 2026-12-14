'use strict';
// R24：五个单通队伍接入 overlay.js（数据在 src/web/solo-teams.js）。只改需要分队伍的地方；已改过则跳过。
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', '..', 'src', 'web', 'overlay.js');
let s = fs.readFileSync(file, 'utf8');
if (s.includes('const SOLO=')) { console.log('R24 已接入，跳过'); process.exit(0); }
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw Error(`期望 ${n} 处，找到 ${c} 处：${a.slice(0, 60)}`); s = s.split(a).join(b); };
// 队伍列表、简称、判断
rep("const TEAM_IDS=['burnVideo','wedgeVideo','pinkyVideo'];", "const TEAM_IDS=['burnVideo','wedgeVideo','pinkyVideo',...Object.keys(window.MD_SOLO_TEAMS||{})];");
rep("const TEAM_SHORT={burnVideo:'烧震',wedgeVideo:'楔子呼震',pinkyVideo:'小指良单通'};", "const TEAM_SHORT={burnVideo:'烧震',wedgeVideo:'楔子呼震',pinkyVideo:'小指良单通',...Object.fromEntries(Object.entries(window.MD_SOLO_TEAMS||{}).map(([k,v])=>[k,v.short]))};");
rep("const isPinky=()=>state.team==='pinkyVideo';", "const isPinky=()=>state.team==='pinkyVideo';\r\n// R24：五个单通队伍（solo-teams.js）。SOLO() 返回当前队伍的资料，不是这五队时为 null\r\nconst SOLO=()=>(window.MD_SOLO_TEAMS||{})[state.team]||null;");
rep("teamScore=g=>state.team==='burnVideo'?g.burn:state.team==='pinkyVideo'?(g.pinky??g.burn):g.wedge;", "teamScore=g=>state.team==='burnVideo'?g.burn:state.team==='pinkyVideo'?(g.pinky??g.burn):SOLO()?({S:95,A:80}[(window.MD_TEAM_PICKS?.[state.team]?.S||[]).includes(g.name)?'S':(window.MD_TEAM_PICKS?.[state.team]?.A||[]).includes(g.name)?'A':'']||g.burn||50):g.wedge;");
// 合成目标
rep("isPinky()?['本国剑谱','制式服装-六协会','山茶花、眼镜和送达的信']:", "isPinky()?['本国剑谱','制式服装-六协会','山茶花、眼镜和送达的信']:SOLO()?[...SOLO().fusion]:", 2);
// 商店速看
rep("const targets=burn?R10_PICK.burn:isPinky()?R10_PICK.pinky:R10_PICK.wedge;", "const targets=burn?R10_PICK.burn:isPinky()?R10_PICK.pinky:SOLO()?(window.MD_TEAM_PICKS[state.team].S||[]).slice(0,5):R10_PICK.wedge;");
// 攻略卡片只显示通用
rep("isPinky()?g.team==='pinky':g.team==='wedge'", "isPinky()?g.team==='pinky':SOLO()?false:g.team==='wedge'");
rep("当前 ${state.team==='burnVideo'?'烧震':'楔子呼震'} ·", "当前 ${TEAM_SHORT[state.team]||''} ·");
// 预测默认值和可选列表
rep("const r12Defaults=()=>isPinky()?", "const r12Defaults=()=>SOLO()?[...SOLO().predict.defaults]:isPinky()?");
rep("r12GiftOptions.filter(n=>n===state.r12Prediction[i]", "(SOLO()?SOLO().predict.options:r12GiftOptions).filter(n=>n===state.r12Prediction[i]");
// 路线
rep("const burnLike=state.team!=='wedgeVideo';", "const burnLike=state.team==='burnVideo'||isPinky();");
rep("let preferred=b?oldBurnPlan():isPinky()?pinkyPlan():", "let preferred=b?oldBurnPlan():isPinky()?pinkyPlan():SOLO()?soloPlan():");
rep("if(!b&&!isPinky()&&state.r12Wedge==='six'", "if(!b&&!isPinky()&&!SOLO()&&state.r12Wedge==='six'");
rep("if(!isPinky()){if(!b&&flower&&glasses)", "if(!isPinky()&&!SOLO()){if(!b&&flower&&glasses)");
// 初始关键词
rep("r12Select('r12Initial',(isPinky()?", "r12Select('r12Initial',(SOLO()?SOLO().initial:isPinky()?");
rep("推荐：${b?'震颤或烧伤':isPinky()?", "推荐：${b?'震颤或烧伤':SOLO()?'按本队体系：'+SOLO().initial.join('、'):isPinky()?");
rep("'震颤':'选震颤开局：商店里震颤饰品排在前面。'}", "'震颤':'选震颤开局：商店里震颤饰品排在前面。','充能':'选充能开局：商店里充能饰品排在前面。','沉沦':'选沉沦开局：商店里沉沦饰品排在前面。','斩击':'选斩击开局：商店里斩击饰品排在前面。','打击':'选打击开局：商店里打击饰品排在前面。','突刺':'选突刺开局：商店里突刺饰品排在前面。'}");
// 商店分类
rep("const shopCats=state.team==='wedgeVideo'?", "const shopCats=SOLO()?[...SOLO().keywords,'通用']:state.team==='wedgeVideo'?");
// 收集核对固定清单 / 呼震专属补充
rep("const fixed=isPinky()?", "const fixed=SOLO()?soloChecklist():isPinky()?");
rep("if(!b&&!isPinky()&&plan.includes('血腥味'))", "if(!b&&!isPinky()&&!SOLO()&&plan.includes('血腥味'))");
rep("if(!b&&!isPinky()){add('雾化吸入器'", "if(!b&&!isPinky()&&!SOLO()){add('雾化吸入器'");
rep("${isPinky()?'AI 根据锈町Rusty 视频字幕总结':", "${isPinky()||SOLO()?'AI 根据锈町Rusty 视频截图与字幕总结':");
// 卡包页本层提示（小指良 → 也给单通队）
rep("function r23PinkyMap(){if(!isPinky()||!state.floor)return;", "function r23PinkyMap(){if(!(isPinky()||SOLO())||!state.floor)return;");
// R24 代码块
s = s.replace('// R14 initialization.', fs.readFileSync(path.join(__dirname, 'r24-block.js.txt'), 'utf8') + '// R14 initialization.');
fs.writeFileSync(file, s);
console.log('R24 已接入');
