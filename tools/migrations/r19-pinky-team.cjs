'use strict';
// 新增第三支队伍：小指良（蜘蛛巢之刃 良秀）伪单通
// 来源：用户提供的视频 AI 总结（【边狱巴士公式牢】15牢最新小指良…_导出.txt），名称按 limbus-kb 校正。
// 该来源是“AI 总结的自动字幕”，可信度低于原稿；界面里会标明。可重复运行。
const fs = require('fs'), path = require('path');
const { read, write, WEB } = require('../datafile.cjs');
const T = 'pinkyVideo';
const SRC_NOTE = '依据小指良伪单通视频的 AI 总结整理（非原稿），名称已按零协会校正；细节请对照原视频。';

// ---------- 1. 每层商店/目标（界面主要显示这里） ----------
const store = read('overlay-store.js');
store.data[T] = [
  null,
  { packs: ['信仰与侵蚀', '当斩之物', '无法去爱'], gifts: ['血红鬃毛'],
    goal: '信仰与侵蚀拿血红鬃毛（小指良三技能是暴怒，可以触发），但小怪难缠；也可以去当斩之物补斩击饰品。作者不建议专门合霜冻足迹。',
    map: '无法去爱的冰封的哀嚎靠受击施加沉沦，对闪避型的小指良收益打折。',
    shop: ['先买贵宾卡等经济饰品。', '其余 Cost 留给第2层地狱鸡。'],
    avoid: '赤红纠缠的蜘蛛巢一定要开局观测，不要指望在卡包里刷到（三级饰品，不稳定）。' },
  { packs: ['地狱鸡'], gifts: ['火热多汁琵琶腿', '探戈鸡酱料', '脏污的针与线', '锐利的针与线'],
    goal: '离开地狱鸡时必须有火热多汁琵琶腿和探戈鸡酱料（作者：没有鸡酱料可以重开），最好再有脏污的针与线、锐利的针与线。',
    map: '炸鸡对决事件可以白拿两件，建议保留鸡腿肉和激情探戈相关饰品。',
    shop: ['没遇到炸鸡对决：商店定向刷流血找脏污的针与线、定向刷烧伤找鸡腿肉。', '没遇到激情探戈：普通刷新找探戈鸡酱料或锐利的针与线。', '不要无限刷新耗光 Cost。'],
    avoid: '锐利的针与线是无体系三级饰品，拿不到不强求。' },
  { packs: ['落花', '由子弹画下的句点'], gifts: ['山茶花枝', '黑焰烟斗', '齿轮碎片'],
    goal: '想做“山茶花、眼镜和送达的信”就走落花拿山茶花枝（之后基本必走无改变者拿眼镜）；否则走由子弹画下的句点拿黑焰烟斗和齿轮碎片。',
    map: '黑焰烟斗无条件给守备两层强壮，齿轮碎片泛用。',
    shop: ['保留山茶花枝、眼镜等合成材料，不要卖。', '优先买已经能触发的饰品。'],
    avoid: '作者提醒：由子弹画下的句点里的货物事件，第一次检定失败会让检定的人格阵亡，单通时务必小心。' },
  { packs: ['憎恶与绝望', '2号线'], gifts: ['灰色星座的加护', '未被选中之人'],
    goal: '作者仍建议去憎恶与绝望：必拿灰色星座的加护；“盾牌”对单通帮助大（作者说法，请在包内对照）；看到未被选中之人也可以拿。',
    map: '整包质量高，作者不建议跳过。',
    shop: ['补生存饰品。', '为中期的2号线、体检复刻留 Cost。'],
    avoid: '3–4层限定包只有这两层能走，别浪费在用不上的包。' },
  { packs: ['2号线', '教材', '无改变者', 'LCB定期体检复刻'], gifts: ['枷锁'],
    goal: '2号线拿枷锁（独特的生命乘区）。开局没观测到赤红纠缠的蜘蛛巢的话，教材包里能拿到；观测了红领带就不用去教材。',
    map: '走了落花的话，这几层安排无改变者拿破碎的眼镜。',
    shop: ['先买直接提升生存或拼点的饰品。', '合成材料齐了才合。'],
    avoid: '5–10层的顺序可以按实际刷出的卡包互换。' },
  { packs: ['LCB定期体检复刻', '2号线', '深夜清扫复刻'], gifts: ['试验提取：红艳煞', '点火手套', '重燃火花塞', '余火'],
    goal: 'LCB定期体检复刻：4件烧伤专属建议全拿，给小指良补加伤和攻击等级。',
    map: '作者提醒：霍恩海姆这一战单通不好处理，先准备好饰品再去。',
    shop: ['补体检专属。', '充能饰品很多时也可以拿变形提取：AEDD。'],
    avoid: '体检包没出现就先走深夜清扫复刻或2号线。' },
  { packs: ['深夜清扫复刻', 'LCB定期体检复刻', '自黎明后贯穿而来'], gifts: ['影织斗笠', '镌刻的异文', '异文符咒'],
    goal: '深夜清扫复刻必拿影织斗笠：小指良速度快，加伤减伤基本吃满；镌刻的异文、异文符咒也推荐。',
    map: '右胸登场类饰品要充分挨打才划算，闪避型的小指良不一定吃得到。',
    shop: ['影织斗笠没拿到就在商店留意。', '其余 Cost 补拼点和生存。'],
    avoid: '流血相关合成收益不稳定，作者建议只保留速度散件。' },
  { packs: ['自黎明后贯穿而来', '深夜清扫复刻', '经验记忆'], gifts: ['黑色三角帽', '精心分类的药材', '空洞的自尊'],
    goal: '拿黑色三角帽和精心分类的药材（白色领巾等楔子专属用不上）。包内事件可能给诅咒饰品空洞的自尊，胜利6场后变成骑士的自尊，强度非常高，作者认为值得专门来。',
    map: '空洞的自尊只扣攻击技能的理智，小指良靠闪避和守备也能撑过6场。',
    shop: ['骑士的自尊不能在商店刷，只能靠包内事件。', '其余 Cost 补生存。'],
    avoid: '空洞的自尊是事件随机给的，拿不到不要硬刷。' },
  { packs: ['经验记忆', '肉斩骨断复刻', '20区的奇迹复刻', 'WARP快车谋杀案复刻'], gifts: ['白瓷砚滴', '菖蒲剑', '粉碎的木制刑具', '无纹的刀镡'],
    goal: '经验记忆：三件斩击饰品（菖蒲剑、粉碎的木制刑具、无纹的刀镡）和白瓷砚滴都建议拿。开局观测了红色流苏的话，这里就能合本国剑谱。',
    map: '关底 Boss 林庆业是流血系，比较可怕：建议手动操作闪避，速战速决。',
    shop: ['想合本国剑谱：磨损的砥石＋红色流苏＋无纹的刀镡。', '也可以在商店定向刷呼吸饰品。'],
    avoid: '作者提醒：20区的奇迹复刻也有检定失败直接让人格阵亡的事件。' },
  { packs: ['时间杀人时间复刻', '经验记忆', '20区的奇迹复刻', 'WARP快车谋杀案复刻'], gifts: ['紧急授予型搜查官徽章'],
    goal: '时间杀人时间复刻：紧急授予型搜查官徽章优先级极高（作者）。开局已经观测了徽章的话可以不来，改走经验记忆或其他包。',
    map: 'WARP快车谋杀案复刻可拿生物发电电池、心脏反应模块，血液结晶可以对付大量流血的 Boss；不要合四级充能饰品（条件凑不齐）。',
    shop: ['紧急授予型搜查官徽章看到就买。', '再补回血、拼点和攻击加成。'],
    avoid: '进第11层前确认小指良血量和理智，后五层只能从实际出现的长战包里选。' },
  { packs: ['紫色编码', '3号线', '身负重担者们'], gifts: ['量产型K公司安瓿'],
    goal: '紫色编码：量产型K公司安瓿对单通是夯级饰品；卡包难，作者建议只在11–12层选，13层以后打很吃力。',
    map: '3号线的火种也可以这时拿，但不建议13层及以后打。',
    shop: ['优先买回血、理智与拼点保障。'],
    avoid: '隐藏 Boss 节点对单通风险极高，默认绕开。' },
  { packs: ['身负重担者们', '紫色编码', '3号线'], gifts: ['燃烧的命运'],
    goal: '身负重担者们：燃烧的命运小指良很容易吃满，建议13层及之前打掉。第一个 Boss 终末日历会持续磨血，要速战速决。',
    map: '后面的蒸汽运输机和凤老爹没有特别要注意的地方。',
    shop: ['补回血和续航。'],
    avoid: '不要拖到14层以后再打。' },
  { packs: ['拉·曼却领之主', '插翅虎', '仲春夜之梦2'], gifts: ['家人的怨恨'],
    goal: '拉·曼却领之主：家人的怨恨是流血向的回血饰品，作者推荐；闪避型人格比较好应对这里的红币技能。',
    map: '13层起可以开始选熟悉的“软柿子”包求稳。',
    shop: ['补回血、护盾、理智和稳定拼点。'],
    avoid: '不为一件非核心饰品去打不熟悉的高难包。' },
  { packs: ['插翅虎', '拉·曼却领之主', '仲春夜之梦2', '血腥味'], gifts: ['为了指挥官'],
    goal: '插翅虎：为了指挥官，小指良三技能是暴怒，条件容易凑；作者认为插翅虎在卡包池里算好打，14层去也可以。',
    map: '按实际候选选熟悉的低风险包。',
    shop: ['多余 Cost 投入明确生效的强化。'],
    avoid: '最后一层前确认小指良状态。' },
  { packs: ['仲春夜之梦2', '血腥味', '精灵童话', '永劫的枷锁', '去·海·边·激·蟹'], gifts: ['可米的小小礼物'],
    goal: '最后一层打熟悉的软柿子包。仲春夜之梦2的可米的小小礼物是通用加强，“内鬼”副作用对小指良影响不大（她能自己解除混乱）。',
    map: '只从实际出现的候选里选。',
    shop: ['最后商店：卖掉无用残影，买回血和稳定输出。'],
    avoid: '首次通关不需要额外满制约。' },
];
write('overlay-store.js', store);

// ---------- 2. 视频攻略条目（标题、来源说明） ----------
const vg = read('video-guides.js');
vg.data[T] = {
  label: '小指良·伪单通',
  caption: SRC_NOTE,
  team: ['蜘蛛巢之刃 良秀（小指良）', '其余蜘蛛巢人格（开局送掉）'],
  variants: '完整版：小指良＋蜘蛛巢人格，战斗中让队友全部阵亡，只剩小指良触发【撕裂而出之蝶】。缺蜘蛛巢人格时当普通单通，强度明显下降。',
  summary: '核心是开局观测赤红纠缠的蜘蛛巢；队友阵亡后不会复活，小指良独自获得撕裂而出之蝶的增伤、减伤和混乱相关加成。',
  caution: '来源是视频的 AI 总结（自动字幕再总结），部分名称和数值可能不准，已按零协会译名校正。',
  sourceLabel: '用户提供：《15牢最新小指良（蜘蛛巢之刃良秀）单通配队》AI 总结',
  guidelinks: [{ label: '镜牢主题包资料', url: 'https://limbuscompany.wiki.gg/wiki/List_of_Floor_Themes' }],
  packs: {}, floors: []
};
write('video-guides.js', vg);

// ---------- 3. overlay.html：顶部队伍选择 ----------
const HTML = path.join(WEB, 'overlay.html'); let html = fs.readFileSync(HTML, 'utf8');
if (!html.includes('value="pinkyVideo"')) html = html.replace('<option value="wedgeVideo">楔子×黎明·呼震</option>', '<option value="wedgeVideo">楔子×黎明·呼震</option><option value="pinkyVideo">小指良·伪单通</option>');
fs.writeFileSync(HTML, html, 'utf8');

// ---------- 4. overlay.js：把“不是烧震就是楔子”的地方改成三支队伍 ----------
const OJS = path.join(WEB, 'overlay.js'); let js = fs.readFileSync(OJS, 'utf8');
const CRLF = js.includes('\r\n'); js = js.replace(/\r\n/g, '\n'); // 统一换行再匹配，写回时恢复
const swap = (from, to) => {
  // 已改过就跳过：新文字已存在，且（原文已不在 或 新文字本身就包含原文）
  if (js.includes(to) && (!js.includes(from) || to.includes(from))) return;
  const n = js.split(from).length - 1;
  if (n !== 1) throw Error(`overlay.js：“${from.slice(0, 60)}”出现 ${n} 次，预期 1 次`);
  js = js.replace(from, to);
};
const swapAll = (from, to) => { if (!js.includes(from)) return; js = js.split(from).join(to); };

swap(`const LINEUPS=window.MD_BURN_LINEUPS;`, `const LINEUPS=window.MD_BURN_LINEUPS;
// R19：三支队伍。pinkyVideo = 小指良（蜘蛛巢之刃 良秀）伪单通
const TEAM_IDS=['burnVideo','wedgeVideo','pinkyVideo'];
const TEAM_SHORT={burnVideo:'烧震',wedgeVideo:'楔子呼震',pinkyVideo:'小指良单通'};
const isPinky=()=>state.team==='pinkyVideo';
const teamScore=g=>state.team==='burnVideo'?g.burn:state.team==='pinkyVideo'?(g.pinky??g.burn):g.wedge;`);
swap(`ownedGifts:{burnVideo:[],wedgeVideo:[]},completedPacks:{burnVideo:[],wedgeVideo:[]}}`, `ownedGifts:{burnVideo:[],wedgeVideo:[],pinkyVideo:[]},completedPacks:{burnVideo:[],wedgeVideo:[],pinkyVideo:[]}}`);
swap(`if(!['burnVideo','wedgeVideo'].includes(state.team))state.team='burnVideo';`, `if(!TEAM_IDS.includes(state.team))state.team='burnVideo';`);
swapAll(`for(const k of ['burnVideo','wedgeVideo'])`, `for(const k of TEAM_IDS)`);
swapAll(`for(const t of ['burnVideo','wedgeVideo'])`, `for(const t of TEAM_IDS)`);
swap(` wedgeVideo:['探戈鸡酱料','白色领巾','黑色三角帽','精心分类的药材','折断的枪尖','拍手啪啪','影织斗笠','怀表：Type E','怀表：Type Y','贵宾卡','未孵化的火种','福袋']
};`, ` wedgeVideo:['探戈鸡酱料','白色领巾','黑色三角帽','精心分类的药材','折断的枪尖','拍手啪啪','影织斗笠','怀表：Type E','怀表：Type Y','贵宾卡','未孵化的火种','福袋'],
 pinkyVideo:['赤红纠缠的蜘蛛巢','火热多汁琵琶腿','探戈鸡酱料','灰色星座的加护','枷锁','影织斗笠','骑士的自尊','紧急授予型搜查官徽章','量产型K公司安瓿','燃烧的命运','为了指挥官','贵宾卡']
};`);
swap(` wedgeVideo:{'地狱鸡':['探戈鸡酱料'],'自黎明后贯穿而来':['白色领巾','黑色三角帽','精心分类的药材'],'时间杀人时间复刻':['怀表：Type E','怀表：Type Y','紧急授予型搜查官徽章'],'深夜清扫复刻':['影织斗笠'],'3号线':['未孵化的火种'],'血腥味':['拍手啪啪'],'由子弹画下的句点':['齿轮碎片']}
};`, ` wedgeVideo:{'地狱鸡':['探戈鸡酱料'],'自黎明后贯穿而来':['白色领巾','黑色三角帽','精心分类的药材'],'时间杀人时间复刻':['怀表：Type E','怀表：Type Y','紧急授予型搜查官徽章'],'深夜清扫复刻':['影织斗笠'],'3号线':['未孵化的火种'],'血腥味':['拍手啪啪'],'由子弹画下的句点':['齿轮碎片']},
 pinkyVideo:{'信仰与侵蚀':['血红鬃毛'],'地狱鸡':['火热多汁琵琶腿','探戈鸡酱料'],'落花':['山茶花枝'],'由子弹画下的句点':['黑焰烟斗','齿轮碎片'],'憎恶与绝望':['灰色星座的加护'],'2号线':['枷锁'],'教材':['赤红纠缠的蜘蛛巢','红领带'],'无改变者':['破碎的眼镜'],'LCB定期体检复刻':['试验提取：红艳煞','点火手套','重燃火花塞','余火'],'深夜清扫复刻':['影织斗笠'],'自黎明后贯穿而来':['黑色三角帽','精心分类的药材','空洞的自尊'],'经验记忆':['白瓷砚滴','菖蒲剑','粉碎的木制刑具','无纹的刀镡'],'时间杀人时间复刻':['紧急授予型搜查官徽章'],'紫色编码':['量产型K公司安瓿'],'3号线':['未孵化的火种'],'身负重担者们':['燃烧的命运'],'拉·曼却领之主':['家人的怨恨'],'插翅虎':['为了指挥官'],'仲春夜之梦2':['可米的小小礼物']}
};`);
// 教材：开局已观测蜘蛛巢就不需要
swap(` if(state.team==='burnVideo'){
  if((n==='盛火时节'||n==='解放的暴怒')&&!lineup().candle)return [];`, ` if(isPinky()&&n==='教材'&&(state.r12Prediction||[]).includes('赤红纠缠的蜘蛛巢'))return a.filter(x=>x!=='赤红纠缠的蜘蛛巢');
 if(state.team==='burnVideo'){
  if((n==='盛火时节'||n==='解放的暴怒')&&!lineup().candle)return [];`);
swap(`else if(state.team==='wedgeVideo'&&!state.packChoice[packKey()])`, `else if(state.team!=='burnVideo'&&!state.packChoice[packKey()])`);
swap(`function fusionProgress(){const want=state.team==='burnVideo'?['制式服装-六协会','镇魂','怀表：Type E','怀表：Type Y']:['福袋','怀表：Type E','怀表：Type Y'];`,
     `function fusionProgress(){const want=state.team==='burnVideo'?['制式服装-六协会','镇魂','怀表：Type E','怀表：Type Y']:isPinky()?['本国剑谱','制式服装-六协会','山茶花、眼镜和送达的信']:['福袋','怀表：Type E','怀表：Type Y'];`);
swap(` const targets=state.team==='burnVideo'?['镇魂','制式服装-六协会','怀表：Type E','怀表：Type Y']:['福袋','怀表：Type E','怀表：Type Y','震颤耦合'];`,
     ` const targets=state.team==='burnVideo'?['镇魂','制式服装-六协会','怀表：Type E','怀表：Type Y']:isPinky()?['本国剑谱','制式服装-六协会','山茶花、眼镜和送达的信']:['福袋','怀表：Type E','怀表：Type Y','震颤耦合'];`);
swap(` const burn=state.team==='burnVideo';let x=burn?g.burn:g.wedge;`, ` const burn=state.team==='burnVideo';let x=teamScore(g);`);
swap(`${'$'}{escapeHTML(state.team==='burnVideo'?'烧震':'呼震')} · 第`, `${'$'}{escapeHTML(TEAM_SHORT[state.team]||'')} · 第`);
swap(`function r9TeamOK(g){return g.team==='all'||(state.team==='burnVideo'?g.team==='burn':g.team==='wedge');}`,
     `function r9TeamOK(g){return g.team==='all'||(state.team==='burnVideo'?g.team==='burn':isPinky()?g.team==='pinky':g.team==='wedge');}`);
swap(` wedge:['白色领巾','黑色三角帽','探戈鸡酱料','枷锁','福袋']
};`, ` wedge:['白色领巾','黑色三角帽','探戈鸡酱料','枷锁','福袋'],
 pinky:['赤红纠缠的蜘蛛巢','探戈鸡酱料','影织斗笠','枷锁','紧急授予型搜查官徽章']
};`);
swap(` const targets=burn?R10_PICK.burn:R10_PICK.wedge;`, ` const targets=burn?R10_PICK.burn:isPinky()?R10_PICK.pinky:R10_PICK.wedge;`);
swap(`🛒 商店速看 · ${'$'}{burn?'烧震':'楔子呼震'} · 第`, `🛒 商店速看 · ${'$'}{TEAM_SHORT[state.team]||''} · 第`);
swap(` wedgeVideo:[['白色领巾','核心'],['黑色三角帽','核心'],['怀表：Type E','核心'],['怀表：Type Y','核心'],`,
     ` pinkyVideo:[['赤红纠缠的蜘蛛巢','核心'],['影织斗笠','核心'],['骑士的自尊','核心'],['量产型K公司安瓿','高层'],['燃烧的命运','高层'],['探戈鸡酱料','早期'],['火热多汁琵琶腿','早期'],['灰色星座的加护','生存'],['枷锁','生存'],['紧急授予型搜查官徽章','保命'],['贵宾卡','经济'],['为了指挥官','高层']],
 wedgeVideo:[['白色领巾','核心'],['黑色三角帽','核心'],['怀表：Type E','核心'],['怀表：Type Y','核心'],`);
swap(`const r12Defaults=()=>state.team==='burnVideo'&&lineup().candle?['贵宾卡','翼形蜡烛','锐利的针与线']:['贵宾卡','锐利的针与线','鬼附鞋'];`,
     `const r12Defaults=()=>isPinky()?['赤红纠缠的蜘蛛巢','贵宾卡','紧急授予型搜查官徽章']:state.team==='burnVideo'&&lineup().candle?['贵宾卡','翼形蜡烛','锐利的针与线']:['贵宾卡','锐利的针与线','鬼附鞋'];`);
swap(`r12GiftOptions=['贵宾卡',`, `r12GiftOptions=['赤红纠缠的蜘蛛巢','紧急授予型搜查官徽章','精神屏蔽力场','红领带','贵宾卡',`);
// 路线：小指良单独一套
swap(` let preferred=b?oldBurnPlan():[first,`, ` let preferred=b?oldBurnPlan():isPinky()?pinkyPlan():[first,`);
swap(`function r12Plan(){`, `// 小指良伪单通的预设路线（按视频总结的分层推荐 + 开局观测调整）
function pinkyPlan(){const a=state.r12Prediction||[],letter=a.includes('山茶花枝')||a.includes('破碎的眼镜');
 const mid=[...(a.includes('赤红纠缠的蜘蛛巢')?[]:['教材']),'2号线',...(letter?['无改变者']:[]),'LCB定期体检复刻','深夜清扫复刻','自黎明后贯穿而来',...(a.includes('红色流苏')||a.includes('紧急授予型搜查官徽章')?['经验记忆']:[]),...(a.includes('紧急授予型搜查官徽章')?[]:['时间杀人时间复刻']),'经验记忆','20区的奇迹复刻'];
 const middle=[...new Set(mid)].slice(0,6);
 return ['信仰与侵蚀','地狱鸡',letter?'落花':'由子弹画下的句点','憎恶与绝望',...middle,'紫色编码','身负重担者们','拉·曼却领之主','插翅虎','仲春夜之梦2'];}
function r12Plan(){`);
swap(`if(!b&&state.r12Wedge==='six'&&!glasses)`, `if(!b&&!isPinky()&&state.r12Wedge==='six'&&!glasses)`);
swap(`if(!b&&flower&&glasses)preferred[7]='无改变者';if(!b&&preferred[3]==='2号线')preferred[5]='深夜清扫复刻';if(!b&&preferred[5]===preferred[6])preferred[6]='1号线';if(state.r12Goal==='gifts'&&state.r12StarLevels[8]>=2){if(b)preferred[7]='自黎明后贯穿而来';else if(glasses)preferred[7]='无改变者';}`,
     `if(!isPinky()){if(!b&&flower&&glasses)preferred[7]='无改变者';if(!b&&preferred[3]==='2号线')preferred[5]='深夜清扫复刻';if(!b&&preferred[5]===preferred[6])preferred[6]='1号线';if(state.r12Goal==='gifts'&&state.r12StarLevels[8]>=2){if(b)preferred[7]='自黎明后贯穿而来';else if(glasses)preferred[7]='无改变者';}}`);
// 开局页：队伍选择、阵容说明、初始关键词
swap(`r12Select('r12Team',[['burnVideo','拇指 × 黎明 · 烧震'],['wedgeVideo','楔子 × 黎明 · 呼震']],state.team)`,
     `r12Select('r12Team',[['burnVideo','拇指 × 黎明 · 烧震'],['wedgeVideo','楔子 × 黎明 · 呼震'],['pinkyVideo','小指良 · 伪单通']],state.team)`);
swap(`:\`<p>${'$'}{r12Select('r12Wedge',[['seven','7人 · 3楔子+2黎明+2呼吸'],['six','6人 · 3楔子+LCCB良秀+呼吸+震颤']],state.r12Wedge)}</p>\`}`,
     `:isPinky()?\`<p><b>蜘蛛巢之刃 良秀（小指良）</b>放第1顺位，其余位置编入蜘蛛巢人格。</p><p class="minor">开局观测<b>赤红纠缠的蜘蛛巢</b>：队友阵亡后过关不会复活；只剩小指良时获得【撕裂而出之蝶】。作者建议把后排蜘蛛巢人格全部送掉。缺蜘蛛巢人格时当普通单通，强度明显下降。</p><p class="minor">${'$'}{escapeHTML(video().caption||'')}</p>\`:\`<p>${'$'}{r12Select('r12Wedge',[['seven','7人 · 3楔子+2黎明+2呼吸'],['six','6人 · 3楔子+LCCB良秀+呼吸+震颤']],state.r12Wedge)}</p>\`}`);
swap(`r12Select('r12Initial',['震颤','烧伤','呼吸法'].map(x=>[x,x]),state.r12Initial)`, `r12Select('r12Initial',(isPinky()?['烧伤','流血','呼吸法','破裂','震颤']:['震颤','烧伤','呼吸法']).map(x=>[x,x]),state.r12Initial)`);
swap(`推荐：${'$'}{b?'震颤或烧伤':'震颤或呼吸法'}。`, `推荐：${'$'}{b?'震颤或烧伤':isPinky()?'按人格选烧伤、流血或呼吸法，或单通通用的破裂、震颤（作者：拿到烟斗先别急，等有雾化吸入器等呼吸饰品再拿）':'震颤或呼吸法'}。`);
swap(`const list=SMART.filter(g=>!g.clearOnly&&!g.special&&!got(g.name)).map(g=>({g,v:(b?g.burn:g.wedge)+`, `const list=SMART.filter(g=>!g.clearOnly&&!g.special&&!got(g.name)).map(g=>({g,v:teamScore(g)+`);
// 收集核对：本层目标与固定核心
swap(` if(p==='自黎明后贯穿而来'){if(b){`, ` if(p==='自黎明后贯穿而来'&&isPinky()){add('黑色三角帽','A');add('精心分类的药材','A');add('空洞的自尊','S');}
 else if(p==='自黎明后贯穿而来'){if(b){`);
swap(`add('Backup Body Adaptation Device','A')`, `add('身体适应用装置','A')`);
swap(`add('Desperado','B')`, `add('亡命之徒','B')`);
swap(` if(b&&p==='LCB定期体检复刻')`, ` if((b||isPinky())&&p==='LCB定期体检复刻')`);
swap(` if(b&&p==='身负重担者们')add('燃烧的命运','A');if(b&&p==='插翅虎')add('为了指挥官','S');`,
     ` if((b||isPinky())&&p==='身负重担者们')add('燃烧的命运',isPinky()?'S':'A');if((b||isPinky())&&p==='插翅虎')add('为了指挥官','S');if(isPinky()&&p==='紫色编码')add('量产型K公司安瓿','S');if(isPinky()&&p==='拉·曼却领之主')add('家人的怨恨','A');if(isPinky()&&p==='深夜清扫复刻')add('影织斗笠','S');if(isPinky()&&p==='地狱鸡'){add('探戈鸡酱料','S');add('火热多汁琵琶腿','S')}if(isPinky()&&p==='憎恶与绝望')add('灰色星座的加护','S');`);
swap(` if(p==='经验记忆'&&b){`, ` if(p==='经验记忆'&&(b||isPinky())){`);
// 烧震固定核心：时杀已挪到第10层
swap(`['怀表：Type E',7],['怀表：Type Y',7],['紧急授予型搜查官徽章',7],`, `['怀表：Type E',10],['怀表：Type Y',10],['紧急授予型搜查官徽章',10],`);
swap(` const b=state.team==='burnVideo';const fixed=b?[`, ` const b=state.team==='burnVideo';const fixed=isPinky()?[['火热多汁琵琶腿',2],['探戈鸡酱料',2],['灰色星座的加护',4],['影织斗笠',7],['骑士的自尊',8],['紧急授予型搜查官徽章',10],['量产型K公司安瓿',11],['燃烧的命运',12]]:b?[`);
swap(` if(!b&&plan.includes('血腥味'))add('拍手啪啪','A',plan.indexOf('血腥味')+1);
 if(!b){add('雾化吸入器','A',5);add('水中月','B',10)}`, ` if(!b&&!isPinky()&&plan.includes('血腥味'))add('拍手啪啪','A',plan.indexOf('血腥味')+1);
 if(!b&&!isPinky()){add('雾化吸入器','A',5);add('水中月','B',10)}`);
// 小指良：本层首选包的说明用本队的商店/目标文字，而不是通用卡包说明
swap(`const oldGuide=packGuide;packGuide=()=>{const p=activePack();`, `const oldGuide=packGuide;packGuide=()=>{const p=activePack();if(isPinky()){const d=source();if(d&&d.packs?.[0]===p)return {...(PACKAGE_INFO[p]||{}),...(BURN_ROUTES[p]||{}),goal:d.goal,warning:d.avoid};}`);
swap(`<p class="minor">秋听两份字幕整理；计划楼层为工具推导。`, `<p class="minor">${'$'}{isPinky()?'小指良视频 AI 总结整理（非原稿）':'秋听两份字幕整理'}；计划楼层为工具推导。`);
// 商店默认分类
swapAll(`r13Cat=state.team==='wedgeVideo'?'呼吸法':'烧伤'`, `r13Cat=state.team==='wedgeVideo'?'呼吸法':isPinky()?'通用':'烧伤'`);
fs.writeFileSync(OJS, CRLF ? js.replace(/\n/g, '\r\n') : js, 'utf8');
console.log('小指良队伍已加入');
