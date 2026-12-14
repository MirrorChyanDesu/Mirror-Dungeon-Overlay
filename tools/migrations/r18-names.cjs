'use strict';
// R18 一次性迁移：把饰品名、卡包名统一成零协会汉化的译名，并用资料库的真实效果更新饰品详情
// 用法：node tools/migrations/r18-names.cjs        （可重复运行，结果相同）
const fs = require('fs'), path = require('path');
const { KB } = require('../lib.cjs');
const { read, write, WEB } = require('../datafile.cjs');

// ---------- 1. 文字替换表（旧 → 零协会） ----------
// 顺序有讲究：长的、带前缀的先换
const RENAMES = [
  // 饰品
  [/锐利的针线|尖锐的针与线/g, '锐利的针与线'],
  [/脏污的针线/g, '脏污的针与线'],
  [/声望卡/g, '贵宾卡'],
  [/精细分类的药材|(?<![精心])细分类药材/g, '精心分类的药材'],
  [/(?<!紧急授予型)搜查官徽章/g, '紧急授予型搜查官徽章'],
  [/出血性休克/g, '失血性休克'],
  [/六协会大衣|六协会制服/g, '制式服装-六协会'],
  [/秘密食谱|料理秘传书/g, '烹饪秘诀书'],
  [/贪婪气锤/g, '贪婪之锤'],
  [/归乡/g, '归途'],
  [/充能手套/g, '充能式手套'],
  [/可用之处已尽(?!，郁积的憎恶)/g, '可用之处已尽，郁积的憎恶'],
  [/破损的巨剑|破碎的大剑/g, '破碎的巨剑'],
  [/残碎的遗骸/g, '破布'],
  [/泣血纱/g, '拟伤虫'],
  [/破裂的血袋/g, '撕裂的血囊'],
  [/灼热击锤/g, '灼热之锤'],
  [/炼狱炎蝶之梦/g, '地狱蝶之梦'],
  [/金色瓮/g, '金瓮'],
  [/泼水/g, '暴雨'],
  [/创伤护盾/g, '精神屏蔽力场'],
  [/锈蚀的刀(?![柄刃镡])/g, '锈蚀的美工刀'],
  [/最低之星/g, '谷底之星'],
  [/灰归灰/g, '尘归尘'],
  [/破旧的雨伞/g, '破损的雨伞'],
  [/咬合的齿轮|嵌合的齿轮/g, '啮合的齿轮'],
  [/尼克西分歧/g, '辉光变动仪'],
  [/生锈的钟针|生锈钟针/g, '锈蚀的指针'],
  [/蚀刻的钟针|蚀刻钟针/g, '蚀刻的指针'],
  [/褪色表壳/g, '褪色的表壳'],
  [/银色表壳/g, '银色的表壳'],
  [/篆刻的铭文/g, '镌刻的异文'],
  [/怀旧吊坠/g, '追忆吊坠'],
  [/破碎的罗盘/g, '破碎罗盘'],
  [/装饰马蹄铁/g, '马蹄铁饰物'],
  [/([LEYP])型怀表/g, '怀表：Type $1'],
  // 隐藏 Boss 奖励
  [/不完整的预知之眼/g, '不完善的预知眼'],
  [/被遗弃的神谕/g, '遗落的神谕'],
  [/复仇之书·附录/g, '复仇账簿：附录'],
  [/大师的环指化作的艺术品/g, '化为作品的大师指环'],
  // 卡包
  [/无慈悲者/g, '无法去爱'],
  [/(?<!LCB)定期体检复刻/g, 'LCB定期体检复刻'],
  [/(?<!自)黎明后贯穿而来(?!之楔)/g, '自黎明后贯穿而来'], // “黎明后贯穿而来之楔”是技能名，不改
  [/身负重担者(?!们)/g, '身负重担者们'],
  [/圣火洗劫/g, '盛火时节'],
  [/进入某座图书馆的基本藏书/g, '进入某座图书馆的某本藏书'],
  [/20区奇迹复刻/g, '20区的奇迹复刻'],
  [/去海边激·蟹/g, '去·海·边·激·蟹'],
];
// 只在 burn-routes.js 里把英文名换成中文（external-gifts.js 本来就是英文目录，不动）
const EN_TO_CN = [["Mid-range K Corp. Ampule", '量产型K公司安瓿'], ["Kkomi's Mini-Gift", '可米的小小礼物'], ['For You Who Love the City', '献给热爱都市的你'], ['Another Round!', '再来一杯！']];
// 同名两用：资料卡里的是 Thorny Rope Cuffs（荆棘捕绳），商店/启动件里的是 Barbed Lasso（荆棘套索）
const SPLIT = { '荆棘绳套': { 'overlay-knowledge.js': '荆棘捕绳', 'image-catalog.js': '荆棘捕绳', default: '荆棘套索' } };
// 资料库和 wiki 都查不到、也没有被路线引用的条目
const REMOVE = ['强信念', '雾化吸入器β', '非标准电池'];

const SKIP = new Set(['external-gifts.js', 'overlay-sw.js', 'name-migrations.js']);
const files = fs.readdirSync(WEB).filter(f => f.endsWith('.js') && !SKIP.has(f));
const exactPairs = new Map(); // 给存档迁移用：完整旧名 → 新名
let changed = 0;
for (const f of files) {
  const file = path.join(WEB, f);
  let s = fs.readFileSync(file, 'utf8'); const before = s;
  for (const [re, to] of RENAMES) s = s.replace(re, (...m) => { const out = m[0].replace(new RegExp(re.source), to); exactPairs.set(m[0], out); return out; });
  for (const [old, rule] of Object.entries(SPLIT)) { const to = rule[f] || rule.default; s = s.split(old).join(to); }
  if (f === 'burn-routes.js') for (const [en, cn] of EN_TO_CN) s = s.split(`'${en}'`).join(`'${cn}'`).split(`"${en}"`).join(`"${cn}"`);
  if (s !== before) { fs.writeFileSync(file, s, 'utf8'); changed++; console.log('改名', f); }
}
exactPairs.set('荆棘绳套', '荆棘套索');

// ---------- 2. 用资料库更新饰品资料卡 ----------
const kb = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const key = s => String(s || '').replace(/[\s·・:：!！,，'’]/g, '').toLowerCase();
const byCN = new Map(kb.gifts.map(g => [key(g.cn), g])), byEN = new Map(kb.gifts.filter(g => g.en).map(g => [key(g.en), g]));
const recipeOf = new Map(kb.recipes.map(r => [key(r.cnResult), r.cnInputs.join('＋')]));
const know = read('overlay-knowledge.js');
const seen = new Map(); const merged = [];
for (const g of know.data.gifts) {
  if (REMOVE.includes(g.name)) { console.log('删除查不到的饰品', g.name); continue; }
  const k = key(g.name);
  if (seen.has(k)) { const first = seen.get(k); if (!first.english && g.english) Object.assign(first, { ...g, ...first, english: g.english }); console.log('合并重复', g.name); continue; }
  seen.set(k, g); merged.push(g);
}
let synced = 0;
for (const g of merged) {
  const kbg = byCN.get(key(g.name)) || byEN.get(key(g.english));
  if (!kbg) { console.log('资料库里没有', g.name); continue; }
  g.name = kbg.cn; g.english = kbg.en; g.tier = kbg.tier || g.tier; g.tierVerified = Boolean(kbg.tier);
  if (kbg.effect && !kbg.effect.startsWith('（零协会未翻译')) g.description = kbg.effect;
  const recipe = recipeOf.get(key(kbg.cn));
  g.source = recipe ? `固定合成：${recipe}` : kbg.packs ? `卡包：${kbg.packs.replace(/；/g, '、')}` : '通用饰品：战斗奖励、商店、随机合成都可能出现';
  g.dataSource = '名称与效果：零协会汉化 / 灰机wiki；等级与出处：wiki.gg（limbus-kb 2026-11-24）';
  synced++;
}
know.data.gifts = merged;
// 卡包资料里极限层奖励只写了英文名 → 换成中文
const enFix = s => EN_TO_CN.reduce((t, [en, cn]) => t.split(en).join(cn).split(en.replace("'", '’')).join(cn), s);
const walkFix = v => typeof v === 'string' ? enFix(v) : Array.isArray(v) ? v.map(walkFix) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walkFix(x)])) : v;
know.data.packs = walkFix(know.data.packs);
write('overlay-knowledge.js', know);

const cat = read('image-catalog.js');
for (const n of REMOVE) delete cat.data.gifts[n];
write('image-catalog.js', cat);

// ---------- 3. 存档迁移表：老用户本地记录里的旧名自动换成新名 ----------
// 和已有的迁移表合并（重复运行时不丢失之前的条目）
const migFile = path.join(WEB, 'name-migrations.js');
if (fs.existsSync(migFile)) {
  const old = /window\.MD_NAME_MIGRATIONS = (\{[\s\S]*?\});/.exec(fs.readFileSync(migFile, 'utf8'));
  if (old) for (const [a, b] of Object.entries(JSON.parse(old[1]))) if (!exactPairs.has(a)) exactPairs.set(a, b);
}
const pairs = Object.fromEntries([...exactPairs].filter(([a, b]) => a !== b).sort());
fs.writeFileSync(path.join(WEB, 'name-migrations.js'),
`// R18：饰品名、卡包名统一为零协会汉化译名。老版本存档里的旧名在读取时自动换成新名。
window.MD_NAME_MIGRATIONS = ${JSON.stringify(pairs, null, 1)};
window.MD_MIGRATE_SAVED = function (value) {
  const map = window.MD_NAME_MIGRATIONS;
  const fix = v => {
    if (typeof v === 'string') return Object.prototype.hasOwnProperty.call(map, v) ? map[v] : v;
    if (Array.isArray(v)) return [...new Set(v.map(fix))];
    if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) o[fix(k)] = fix(x); return o; }
    return v;
  };
  return fix(value);
};
`, 'utf8');
console.log(`完成：${changed} 个文件改名，${synced} 件饰品资料按资料库更新，存档迁移表 ${Object.keys(pairs).length} 条`);
