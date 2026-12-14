// R64（测试版）：内置中文 / English 实时切换引擎（无全局死循环、首字分桶高速替换、不修改 overlay.js 与存档键）
(function (global) {
  'use strict';

  var STORAGE_KEY = 'md_lang';
  var DATA = global.MD_I18N_DATA || {};
  var EN_PACK = global.MD_I18N_EN || {};
  var SHORT_IDS = EN_PACK.shortIds || {};

  function detectInitialLang() {
    try {
      var search = (global.location && global.location.search) || '';
      var m = /[?&]lang=(en|zh)(?:&|$)/i.exec(search);
      if (m) {
        var forced = m[1].toLowerCase();
        try { if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, forced); } catch (e) {}
        return forced;
      }
      if (global.localStorage) {
        var saved = global.localStorage.getItem(STORAGE_KEY);
        if (saved === 'en' || saved === 'zh') return saved;
      }
    } catch (e) {}
    return 'zh';
  }

  var currentLang = detectInitialLang();

  // 第一层：精确整句 / UI 词典
  var EXACT = {
    '镜牢指挥条': 'MD Command Bar',
    '镜牢指挥条（测试版 1.11）': 'MD Command Bar (Test 1.11)',
    '准备': 'Prep',
    '选择队伍，开始攻略': 'Pick a team to begin',
    '只显示目前要做的事': 'Showing only your next action',
    '展开或收起': 'Expand / Collapse',
    '收起 ⌃': 'Collapse ⌃',
    '← 返回': '← Back',
    '返回': 'Back',
    '关闭': 'Close',
    '当前操作': 'Current Step',
    '更多': 'Settings & More',
    '上一层': 'Prev Floor',
    '下一层': 'Next Floor',
    '选择队伍': 'Select Team',
    '选择楼层': 'Select Floor',

    '开局准备': 'Prep',
    '阵容': 'Team',
    '玩法': 'Guide',
    '开局': 'Start',
    '卡包': 'Packs',
    '地图': 'Map',
    '饰品': 'Gifts',
    '商店': 'Shop',
    '核对': 'Check',
    '制约': 'Trials',
    '事件': 'Events',
    '本局': 'Run',

    '组队': 'Team',
    '单通': 'Solo',
    '伪单通': 'Pseudo-Solo',
    '单通 / 伪单通': 'Solo / Pseudo-Solo',
    '成就': 'Achiev.',
    '拇指×黎明·烧震': 'Burn/Tremor (Thumb+Dawn)',
    '楔子×黎明·呼震': 'Poise/Tremor (Wedge+Dawn)',
    '小指良·伪单通': 'Pinky Ryōshū (Pseudo-Solo)',
    '烧震': 'Burn/Tremor',
    '呼震': 'Poise/Tremor',
    '小指良': 'Pinky Ryōshū',
    '红神血充': 'Crimson Bleed/Charge',
    '红神血充环指': 'Crimson Bleed/Charge (Ring)',
    '充震黑派': 'Le Noir Charge/Tremor',
    '超级中指': 'Super Middle Team',
    '绝望罗单通': 'Despair Rodion Solo',
    '绝望罗': 'Despair Rodion',
    '红神辛': 'Crimson Sinclair',
    '花札玛': 'Hanafuda Ishmael',
    '经理宝': 'Manager Hong Lu',
    '黑派箱': 'Le Noir Yi Sang',
    '狼夫': 'Wild Hunt Heathcliff',
    '楔子奥': 'Wedge Outis',

    '★ 饰品优先表': '★ Gift Tier List',
    '🛒 更多饰品推荐': '🛒 Smart Shop Picks',
    '📖 实战攻略补充': '📖 Run Guides',
    '▦ 饰品资料查询（高级）': '▦ Gift Library (Adv)',
    '⚗ 固定合成': '⚗ Fixed Fusions',
    '☠ BOSS 攻略': '☠ Boss Guides',
    '✦ 署名 / 来源 / 反馈': '✦ Credits / Source',
    '饰品图鉴': 'Gift Compendium',
    '恢复推荐': 'Reset Plan',
    '恢复作者推荐': 'Reset Plan',
    '新开一局': 'New Run',
    '我有哪些人格?': 'My Owned IDs',
    '我有哪些人格': 'My Owned IDs',
    '稳定通关': 'Safe Clear',
    '极速冲层': 'Speedrun',
    '小': 'S',
    '中': 'M',
    '大': 'L',
    '字号': 'Font Size',
    '窗口内背景浓度': 'Panel Opacity',
    '手动选别的包 / 看全 15 层路线 ›': 'Pick Other Pack / Full 15F Route ›',
    '手动选别的包 / 看全 15 层路线': 'Pick Other Pack / Full 15F Route',
    '✓ 当前计划': '✓ Planned',
    '✓ 已打': '✓ Cleared',
    '已打': 'Cleared',
    '没有': 'Missing',
    '有': 'Owned',
    '必带': 'Required',
    '后台': 'Support',
    '1号位': 'Slot 1',
    '要点': 'Tip',
    '选': 'Pick',
    '避开': 'Avoid',
    '避开：': 'Avoid: ',
    '必去': 'Must Go',
    '必买': 'Must Buy',
    '本队必买': 'Core Buy',
    '实用': 'Useful',
    '可选': 'Optional',
    '软柿子': 'Easy Pack',
    '看情况': 'Situational',
    '建议选': 'Take',
    '尽量避开': 'Avoid',
    '普通': 'Normal',
    '困难': 'Hard',
    '平行叠加': 'Parallel Superposition',
    '极限': 'Extreme',

    '镜牢成就': 'MD Achievements',
    '🏆 打开成就清单': '🏆 Open Achievements',
    '打开成就清单': 'Open Achievements',
    '只看没完成的': 'Incomplete Only',
    '全勾': 'Check All',
    '清空': 'Clear',
    '完成': 'Done',
    '收集': 'Collection',
    '通关': 'Clears',
    '配队': 'Loadout',
    '战斗': 'Combat',
    '极限制约': 'Adversity',
    '这局是成就局': 'Achievement Run',
    '🏆 这局是成就局': '🏆 Achievement Run',
    '成就阵容（全AI总结）': 'Achievement Teams (AI Summary)',
    '首领成就': 'Boss Achievements',
    '战斗成就': 'Combat Achievements',
    '✓ 做到了': '✓ Completed',
    '黑派': 'Le Noir',
    '红派': 'Le Rouge',
    '良·派': 'R.B.',
    '臼齿': 'Molar',
    '裴廓德号': 'Pequod',
    '黑云会': 'Kurokumo',
    '剑契组': 'Blade Lineage',
    'H 公司': 'H Corp.',
    'H公司': 'H Corp.',
    '护盾': 'Shield',
    '援护': 'Assist Def.',
    '振幅': 'Amp. Conv.',
    '业报': 'Karma',
    '速度': 'Speed',

    // 极限制约规则整句命中（与 adversities.js 一一对应）
    '全体敌方单位提升 3 级': 'All Enemies gain +3 Level',
    '全体友方体力上限 −10%': 'All Allies Max HP -10%',
    '回合结束全队受到 5 点固定伤害，每回合 +3（最多 20）': 'Turn End: Allies take 5 fixed dmg, +3 per turn (Max 20)',
    '除了卖饰品，商店功能价格变 2 倍': 'Shop costs ×2 (except selling gifts)',
    '使用 E.G.O 消耗的资源变 2 倍': 'E.G.O Sin resource cost ×2',
    '敌人阵亡后，下回合其余敌人获得 3 层攻击等级提升（每回合最多 3 次）': 'On Enemy death, others gain +3 Offense Level next turn (Max 3/turn)',
    '回合结束全队失去 3 点理智': 'Turn End: All Allies lose 3 SP',
    '全体敌方最小、最大速度 +1': 'All Enemies Min & Max Speed +1',
    '战斗中友方理智无法恢复到 35 以上': 'Ally SP cannot heal above 35 in battle',
    '回合开始全体敌方恢复 20 点理智（全是减算硬币的敌人改为失去 15）': 'Turn Start: Enemies heal 20 SP (-15 if all Minus Coin)',
    '移除全体敌方的第一混乱阈值': "Remove all Enemies' first Stagger Threshold",
    '除了卖饰品，商店功能价格变 3 倍（会取代 I）': 'Shop costs ×3 (replaces Inflation I)',
    '使用 E.G.O 消耗的资源变 3 倍（会取代 I）': 'E.G.O Sin resource cost ×3 (replaces I)',
    '全体敌方获得 3000 护盾（集中战只给本体；回合结束不消失）': 'All Enemies gain 3,000 Shield (persists across turns)',
    '全体敌方体力上限 +30%': 'All Enemies Max HP +30%',
    '全体敌方加算硬币威力 +2，减算硬币威力 −2': 'All Enemies Plus Coin Power +2, Minus Coin Power -2',
    '回合结束全队受到 10 点固定伤害，每回合 +5（最多 30，会取代 I）': 'Turn End: Allies take 10 fixed dmg, +5/turn (Max 30, replaces I)',
    '敌人技能施加的烧伤、流血、震颤、破裂、沉沦变 2 倍': 'Enemy-inflicted Burn/Bleed/Tremor/Rupture/Sinking ×2',
    '回合结束全队失去 5 点理智（会取代 I）': 'Turn End: All Allies lose 5 SP (replaces I)',
    '全体敌方最小、最大速度 +2': 'All Enemies Min & Max Speed +2',
    '战斗中友方理智无法恢复到 30 以上（会取代 I）': 'Ally SP cannot heal above 30 in battle (replaces I)',
    '回合开始全体友方随机获得 5 点烧伤 / 流血 / 震颤 / 破裂 / 沉沦之一': 'Turn Start: Allies gain 5 random Burn/Bleed/Tremor/Rupture/Sinking',

    '卡包 → 地图 → 饰品 → 商店速看 → 制约 · 非实时游戏读取': 'Packs → Map → Gifts → Shop → Trials · Manual Companion',
    '攻略来源：锈町Rusty · 工具：MouranKK　·　查看署名 ›': 'Guide: Rusty · Tool: MouranKK · Credits ›'
  };

  if (DATA.ui && DATA.ui.labels) {
    Object.keys(DATA.ui.labels).forEach(function (k) {
      if (!EXACT[k]) EXACT[k] = DATA.ui.labels[k];
    });
  }
  if (DATA.ui && DATA.ui.tabs) {
    Object.keys(DATA.ui.tabs).forEach(function (k) {
      if (!EXACT[k]) EXACT[k] = DATA.ui.tabs[k];
    });
  }
  if (DATA.teams) {
    Object.keys(DATA.teams).forEach(function (tk) {
      var t = DATA.teams[tk];
      if (t && t.name && !EXACT[t.name]) EXACT[t.name] = t.name;
    });
  }
  if (EN_PACK.sentences) {
    Object.keys(EN_PACK.sentences).forEach(function (k) {
      EXACT[k] = EN_PACK.sentences[k];
    });
  }
  if (EN_PACK.ui) {
    Object.keys(EN_PACK.ui).forEach(function (k) {
      EXACT[k] = EN_PACK.ui[k];
    });
  }

  function normKey(s) {
    return String(s || '')
      .replace(/\*\*/g, '')
      .replace(/？/g, '?')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/：/g, ':')
      .replace(/；/g, ';')
      .replace(/，/g, ',')
      .replace(/、/g, ',')
      .replace(/！/g, '!')
      .replace(/[“”]/g, '"')
      .replace(/\s*([:;,!?()])\s*/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var normExact = Object.create(null);
  function addNorm(k, v) {
    if (!k || !v) return;
    var nk = normKey(k);
    if (nk && !normExact[nk]) normExact[nk] = v;
  }
  Object.keys(EXACT).forEach(function (k) { addNorm(k, EXACT[k]); });
  if (DATA.packs) Object.keys(DATA.packs).forEach(function (k) { addNorm(k, DATA.packs[k]); });
  if (DATA.gifts) Object.keys(DATA.gifts).forEach(function (k) { addNorm(k, DATA.gifts[k]); });
  if (DATA.identities) Object.keys(DATA.identities).forEach(function (k) { addNorm(k, DATA.identities[k]); });
  if (DATA.adversities) Object.keys(DATA.adversities).forEach(function (k) {
    if (DATA.adversities[k] && DATA.adversities[k].en) addNorm(k, DATA.adversities[k].en);
  });

  var PHRASES = {
    '个人建议必去': 'Strongly recommended',
    '个人建议': 'Recommended',
    '（来源：B站UP主 锈町Rusty · 测试版，不保证完全正确）': ' (Source: Bilibili Rusty · Beta, subject to updates)',
    '来源：B站UP主 锈町Rusty': 'Source: Bilibili Rusty',
    '西西弗斯之镜（第 8 赛季，暂译）': 'Mirror of Sisyphe (Season 8)',
    '西西弗斯之镜（第 8 赛季）': 'Mirror of Sisyphe (Season 8)',
    '西西弗斯之镜': 'Mirror of Sisyphe',
    '离开前建议必定拥有': 'Try to get before leaving',
    '离开前一定要有': 'Must get before leaving',
    '没拿到可重开': 'Reset run if missed',
    '没拿到可以考虑重开': 'Consider resetting if missed',
    '没鸡酱料可考虑重开': 'Consider resetting if missing Tango Marinade',
    '尽量拿取但不强求': 'Take if seen, not forced',
    '尽量拿': 'Take if possible',
    '不强求': 'optional',
    '顺手拿': 'grab along the way',
    '优先拿': 'prioritize',
    '只为': 'Only for ',
    '后台待命不算': 'Support bench does NOT count',
    '租借队不算': 'Rental teams do NOT count',
    '租借队不行': 'Rental teams do NOT count',
    '开局观测': 'Starting E.G.O Gift Search',
    '开局已观测': 'Already searched at start',
    '开局准备': 'Starting Prep',
    '推荐人格': 'Recommended IDs',
    '关键支援': 'Key Support IDs',
    '按顺位；缺核心人格就不建议玩这队': 'In deployment order; skip team if core IDs missing',
    '点头像标记“我有”，所有队伍共用': 'Click portraits to mark owned',
    '跟着上面的阵容自动切换': 'Auto-syncs with lineup above',
    '已自动取消同罪人原选人格': 'Replaced same Sinner from slot',
    '该罪人已在主力上场，不能重复选后台': 'Sinner already in main lineup',
    '看后台被动全文': 'View full support passive',
    '生效要求：': 'Condition: ',
    '生效要求': 'Condition',
    '来源：零协会汉化': 'Source: LLC Translation',
    '（以参战人员为基准）': ' (Deployed allies)',
    '集中遭遇战': 'Focused Encounter',
    '普通遭遇战': 'Regular Encounter',
    '体力上限': 'Max HP',
    '攻击等级提升': 'Offense Level Up',
    '防御等级降低': 'Defense Level Down',
    '伤害强化': 'Damage Up',
    '拼点威力': 'Clash Power',
    '基础威力': 'Base Power',
    '硬币威力': 'Coin Power',
    '最终威力': 'Final Power',
    '加算硬币威力': 'Plus Coin Power',
    '减算硬币威力': 'Minus Coin Power',
    '加算硬币': 'Plus Coin',
    '减算硬币': 'Minus Coin',
    '震颤引爆': 'Tremor Burst',
    '振幅转换': 'Amplitude Conversion',
    '援护防御': 'Assist Defense',
    '不可摧毁硬币': 'Unbreakable Coin',
    '混乱阈值': 'Stagger Threshold',
    '无理智条': 'No SP',
    '理智值': 'SP',
    '理智': 'SP',
    '易损': 'Fragile',
    '强壮': 'Attack Power Up',
    '守护': 'Protection',
    '迅捷': 'Haste',
    '束缚': 'Bind',
    '忍耐': 'Defense Power Up',
    '体力': 'HP',
    '速度': 'Speed',
    '换技能': 'Skill Replace:',
    '一技能': 'Skill 1',
    '二技能': 'Skill 2',
    '三技能': 'Skill 3',
    '守备': 'Defense',
    '闪避': 'Evade',
    '反击': 'Counter',
    '固定伤害': 'Fixed Dmg',
    '暴击倍率': 'Crit Dmg',
    '暴击率': 'Crit Rate',
    '全队': 'All Allies',
    '全体友方单位': 'All Allies',
    '全体敌方单位': 'All Enemies',
    '回合开始时': 'Turn Start:',
    '回合结束时': 'Turn End:',
    '关卡开始时': 'Encounter Start:',
    '战斗开始时': 'Combat Start:',
    '拼点胜利': 'Clash Win',
    '无明显要求': 'No special req',
    '（暂译）': '',
    '击杀': 'Kill ',
    '友方': 'ally',
    '敌方': 'enemy',
    '所有': 'all ',
    '全部': 'all ',
    '本回合': 'this turn',
    '下回合': 'next turn',
    '造成': 'deal ',
    '受到': 'take ',
    '造成的伤害': ' DMG dealt',
    '受到的伤害': ' DMG taken',
    '伤害': ' DMG',
    '攻击': 'Attack',
    '命中时': 'On Hit',
    '阵亡时': 'On Death',
    '消耗': 'spend ',
    '获得': 'gain ',
    '恢复': 'heal ',
    '施加': 'inflict ',
    '技能': ' Skill',
    '目标': ' target',
    '最低的': 'lowest-',
    '最高的': 'highest-',
    '名': ' ',
    '层数': ' Count',
    '强度': ' Potency',
    '概率': '% chance ',
    '额外': '+',
    '暴怒': 'Wrath',
    '色欲': 'Lust',
    '怠惰': 'Sloth',
    '暴食': 'Gluttony',
    '忧郁': 'Gloom',
    '傲慢': 'Pride',
    '嫉妒': 'Envy'
  };

  // 第三层：构建首字符分桶（按长度降序）替代巨型 RegExp，杜绝回溯卡顿
  var buckets = Object.create(null);
  function addBucketSource(obj) {
    if (!obj) return;
    var ks = Object.keys(obj);
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i], v = obj[k];
      if (!k || !v || k.length < 2) continue;
      var val = typeof v === 'string' ? v : (v && typeof v.en === 'string' ? v.en : '');
      if (!val) continue;
      var ch = k.charAt(0);
      if (!buckets[ch]) buckets[ch] = [];
      buckets[ch].push([k, val]);
    }
  }
  addBucketSource(DATA.gifts);
  addBucketSource(DATA.packs);
  addBucketSource(DATA.identities);
  addBucketSource(DATA.adversities);
  addBucketSource(DATA.keywords);
  if (EN_PACK.ui) addBucketSource(EN_PACK.ui);
  addBucketSource(SHORT_IDS);
  addBucketSource(PHRASES);

  // 去重并按长度降序排序每只桶
  var bKeys = Object.keys(buckets);
  for (var bi = 0; bi < bKeys.length; bi++) {
    var list = buckets[bKeys[bi]];
    var seen = Object.create(null);
    var deduped = [];
    for (var li = 0; li < list.length; li++) {
      if (!seen[list[li][0]]) {
        seen[list[li][0]] = 1;
        deduped.push(list[li]);
      }
    }
    deduped.sort(function (a, b) { return b[0].length - a[0].length; });
    buckets[bKeys[bi]] = deduped;
  }

  function replaceEntities(str) {
    if (!str) return str;
    var out = '';
    var i = 0;
    var len = str.length;
    var prevReplaced = false;
    while (i < len) {
      var ch = str.charAt(i);
      var b = buckets[ch];
      var matched = false;
      if (b) {
        for (var j = 0; j < b.length; j++) {
          var key = b[j][0];
          if (i + key.length <= len && str.indexOf(key, i) === i) {
            var rep = b[j][1];
            if (out && /[A-Za-z0-9)]$/.test(out) && /^[A-Za-z0-9(]/.test(rep)) out += ' ';
            out += rep;
            prevReplaced = true;
            i += key.length;
            matched = true;
            break;
          }
        }
      }
      if (!matched) {
        if (prevReplaced && out && /[A-Za-z0-9)]$/.test(out) && /^[A-Za-z0-9]$/.test(ch)) out += ' ';
        out += ch;
        prevReplaced = false;
        i++;
      }
    }
    out = out.replace(/([A-Za-z])(\d{3}\b)/g, '$1 $2');
    out = out.replace(/([A-Za-z0-9)])·([A-Za-z0-9(])/g, '$1 · $2');
    out = out
      .replace(/（/g, ' (')
      .replace(/）/g, ')')
      .replace(/、/g, ', ')
      .replace(/；/g, '; ')
      .replace(/：/g, ': ')
      .replace(/，/g, ', ')
      .replace(/。/g, '. ')
      .replace(/\s+([.,;:!?])/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return out;
  }

  function shortOrExact(raw) {
    var t = String(raw || '').trim();
    return SHORT_IDS[t] || EXACT[t] || normExact[normKey(t)] || replaceEntities(t);
  }

  function replaceShortIdsList(s) {
    return String(s || '').split(/[、,，]+/).map(function (part) {
      return shortOrExact(part);
    }).filter(Boolean).join(', ');
  }

  var textCache = new Map();

  function computeTranslation(trimmed) {
    if (/^https?:\/\/\S+$/i.test(trimmed)) return trimmed;
    if (EXACT[trimmed]) return EXACT[trimmed];
    if (DATA.packs && DATA.packs[trimmed]) return DATA.packs[trimmed];
    if (DATA.gifts && DATA.gifts[trimmed]) return DATA.gifts[trimmed];
    if (DATA.identities && DATA.identities[trimmed]) return DATA.identities[trimmed];
    if (DATA.adversities && DATA.adversities[trimmed]) return DATA.adversities[trimmed].en;
    var nk = normKey(trimmed);
    if (normExact[nk]) return normExact[nk];

    var m;
    if ((m = /^(\d+)\s*个$/.exec(trimmed))) {
      return m[1];
    }
    if ((m = /^(\d+)\s*次$/.exec(trimmed))) {
      return m[1] + '×';
    }
    if ((m = /^第\s*(\d+)\s*层\s*[/／]\s*15$/.exec(trimmed))) {
      return 'Floor ' + m[1] + ' / 15';
    }
    if ((m = /^第\s*(\d+)\s*层\s*[·・]\s*实战指挥$/.exec(trimmed))) {
      return 'Floor ' + m[1] + ' · Command';
    }
    if ((m = /^第\s*(\d+)\s*层\s*[·・]\s*(选卡包|商店|找饰品|走地图|制约|本局记录|实战攻略补充)$/.exec(trimmed))) {
      var stMap = { 选卡包: 'Packs', 商店: 'Shop', 找饰品: 'Gifts', 走地图: 'Map', 制约: 'Adversity', 本局记录: 'Run Log', 实战攻略补充: 'Notes' };
      return 'Floor ' + m[1] + ' · ' + (stMap[m[2]] || m[2]);
    }
    if ((m = /^第\s*(\d+(?:[-–—~到]\d+)?)\s*层$/.exec(trimmed))) {
      return 'Floor ' + m[1].replace(/[–—到]/g, '-');
    }
    if ((m = /^(\d+(?:[-–—~到]\d+)?)\s*层$/.exec(trimmed))) {
      return m[1].replace(/[–—到]/g, '-') + 'F';
    }
    if ((m = /^第\s*(\d+)\s*层制约$/.exec(trimmed))) {
      return m[1] + 'F Adversities';
    }
    if ((m = /^玩法\s*[·・]\s*(.+)$/.exec(trimmed))) {
      return 'Guide · ' + shortOrExact(m[1]);
    }
    if ((m = /^阵容[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Lineup: ' + computeTranslation(m[1]);
    }
    if ((m = /^本队选择[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Team Options: ' + computeTranslation(m[1]);
    }
    if ((m = /^缺\s*(\d+)\s*个$/.exec(trimmed))) {
      return 'Miss ' + m[1];
    }
    if ((m = /^这支队还缺[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Missing: ' + replaceShortIdsList(m[1]);
    }
    if ((m = /^商店\s*[·・]\s*(.+?)\s*[·・]\s*第\s*(\d+)\s*层$/.exec(trimmed))) {
      return 'Shop · ' + shortOrExact(m[1]) + ' · ' + m[2] + 'F';
    }
    if ((m = /^商店\s*[·・]\s*(.+?)\s*[·・]\s*实用$/.exec(trimmed))) {
      return 'Shop · ' + shortOrExact(m[1]) + ' · Utility';
    }
    if ((m = /^商店\s*[·・]\s*(.+)$/.exec(trimmed))) {
      return 'Shop · ' + shortOrExact(m[1]);
    }
    if ((m = /^已选\s*(\d+)\s*[/／]\s*930\s*星光(?:[（(]观测另算[)）])?$/.exec(trimmed))) {
      return 'Selected ' + m[1] + ' / 930 Starlight (Obs. extra)';
    }
    if ((m = /^四级合成[（(](.+?)[)）]$/.exec(trimmed))) {
      return 'Tier IV Fusion (' + computeTranslation(m[1]) + ')';
    }
    if ((m = /^其他能买的(.+?)饰品[（(](\d+)[)）]$/.exec(trimmed))) {
      return 'Other Buyable ' + computeTranslation(m[1]) + ' Gifts (' + m[2] + ')';
    }
    if ((m = /^已改选[「"](.+?)[」"]\s*[·・]\s*原第\s*(\d+)\s*层[「"](.+?)[」"]顺延至第\s*(\d+)\s*层$/.exec(trimmed))) {
      return 'Picked "' + replaceEntities(m[1]) + '" · ' + m[2] + 'F "' + replaceEntities(m[3]) + '" shifted to ' + m[4] + 'F';
    }
    if ((m = /^已改选[「"](.+?)[」"]\s*[·・]\s*原计划[「"](.+?)[」"]已顺延或跳过/.exec(trimmed))) {
      return 'Picked "' + replaceEntities(m[1]) + '" · Replanned "' + replaceEntities(m[2]) + '"';
    }
    if ((m = /^预测[：:]\s*大约还要\s*(\d+)\s*局$/.exec(trimmed))) {
      return 'Est. ~' + m[1] + ' runs remaining';
    }
    if ((m = /^其中专门安排\s*(\d+)\s*局$/.exec(trimmed))) {
      return '(' + m[1] + ' dedicated)';
    }
    if ((m = /^换到\s*(.+)$/.exec(trimmed))) {
      return 'Switch to ' + shortOrExact(m[1]);
    }
    if ((m = /^刷新\s*(\d+)\s*次$/.exec(trimmed))) {
      return 'Refreshes: ' + m[1];
    }
    if ((m = /^买了\s*(\d+)\s*个$/.exec(trimmed))) {
      return 'Bought: ' + m[1];
    }
    if ((m = /^[（(]带\s*(\d+)\s*个[)）]$/.exec(trimmed))) {
      return ' (' + m[1] + ' owned)';
    }
    if ((m = /^本局进度\s*[·・]\s*(\d+)[/／](\d+)\s*项核心目标$/.exec(trimmed))) {
      return 'Run Progress · ' + m[1] + '/' + m[2] + ' Core Goals';
    }
    if ((m = /^路线里排在第\s*(\d+)\s*层$/.exec(trimmed))) {
      return 'Planned on Floor ' + m[1];
    }
    if ((m = /^展开其余\s*(\d+)\s*局/.exec(trimmed))) {
      return 'Show +' + m[1] + ' more runs ▾';
    }
    if ((m = /^已完成\s*(\d+)\s*行/.exec(trimmed))) {
      return 'Completed (' + m[1] + ' hidden — uncheck "Hide completed" to view)';
    }
    if ((m = /^本局仍缺[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Still missing: ' + replaceEntities(m[1]);
    }
    if ((m = /^还缺[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Missing: ' + replaceEntities(m[1]);
    }
    if ((m = /^本层提醒[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Floor Tip: ' + replaceEntities(m[1]);
    }
    if ((m = /^全部\s*(\d+)\s*›$/.exec(trimmed))) {
      return 'All ' + m[1] + ' ›';
    }
    if ((m = /^第\s*(\d+)\s*层[：:]\s*没刷到计划的包时，看这里$/.exec(trimmed))) {
      return 'Floor ' + m[1] + ': Backups if planned pack not offered';
    }
    if ((m = /^没刷到[「"](.+?)[」"]时，按这个顺序选$/.exec(trimmed))) {
      return 'If "' + replaceEntities(m[1]) + '" missing, pick in order';
    }
    if ((m = /^持有\s*(\d+)\s*个(.+)$/.exec(trimmed))) {
      return 'Own ' + m[1] + ' ' + replaceEntities(m[2]);
    }
    if ((m = /^共鸣\s*(\d+)\s*个(.+)$/.exec(trimmed))) {
      return 'Resonate ' + m[1] + ' ' + replaceEntities(m[2]);
    }
    if ((m = /^([^·・]+?)\s*[·・]\s*建议强化到(\+{1,2})$/.exec(trimmed))) {
      return shortOrExact(m[1]) + ' · Enhance ' + m[2];
    }
    if ((m = /^候选\s*(\d+)$/.exec(trimmed))) {
      return 'Alt ' + m[1];
    }
    if ((m = /^盯下方可选[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Watch rewards below for: ' + replaceEntities(m[1]);
    }
    if ((m = /^下方有\s*(.+?)\s*(?:→|->)\s*手选\s*(.+)$/.exec(trimmed))) {
      return 'If ' + replaceEntities(m[1]) + ' below → Pick ' + replaceEntities(m[2]);
    }
    if ((m = /^下方有(.+?)才去$/.exec(trimmed))) {
      return 'Only if ' + replaceEntities(m[1]) + ' below';
    }
    if ((m = /^下方没有(.+?)就走这个$/.exec(trimmed))) {
      return 'If no ' + replaceEntities(m[1]) + ' below, go here';
    }
    if ((m = /^看下方有无(.+)$/.exec(trimmed))) {
      return 'Check ' + replaceEntities(m[1]) + ' below';
    }
    if ((m = /^没刷到[「"](.+?)[」"]？\s*替补[：:]\s*(.+)$/.exec(trimmed))) {
      return 'No "' + replaceEntities(m[1]) + '"? Alts: ' + replaceEntities(m[2]);
    }
    if ((m = /^原计划[「"](.+?)[」"]已顺延到第\s*(\d+)\s*层$/.exec(trimmed))) {
      return 'Planned "' + replaceEntities(m[1]) + '" shifted to ' + m[2] + 'F';
    }
    if ((m = /^缺[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Missing: ' + replaceEntities(m[1]);
    }
    if ((m = /^当前[：:]\s*(.+)$/.exec(trimmed))) {
      return 'Current: ' + replaceEntities(m[1]);
    }
    if ((m = /^(?:已选|已标记)\s*(\d+)\s*[/／]\s*建议\s*(\d+)$/.exec(trimmed))) {
      return 'Selected ' + m[1] + ' / Rec ' + m[2];
    }
    if ((m = /^已有\s*(\d+)\s*[/／]\s*需\s*(\d+)\s*人/.exec(trimmed))) {
      return 'Owned ' + m[1] + ' / Need ' + m[2];
    }
    if ((m = /^还差\s*(\d+)\s*人$/.exec(trimmed))) {
      return 'Need ' + m[1] + ' more';
    }
    if ((m = /^符合条件的人格[（(](\d+)[)）]$/.exec(trimmed))) {
      return 'Eligible IDs (' + m[1] + ')';
    }
    if ((m = /^已完成\s*(\d+)\s*[/／]\s*(\d+)\s*条\s*[·・]\s*投影率\s*(\d+)\s*[/／]\s*(\d+)$/.exec(trimmed))) {
      return 'Done ' + m[1] + ' / ' + m[2] + ' · Points ' + m[3] + ' / ' + m[4];
    }
    if ((m = /^已完成\s*(\d+)\s*[/／]\s*(\d+)\s*条$/.exec(trimmed))) {
      return m[1] + ' / ' + m[2] + ' Done';
    }
    if ((m = /^换技能\s+(.+)$/.exec(trimmed))) {
      return 'Skill Swap: ' + replaceEntities(m[1]);
    }
    if ((m = /^(.+?)提醒$/.exec(trimmed))) {
      return shortOrExact(m[1]) + ' Tips';
    }
    return replaceEntities(trimmed);
  }

  function translateText(raw) {
    if (currentLang !== 'en' || !raw) return raw;
    var trimmed = raw.trim();
    if (!trimmed) return raw;
    if (!/[\u4e00-\u9fff]/.test(trimmed)) return raw;

    var lead = raw.match(/^\s*/)[0];
    var trail = raw.match(/\s*$/)[0];
    var cached = textCache.get(trimmed);
    if (cached !== undefined) return lead + cached + trail;

    var res = computeTranslation(trimmed);
    if (textCache.size >= 5000) textCache.clear();
    textCache.set(trimmed, res);
    return lead + res + trail;
  }

  // ---------- 零死循环增量 DOM 翻译 ----------
  var bodyObserver = null;
  var refObserver = null;
  var translating = false;
  var pendingNodes = typeof Set !== 'undefined' ? new Set() : null;
  var flushScheduled = false;
  var nodeLastValue = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function pauseObservers() {
    if (bodyObserver) bodyObserver.disconnect();
    if (refObserver) refObserver.disconnect();
  }

  function resumeObservers() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    if (refObserver) {
      var refEl = document.getElementById('reference');
      if (refEl) {
        refObserver.observe(refEl, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
      }
    }
    if (currentLang === 'en' && bodyObserver && document.body) {
      bodyObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  function translateNode(root) {
    if (currentLang !== 'en' || !root || typeof document === 'undefined' || !document.createTreeWalker) return;
    if (translating) return;
    translating = true;
    pauseObservers();
    try {
      var target = root.nodeType === 1 ? root : (root.nodeType === 3 ? root.parentNode : document.body);
      if (!target) return;

      if (root.nodeType === 3) {
        var rVal = root.nodeValue;
        if (rVal && /[\u4e00-\u9fff]/.test(rVal)) {
          var nextR = translateText(rVal);
          if (nextR !== rVal) {
            root.nodeValue = nextR;
            if (nodeLastValue) nodeLastValue.set(root, nextR);
          }
        }
        return;
      }

      if (target.querySelectorAll) {
        // 1. Portrait ID short labels (+ preserve full official name in title)
        var pids = target.querySelectorAll('.r20id b, .r26id small, .r55id small, .r62id small, .r62lid small, .r39id small');
        for (var pi = 0; pi < pids.length; pi++) {
          var pel = pids[pi];
          if (pel.closest && pel.closest('[data-no-i18n]')) continue;
          var pTxt = (pel.textContent || '').trim();
          if (!pTxt || !/[\u4e00-\u9fff]/.test(pTxt)) continue;
          var shortName = SHORT_IDS[pTxt];
          if (!shortName && DATA.identities && DATA.identities[pTxt]) {
            shortName = DATA.identities[pTxt];
          }
          if (shortName) {
            var holder = pel.closest('.r20id, .r26id, .r55id, .r62id, .r62lid, .r39id') || pel;
            var fullEn = (DATA.identities && DATA.identities[pTxt]) || '';
            if (fullEn && (!holder.title || /[\u4e00-\u9fff]/.test(holder.title))) {
              holder.title = fullEn;
            }
            pel.textContent = shortName;
          }
        }

        // 2. Leaf prose containers with mixed inline tags (e.g. <b> / <span class="r39term">)
        var prose = target.querySelectorAll('p, li, summary, .r54t, .r54pos, .r54skw, .r14note, .r21play b, .r62bar p, .r27tip p, .r27tip b, .r62gd p, .r62gd b');
        for (var li = 0; li < prose.length; li++) {
          var pr = prose[li];
          if (pr.closest && pr.closest('[data-no-i18n]')) continue;
          if (!pr.children || !pr.children.length) continue;
          if (pr.querySelector && pr.querySelector('button, a, input, select, img, details, svg')) continue;
          var rawFull = (pr.textContent || '').trim();
          if (!rawFull || !/[\u4e00-\u9fff]/.test(rawFull)) continue;
          var nFull = normKey(rawFull);
          var hit = normExact[nFull] || EXACT[rawFull];
          if (hit) {
            pr.textContent = hit;
          }
        }

        // 3. Native <select> options (closed selects sometimes skip partial text updates)
        var selOpts = target.querySelectorAll('option');
        for (var oi = 0; oi < selOpts.length; oi++) {
          var opt = selOpts[oi];
          if (opt.closest && opt.closest('[data-no-i18n]')) continue;
          var oTxt = opt.textContent;
          if (oTxt && /[\u4e00-\u9fff]/.test(oTxt)) {
            var nOpt = translateText(oTxt);
            if (nOpt && nOpt !== oTxt) opt.textContent = nOpt;
          }
        }
      }

      var walker = document.createTreeWalker(target, 4);
      var n;
      while ((n = walker.nextNode())) {
        var p = n.parentNode;
        var pTag = p && p.tagName;
        if (pTag === 'SCRIPT' || pTag === 'STYLE' || pTag === 'TEXTAREA') continue;
        if (p && p.closest && p.closest('[data-no-i18n]')) continue;
        var orig = n.nodeValue;
        if (!orig) continue;
        if (nodeLastValue && nodeLastValue.get(n) === orig) continue;
        if (!/[\u4e00-\u9fff]/.test(orig)) {
          if (nodeLastValue) nodeLastValue.set(n, orig);
          continue;
        }
        var next = translateText(orig);
        if (next && next !== orig) {
          n.nodeValue = next;
          if (nodeLastValue) nodeLastValue.set(n, next);
        }
      }

      if (target.querySelectorAll) {
        var els = target.querySelectorAll('[title], [aria-label], [placeholder]');
        for (var i = 0; i < els.length; i++) {
          var el = els[i];
          if (el.closest && el.closest('[data-no-i18n]')) continue;
          ['title', 'aria-label', 'placeholder'].forEach(function (attr) {
            var v = el.getAttribute(attr);
            if (v && /[\u4e00-\u9fff]/.test(v)) {
              var nv = translateText(v);
              if (nv !== v) el.setAttribute(attr, nv);
            }
          });
        }
        var opts = target.querySelectorAll('optgroup[label]');
        for (var k = 0; k < opts.length; k++) {
          var lbl = opts[k].getAttribute('label');
          if (lbl && /[\u4e00-\u9fff]/.test(lbl)) {
            var nlbl = translateText(lbl);
            if (nlbl !== lbl) opts[k].setAttribute('label', nlbl);
          }
        }
      }
    } finally {
      translating = false;
      resumeObservers();
    }
  }

  function injectToolbarButton() {
    if (typeof document === 'undefined' || !document.querySelector) return;
    var tb = document.querySelector('#app .toolbar');
    var setBtn = document.getElementById('settings');
    if (!tb || !setBtn) return;

    var wantText = currentLang === 'en' ? '中' : 'EN';
    var wantTitle = currentLang === 'en' ? '切换回中文' : 'Switch to English';
    var btn = document.getElementById('mdLangBtn');

    if (btn && btn.textContent === wantText && btn.title === wantTitle) return;

    pauseObservers();
    try {
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'mdLangBtn';
        btn.setAttribute('data-no-i18n', '1');
        btn.addEventListener('click', function () {
          setLang(currentLang === 'en' ? 'zh' : 'en');
        });
        tb.insertBefore(btn, setBtn);
      }
      if (btn.textContent !== wantText) btn.textContent = wantText;
      if (btn.title !== wantTitle) {
        btn.title = wantTitle;
        btn.setAttribute('aria-label', wantTitle);
      }
    } finally {
      resumeObservers();
    }
  }

  function injectSettingsToggle() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (!document.documentElement.classList.contains('r60set')) return;
    var refBody = document.getElementById('refBody');
    if (!refBody || refBody.querySelector('.r64lang')) return;

    pauseObservers();
    try {
      var bar = document.createElement('div');
      bar.className = 'r64lang';
      bar.setAttribute('data-no-i18n', '1');
      bar.innerHTML =
        '<b>语言 / Language</b>' +
        '<button type="button" data-r64-lang="zh"' + (currentLang === 'zh' ? ' class="on"' : '') + '>中文</button>' +
        '<button type="button" data-r64-lang="en"' + (currentLang === 'en' ? ' class="on"' : '') + '>English</button>';
      bar.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-r64-lang]');
        if (!b) return;
        var next = b.getAttribute('data-r64-lang');
        if (next !== currentLang) setLang(next);
      });
      refBody.prepend(bar);
    } finally {
      resumeObservers();
    }
  }

  function scheduleFlush() {
    if (flushScheduled || currentLang !== 'en') return;
    flushScheduled = true;
    var raf = global.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    raf(function () {
      flushScheduled = false;
      if (currentLang !== 'en' || !pendingNodes || pendingNodes.size === 0) return;
      var nodes = Array.from(pendingNodes);
      pendingNodes.clear();
      injectToolbarButton();
      injectSettingsToggle();
      for (var i = 0; i < nodes.length; i++) {
        translateNode(nodes[i]);
      }
    });
  }

  function initObservers() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;

    if (!refObserver) {
      refObserver = new MutationObserver(function () {
        if (translating) return;
        injectSettingsToggle();
        if (currentLang === 'en' && pendingNodes) {
          var refEl = document.getElementById('reference');
          if (refEl) { pendingNodes.add(refEl); scheduleFlush(); }
        }
      });
    }

    if (!bodyObserver) {
      bodyObserver = new MutationObserver(function (mutations) {
        if (translating || currentLang !== 'en' || !pendingNodes) return;
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (m.type === 'characterData') {
            pendingNodes.add(m.target);
          } else if (m.addedNodes && m.addedNodes.length) {
            for (var j = 0; j < m.addedNodes.length; j++) {
              var node = m.addedNodes[j];
              if (node.nodeType === 1 || node.nodeType === 3) pendingNodes.add(node);
            }
          }
        }
        if (pendingNodes.size > 0) scheduleFlush();
      });
    }

    resumeObservers();
  }

  function applyLang() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    pauseObservers();
    if (currentLang === 'en') {
      document.documentElement.lang = 'en';
      document.documentElement.dataset.mdLang = 'en';
      document.title = 'MD Command Bar (Test 1.11)';
      injectToolbarButton();
      injectSettingsToggle();
      if (document.body) translateNode(document.body);
    } else {
      document.documentElement.lang = 'zh-CN';
      delete document.documentElement.dataset.mdLang;
      document.title = '镜牢指挥条（测试版 1.11）';
      injectToolbarButton();
      injectSettingsToggle();
    }
    initObservers();
  }

  function setLang(nextLang) {
    var target = nextLang === 'en' ? 'en' : 'zh';
    if (target === currentLang) return;
    currentLang = target;
    try { if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, target); } catch (e) {}

    if (target === 'zh') {
      if (global.location && typeof global.location.reload === 'function') {
        var href = global.location.href || '';
        if (/[?&]lang=en/i.test(href) && global.history && global.history.replaceState) {
          var cleanUrl = href.replace(/([?&])lang=en(&|$)/i, function (_, p1, p2) { return p2 ? p1 : ''; }).replace(/[?&]$/, '');
          global.history.replaceState(null, '', cleanUrl);
        }
        global.location.reload();
      }
      return;
    }

    applyLang();
  }

  function getLang() {
    return currentLang;
  }

  global.MD_I18N = {
    getLang: getLang,
    setLang: setLang,
    translateText: translateText,
    translateNode: translateNode,
    applyLang: applyLang
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', applyLang);
    } else {
      applyLang();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
