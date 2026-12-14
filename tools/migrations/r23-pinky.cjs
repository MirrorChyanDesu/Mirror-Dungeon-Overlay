'use strict';
// R23：小指良资料按作者省流图（00:26:09–00:26:29）和截图摘要补充；只改 pinkyVideo，其他队伍不动。
// 诺姆事件风险已对照 wiki（Miracle in District 20 BokGak Theme Pack：Event 1 / Gnomes）。
const fs = require('fs'), path = require('path');
const WEB = path.join(__dirname, '..', '..', 'src', 'web');

// ---------- 1. overlay-store.js 的各层路线 ----------
const storeFile = path.join(WEB, 'overlay-store.js');
const src = fs.readFileSync(storeFile, 'utf8');
if (src.includes('凹开局让小怪挂机')) { console.log('路线已改过，跳过 overlay-store.js'); }
else {
  const win = {}; new Function('window', src)(win);
  const S = win.MD_OVERLAY_STORE, P = S.pinkyVideo;
  const before = JSON.stringify({ b: S.burnVideo, w: S.wedgeVideo });
  const addPacks = (f, ...ps) => { for (const p of ps) if (!P[f].packs.includes(p)) P[f].packs.push(p); };

  P[1].goal += ' 作者省流图：自动工厂一般是想合霜冻足迹才去（观测一个、包里拿另一个），这次不推荐；也可以走可选的经济类饰品节点。';
  addPacks(3, '憎恶与绝望', '2号线');
  P[3].goal = '落花只在第3层刷新，可以开局观测山茶花枝省下这个位置（作者：小指良也打得动）。' + P[3].goal;
  P[3].avoid += ' 作者省流图：不推荐放弃3–4层限定卡包。';
  addPacks(4, '由子弹画下的句点');
  P[4].map = '不只2号线：标了第4层能刷的包都可以按开局观测省下的位置去选，目标是拿够专属饰品。' + P[4].map;
  addPacks(5, '1号线');
  P[5].goal = '作者省流图 · 5（4）–10层建议必去：2号线、LCB定期体检复刻、时间杀人时间复刻（只在刷出徽章时）、自黎明后贯穿而来、经验记忆、肉斩骨断复刻、无改变者；同样可去（自行选择）：1号线、教材、深夜清扫复刻、3号线、WARP快车谋杀案复刻、20区的奇迹复刻；蜘蛛巢人格不足可以去不思观望。' + P[5].goal;
  P[5].map = '走了落花的话，安排无改变者拿破碎的眼镜和未寄出的信（合成山茶花、眼镜和送达的信）；无改变者、教材都可以开局观测饰品省下位置。1号线有虚假的光相、蛇蜕，通用可选。';
  P[6].map = '作者提醒：霍恩海姆有超绝反伤，生存够了再去。';
  P[7].goal += ' 深夜清扫复刻在作者省流图里属于“同样可去、自行选择”。';
  P[8].goal += ' 已经砍过拇指夫（打过这个头目）的话可以降低优先级；想要诅咒饰品也可以去。';
  P[9].goal += ' 肉斩骨断复刻：想合本国剑谱也可以开局观测红色流苏、不去这个包（作者：见仁见智）；陈旧的刀柄、木质酒杯看到可以拿。20区的奇迹复刻：快乐的毛绒玩偶从卡包下方可选拿，不建议赌商店或专门合成；巨大的礼物袋就算不合玩偶也值得拿。';
  P[9].avoid = '20区的奇迹复刻第一个事件（诺姆）：选第1项“靠近”要过怠惰+暴食检定，失败时检定人格失去100%体力（只拿到包装盒）；选第2项“走过去”什么都不会发生。作者为求稳不建议检定（已对照 wiki）。';
  P[10].goal = '时间杀人时间复刻：作者只建议在刷出紧急授予型搜查官徽章时去（徽章只在复刻包出现）。开局已经观测了徽章就不用来，改走经验记忆或其他包。';
  P[10].map += ' WARP快车谋杀案复刻不是必去，怪群偏难。';
  P[11].goal += ' 作者省流图：紫色编码、3号线、身负重担者这三个建议14层之前打掉。';
  P[13].map = '求稳的话13或14层就可以开始打软柿子包（列表见第15层）。';
  addPacks(15, '进入某座图书馆的某本藏书', '插翅虎');
  P[15].map = '作者列的软柿子：血腥味（很好打）、永劫的枷锁（难度相当低）、去·海·边·激·蟹（有群攻EGO会简单很多）、精灵童话（皮糙肉厚，打得久）、进入某座图书馆的某本藏书（可以凹开局让小怪挂机）；插翅虎、仲春夜之梦2也可以最后打。只从实际出现的候选里选。';

  if (JSON.stringify({ b: S.burnVideo, w: S.wedgeVideo }) !== before) throw Error('其他队伍被改动');
  // 只替换 pinkyVideo 那一段，保持文件其余部分原样
  const start = src.indexOf(' "pinkyVideo": [');
  const end = src.lastIndexOf('\n};');
  if (start < 0 || end < start) throw Error('找不到 pinkyVideo 段');
  const block = JSON.stringify({ pinkyVideo: P }, null, 1).slice(2, -2);
  fs.writeFileSync(storeFile, src.slice(0, start) + block + src.slice(end));
  console.log('overlay-store.js 已更新');
}

// ---------- 2. team-picks.js：不用特意找、开局经济备选、本队提醒 ----------
const pickFile = path.join(WEB, 'team-picks.js');
let tp = fs.readFileSync(pickFile, 'utf8');
if (tp.includes('skip:')) { console.log('team-picks.js 已改过，跳过'); }
else {
  const i = tp.indexOf('pinkyVideo: {'); const aLine = tp.indexOf('\n  A: [', i); const aEnd = tp.indexOf('\n', aLine + 1);
  if (i < 0 || aLine < 0) throw Error('找不到 pinkyVideo.A');
  const extra = `
  // 作者说“不用特意找 / 随缘”的（截图摘要），商店底部单独列出
  skip: [
   ['破碎的刀刃', '刀刃类追伤偏小，换成黑云会的效果小指良吃不到，不用特意找'],
   ['损坏的刀刃', '追伤偏小，剑契组加强小指良吃不到，不用特意找'],
   ['泪锋之剑', '理论可用但效果偏小，只当合成材料'],
   ['幼·兄登场', '不建议特意合成：受击和中指词条多，小指良以闪避为主；保留血香降临、安息之地散件'],
   ['默示契约更新', '由子弹画下的句点里作者不建议在事件选“契约”，随缘'],
   ['霜冻足迹', '本路线不推荐合成（冰封的哀嚎靠受击，闪避型收益打折）'],
   ['礼物', '随机增益 / 负面，随缘合成，不是必须件'],
   ['影子怪物', '随缘合成，不是必须件']
  ],
  // 开局观测的经济备选（作者截图 00:11:21；效果按 wiki）
  economy: [
   ['贵宾卡', '作者：经济饰品之王 · 商店买饰品经费 -30%'],
   ['金瓮', '战斗胜利经费 +20%'],
   ['翻新的商品', '商店强化经费 -30%'],
   ['返利礼券', '强化时 20% 概率返还经费'],
   ['贪婪之锤', '战斗胜利后按阵亡敌人数 ×3 给经费'],
   ['生存的里程标', '过阶层头目额外 80 + 参战人格数×5 经费（单通人少，拿得少）'],
   ['新品小册', '刷新时 20% 概率返还经费'],
   ['预约优惠券', '商店一般刷新经费 -30%']
  ],
  // 阵营 / 顺位条款：小指良吃不到的部分（按 wiki 效果）
  notes: {
   '紧急授予型搜查官徽章': 'wiki 标注“第3顺位人格专属”：小指良放1号位时可能触发不到，请在游戏里确认；T公司员工专属条款小指良吃不到。',
   '菖蒲剑': '“属于剑契组时效果2倍”这条小指良吃不到。',
   '陈旧的刀柄': '剑契组 / 黑云会的加强小指良吃不到，只有每回合1层色欲威力提升。',
   '锈蚀的刀柄': '剑契组 / 黑云会的加强小指良吃不到，只有每回合1层斩击威力提升。',
   '破碎的刀刃': '黑云会专属加强小指良吃不到。',
   '损坏的刀刃': '剑契组专属加强小指良吃不到。',
   '本国剑谱': '剑契组相关词条吃不到，但斩击加伤仍然值得合。',
   '家人的怨恨': '拉·曼却领专属的攻击等级加成不算，回血和强壮照样有。',
   '心脏反应模块': '多裂纹事务所专属的回血条款小指良吃不到。',
   '白瓷砚滴': '援护防御那条用不上，但第1顺位的迅捷和速度差加伤有效（小指良在1号位）。',
   '可用之处已尽，郁积的憎恶': '充能那条需要充能层数；失去理智后的强壮仍然有用。'
  },`;
  tp = tp.slice(0, aEnd) + (tp[aEnd - 1] === ']' ? ',' : '') + extra.replace(/,$/, '') + tp.slice(aEnd);
  fs.writeFileSync(pickFile, tp);
  console.log('team-picks.js 已更新');
}
