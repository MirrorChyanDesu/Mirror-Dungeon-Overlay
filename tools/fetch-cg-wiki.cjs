'use strict';
// R76：给“自己做攻略”抓 wiki 资料（人格罪孽属性 / 体系、EGO、卡包 Boss）。
// 原始页面存到 limbus-kb\raw\wiki-cg\（下次不用重抓，加 --refresh 重抓），整理结果写 src/web/custom-guide-wiki.js。
// 用法：node tools/fetch-cg-wiki.cjs [--refresh]
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), WEB = path.join(ROOT, 'src', 'web');
const RAW = path.join(ROOT, '..', 'limbus-kb', 'raw', 'wiki-cg');
const REFRESH = process.argv.includes('--refresh');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; personal-wiki-reader/1.0)' };
const API = 'https://limbuscompany.wiki.gg/api.php?format=json&formatversion=2&';
const wait = ms => new Promise(r => setTimeout(r, ms));
async function api(q) {
  for (let i = 0; i < 6; i++) {
    await wait(500);
    const r = await fetch(API + q, { headers: UA });
    if (r.status === 429) { await wait(5000 * (i + 1)); continue; }
    if (!r.ok) throw Error(r.status + ' ' + q.slice(0, 120));
    return r.json();
  }
  throw Error('429 重试仍失败');
}
// 一次最多 50 页：正文 + 分类
async function pages(titles, tag) {
  fs.mkdirSync(RAW, { recursive: true });
  const file = path.join(RAW, tag + '.json');
  let have = {};
  if (fs.existsSync(file) && !REFRESH) have = JSON.parse(fs.readFileSync(file, 'utf8'));
  const need = titles.filter(t => !have[t]);
  for (let i = 0; i < need.length; i += 50) {
    const batch = need.slice(i, i + 50);
    const q = 'action=query&redirects=1&prop=revisions|categories&rvprop=content&rvslots=main&cllimit=max&titles=' + encodeURIComponent(batch.join('|'));
    let j = await api(q);
    const norm = Object.fromEntries([...(j.query.normalized || []), ...(j.query.redirects || [])].map(x => [x.to, x.from]));
    const got = {};
    for (;;) { // 分类一次给不全，要按 continue 接着拿
      for (const p of j.query.pages) {
        const o = got[p.title] || (got[p.title] = { title: p.title, missing: !!p.missing, text: '', cats: [] });
        if (p.revisions?.[0]?.slots?.main?.content) o.text = p.revisions[0].slots.main.content;
        for (const c of p.categories || []) o.cats.push(c.title.replace(/^Category:/, ''));
      }
      if (!j.continue) break;
      j = await api(q + '&' + Object.entries(j.continue).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'));
    }
    for (const o of Object.values(got)) { let from = o.title; while (norm[from]) from = norm[from]; have[from] = o; }
    process.stdout.write(`  ${tag} ${Math.min(i + 50, need.length)}/${need.length}\n`);
  }
  fs.writeFileSync(file, JSON.stringify(have));
  return have;
}
async function catMembers(cat) {
  const out = []; let cont = '';
  do {
    const j = await api('action=query&list=categorymembers&cmlimit=500&cmtitle=' + encodeURIComponent('Category:' + cat) + cont);
    out.push(...j.query.categorymembers.map(m => m.title));
    cont = j.continue ? '&cmcontinue=' + encodeURIComponent(j.continue.cmcontinue) : '';
  } while (cont);
  return out;
}
const field = (text, name) => { const m = text.match(new RegExp('\\|' + name + '=([^\\n|}]*)')); return m ? m[1].trim() : ''; };
const block = (text, name) => { const i = text.indexOf('|' + name + '={{'); if (i < 0) return ''; let d = 0, j = i + name.length + 2; for (; j < text.length; j++) { if (text.startsWith('{{', j)) { d++; j++; } else if (text.startsWith('}}', j)) { d--; j++; if (!d) break; } } return text.slice(i, j + 1); };
const SIN = { Wrath: '暴怒', Lust: '色欲', Sloth: '怠惰', Gluttony: '暴食', Gloom: '忧郁', Pride: '傲慢', Envy: '嫉妒' };
const KW = { Burn: '烧伤', Bleed: '流血', Tremor: '震颤', Rupture: '破裂', Sinking: '沉沦', Poise: '呼吸', Charge: '充能' };

(async () => {
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(WEB, 'custom-guide-data.js'), 'utf8'), ctx);
  const IDS = ctx.window.MD_CG_IDS;

  // ① 人格：三个技能 + 防御技能的罪孽、伤害类型；体系来自 wiki 分类 “<体系> Identities”
  console.log('人格页面…');
  // 人格表里的英文名和 wiki 标题有时差一个空格 / 符号：先查一次 wiki 搜索找到真标题
  const aliasFile = path.join(RAW, 'identity-titles.json');
  const alias = fs.existsSync(aliasFile) && !REFRESH ? JSON.parse(fs.readFileSync(aliasFile, 'utf8')) : {};
  let idPages = await pages(IDS.map(x => alias[x[2]] || x[2]), 'identities');
  const looseKey = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
  for (const [, , wiki] of IDS) {
    const t = alias[wiki] || wiki; if (idPages[t] && !idPages[t].missing) continue;
    const j = await api('action=query&list=search&srnamespace=0&srlimit=10&srsearch=' + encodeURIComponent(wiki.replace(/[:&]/g, ' ')));
    const hit = j.query.search.map(s => s.title).find(s => looseKey(s) === looseKey(wiki));
    if (hit) alias[wiki] = hit;
  }
  fs.writeFileSync(aliasFile, JSON.stringify(alias, null, 1));
  idPages = await pages(IDS.map(x => alias[x[2]] || x[2]), 'identities');
  for (const [k, v] of Object.entries(alias)) idPages[k] = idPages[v];
  const idInfo = {}, idMiss = [];
  for (const [, , wiki] of IDS) {
    const p = idPages[wiki]; if (!p || p.missing || !p.text) { idMiss.push(wiki); continue; }
    const sk = ['skill1', 'skill2', 'skill3', 'defense'].map(n => block(p.text, n));
    const kws = Object.keys(KW).filter(k => p.cats.includes(k + ' Identities')).map(k => KW[k]);
    const cap = s => s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : '';
    idInfo[wiki] = { r: Number(field(p.text, 'rarity')) || 0, s: sk.map(b => SIN[cap(field(b, 'sin'))] || ''), d: sk.map(b => field(b, 'type')), k: kws };
  }
  console.log(`  人格 ${Object.keys(idInfo).length} / ${IDS.length}，没找到页面 ${idMiss.length}`, idMiss.slice(0, 5));

  // ② EGO：wiki 分类 E.G.O → 罪孽属性 / 等级 / 消耗；中文名按英文名对零协会 Egos*.json（编号 2 + 罪人两位 + 序号）
  console.log('EGO 页面…');
  const egoTitles = await catMembers('E.G.O');
  const egoPages = await pages(egoTitles, 'egos');
  const llc = lang => fs.readdirSync(path.join(ROOT, '..', 'limbus-kb', 'raw', 'llc', lang)).filter(f => /^Egos.*\.json$/.test(f))
    .flatMap(f => JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'limbus-kb', 'raw', 'llc', lang, f), 'utf8').replace(/^﻿/, '')).dataList || []);
  const cnById = Object.fromEntries(llc('CN').map(x => [x.id, x.name]));
  const SINNER_EN = ['Yi Sang', 'Faust', 'Don Quixote', 'Ryōshū', 'Meursault', 'Hong Lu', 'Heathcliff', 'Ishmael', 'Rodion', 'Sinclair', 'Outis', 'Gregor'];
  const enKey = (s, n) => s + '|' + looseKey(n.replace(/[’']/g, "'"));
  const idByEn = {}; for (const x of llc('EN')) idByEn[enKey(Math.floor(x.id / 100) % 100 - 1, x.name)] = x.id;
  const egos = [], egoMiss = [];
  for (const t of egoTitles) {
    const p = egoPages[t]; if (!p || !p.text) continue;
    const s = SINNER_EN.indexOf(field(p.text, 'sinner')); if (s < 0) continue;
    const prefix = field(p.text, 'prefix'), id = idByEn[enKey(s, prefix)];
    const cost = Object.fromEntries(Object.entries(SIN).map(([en, cn]) => [cn, Number(field(p.text, en.toLowerCase() + 'cost')) || 0]).filter(x => x[1]));
    const cap = v => v ? v[0].toUpperCase() + v.slice(1).toLowerCase() : '';
    const e = { s, cn: id && cnById[id] || '', id: id || 0, wiki: t, risk: field(p.text, 'risk').toUpperCase(), sin: SIN[cap(field(p.text, 'affinity'))] || '', cost, base: field(p.text, 'baseego') === '1' };
    if (!e.cn) egoMiss.push(t);
    egos.push(e);
  }
  // 零协会还没有的：先用工具里已有的叫法（ego-pics.js），再不行用下面的暂译
  const pc = { window: {} }; vm.createContext(pc); vm.runInContext(fs.readFileSync(path.join(WEB, 'ego-pics.js'), 'utf8'), pc);
  const known = {}; for (const list of Object.values(pc.window.MD_EGO_PICS || {})) for (const [, show, wiki] of list) known[wiki] = show.replace(/（[^，）]*，?/, '（').replace(/（）$/, '');
  const MANUAL = { 'Move-in Reg. Gregor': '迁入登记（暂译）', 'The Sword Sharpened with Tears Hong Lu': '泪磨之剑（暂译）' };
  for (const e of egos) if (!e.cn) e.cn = known[e.wiki] || MANUAL[e.wiki] || '';
  // EGO 图标：wiki 文件“<页面名> Icon.png”，下载到 assets/wiki/egos/
  const EGO_DIR = path.join(WEB, 'assets', 'wiki', 'egos'); fs.mkdirSync(EGO_DIR, { recursive: true });
  const slug = s => looseKey(s).slice(0, 60);
  const needIcon = egos.filter(e => !fs.existsSync(path.join(EGO_DIR, slug(e.wiki) + '.png')));
  for (let i = 0; i < needIcon.length; i += 50) {
    const b = needIcon.slice(i, i + 50), files = b.map(e => 'File:' + e.wiki + ' Icon.png');
    const j = await api('action=query&prop=imageinfo&iiprop=url&iiurlwidth=96&titles=' + encodeURIComponent(files.join('|')));
    const norm = Object.fromEntries((j.query.normalized || []).map(x => [x.to, x.from]));
    for (const p of j.query.pages) {
      const url = p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url; if (!url) continue;
      const e = b[files.indexOf(norm[p.title] || p.title)]; if (!e) continue;
      await wait(300); const r = await fetch(url, { headers: UA }); if (r.ok) fs.writeFileSync(path.join(EGO_DIR, slug(e.wiki) + '.png'), Buffer.from(await r.arrayBuffer()));
    }
  }
  for (const e of egos) { const f = slug(e.wiki) + '.png'; e.img = fs.existsSync(path.join(EGO_DIR, f)) ? './assets/wiki/egos/' + f : ''; }
  console.log(`  EGO 图标 ${egos.filter(e => e.img).length} / ${egos.length}，还没中文名 ${egos.filter(e => !e.cn).map(e => e.wiki).join('、') || '无'}`);
  const RISK = ['ZAYIN', 'TETH', 'HE', 'WAW', 'ALEPH'];
  egos.sort((a, b) => a.s - b.s || RISK.indexOf(a.risk) - RISK.indexOf(b.risk) || a.id - b.id);
  console.log(`  EGO ${egos.length}，没对上中文名 ${egoMiss.length}`, egoMiss);

  // ③ 卡包 Boss：卡包页“Enemies”表里 {{EnBox|编号}} = 可能的 Boss（{{EnMiniBox}} 是小怪 / 精英，不算）
  //    中文名：零协会 Enemies*.json（同一编号）；头像：wiki Module:EnBox/data 里的 image
  console.log('卡包 Boss…');
  const csvRow = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
  const csv = fs.readFileSync(path.join(ROOT, '..', 'limbus-kb', '卡包表.csv'), 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1).map(csvRow);
  // 卡包表没有的（复刻、新卡包）：用 wiki-images.js 里卡包图的文件名（就是 wiki 页面名）
  const wc = { window: {} }; vm.createContext(wc); vm.runInContext(fs.readFileSync(path.join(WEB, 'wiki-images.js'), 'utf8'), wc);
  const imgName = cn => { const f = (wc.window.MD_WIKI_IMG.packs || {})[cn]; return f ? decodeURIComponent(path.basename(f, '.png')).replace(/_/g, ' ') : ''; };
  const enOf = Object.fromEntries(csv.map(c => [c[0], c[1]]));
  const pageOf = {};
  for (const cn of ctx.window.MD_CG_PACKS) { const n = imgName(cn) || enOf[cn]; if (n) pageOf[cn] = /Theme Pack$/.test(n) ? n : n + ' Theme Pack'; }
  let packPages = await pages(Object.values(pageOf), 'packs');
  // 还找不到的：wiki 搜索（英文名差一个符号的情况）
  for (const cn of ctx.window.MD_CG_PACKS) {
    const t = pageOf[cn]; if (t && packPages[t] && !packPages[t].missing) continue;
    const q = t || enOf[cn] || ''; if (!q) continue;
    const j = await api('action=query&list=search&srnamespace=0&srlimit=5&srsearch=' + encodeURIComponent(q.replace(/[:&"]/g, ' ')));
    const hit = j.query.search.map(s => s.title).find(s => / Theme Pack$/.test(s)); if (hit) pageOf[cn] = hit;
  }
  packPages = await pages(Object.values(pageOf), 'packs');
  // 零协会 Enemies* / AbnormalityGuides*（CN 和 EN 各一份）；镜牢 Boss 编号常常和剧情里不同，所以再按英文名对一次
  const loadNames = lang => { const a = {}, d = path.join(ROOT, '..', 'limbus-kb', 'raw', 'llc', lang);
    for (const f of fs.readdirSync(d).filter(f => /^(Enemies|AbnormalityGuides).*\.json$/.test(f)))
      for (const x of JSON.parse(fs.readFileSync(path.join(d, f), 'utf8').replace(/^﻿/, '')).dataList || []) if (x.name) a[x.id] = x.name;
    return a; };
  const enemyCn = loadNames('CN'), enemyEnLlc = loadNames('EN'), cnByEn = {};
  for (const [id, n] of Object.entries(enemyEnLlc)) if (enemyCn[id] && !cnByEn[looseKey(n)]) cnByEn[looseKey(n)] = enemyCn[id];
  const enData = (await pages(['Module:EnBox/data'], 'enbox'))['Module:EnBox/data'].text;
  const enImg = {}, enEn = {};
  for (const m of enData.matchAll(/\["(\d+)"\]\s*=\s*\{([^}]*)\}/g)) {
    const g = k => (m[2].match(new RegExp(k + '\\s*=\\s*"([^"]*)"')) || [])[1] || '';
    enImg[m[1]] = g('image'); enEn[m[1]] = g('name');
  }
  const bosses = {}, bossIds = new Set(), noCn = new Set();
  for (const cn of ctx.window.MD_CG_PACKS) {
    const p = packPages[pageOf[cn]]; if (!p || !p.text) continue;
    const sec = (p.text.split(/==\s*Enemies\s*==/)[1] || '').split(/\n==[^=]/)[0];
    let ids = [...new Set([...sec.matchAll(/\{\{EnBox\|(\d+)/g)].map(m => m[1]))];
    // 没有单独 Boss、只有“Boss Waves”（几波小怪当 Boss）的卡包：取最后一波
    if (!ids.length && /Boss Waves/.test(sec)) { const waves = sec.split(/\n\|(?=[^-}])/).filter(w => /EnMiniBox/.test(w)); const last = waves[waves.length - 1] || ''; ids = [...new Set([...last.matchAll(/\{\{EnMiniBox\|(\d+)/g)].map(m => m[1]))]; }
    if (!ids.length) continue;
    bosses[cn] = ids;
    for (const id of ids) { bossIds.add(id); if (!enemyCn[id] && !cnByEn[looseKey(enEn[id] || '')]) noCn.add(id + ' ' + (enEn[id] || '?')); }
  }
  const BOSS_DIR = path.join(WEB, 'assets', 'wiki', 'bosses'); fs.mkdirSync(BOSS_DIR, { recursive: true });
  const needB = [...bossIds].filter(id => enImg[id] && !fs.existsSync(path.join(BOSS_DIR, id + '.png')));
  for (let i = 0; i < needB.length; i += 50) {
    const b = needB.slice(i, i + 50), files = b.map(id => 'File:' + enImg[id]);
    const j = await api('action=query&prop=imageinfo&iiprop=url&iiurlwidth=96&titles=' + encodeURIComponent(files.join('|')));
    const norm = Object.fromEntries((j.query.normalized || []).map(x => [x.to, x.from]));
    for (const p of j.query.pages) {
      const url = p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url; if (!url) continue;
      const id = b[files.indexOf(norm[p.title] || p.title)]; if (!id) continue;
      await wait(300); const r = await fetch(url, { headers: UA }); if (r.ok) fs.writeFileSync(path.join(BOSS_DIR, id + '.png'), Buffer.from(await r.arrayBuffer()));
    }
  }
  // 零协会还没收录的新 Boss：同类已有译名的直接用，其余标“暂译”
  const BOSS_MANUAL = {
    'Peccatulum Irae Class 3': '暴怒罪种 3型', 'Revived K Corp. Security (Baton)': '复活的K公司检查站安保人员（警棍）', 'Revived K Corp. Security (Shield)': '复活的K公司检查站安保人员（盾）',
    'Sous Chef': '副厨（暂译）', 'Annette the Alterationist': '改装师安妮特（暂译）', 'Putty': '油灰（暂译）', 'King of Needleworks': '裁缝之王（暂译）',
    'One-leg': '独腿（暂译）', "Le Noir's Brand Manager": '黑派品牌经理（暂译）', "L'Inamovible": '不动者（暂译）', 'The Crimson God [Inchoate Life]': '赤红之神【未成之生】（暂译）',
    'Salvador': '萨尔瓦多（暂译）', 'Yuna': '尤娜（暂译）', 'Philip': '菲利普（暂译）', 'Oscar': '奥斯卡（暂译）', 'Pameli': '帕梅莉（暂译）', 'Pamela': '帕梅拉（暂译）',
    'Volatile Effloresced E.G.O::Waxen Pinion': '易变的开花E.G.O::蜡翼（暂译）', 'Blackthread of the Elden Sea': '古海的黑线（暂译）'
  };
  const enemies = {};
  for (const id of bossIds) enemies[id] = { cn: enemyCn[id] || cnByEn[looseKey(enEn[id] || '')] || BOSS_MANUAL[enEn[id]] || '', en: enEn[id] || '', img: fs.existsSync(path.join(BOSS_DIR, id + '.png')) ? './assets/wiki/bosses/' + id + '.png' : '' };
  console.log(`  有 Boss 资料的卡包 ${Object.keys(bosses).length} / ${ctx.window.MD_CG_PACKS.length}，不同 Boss ${bossIds.size}，头像 ${Object.values(enemies).filter(e => e.img).length}，没中文名 ${noCn.size}`, [...noCn].slice(0, 10));
  console.log('  没 Boss 资料的卡包：', ctx.window.MD_CG_PACKS.filter(c => !bosses[c]).join('、'));

  // ④ 卡包专属问号事件：页面里有 {{Choice}} 的存到 limbus-kb/raw/packs（gen-pack-events.cjs 读这里）；
  //    页面在、但没有事件的记进 noEv，界面上写“没有专属问号事件”而不是“还没收录”
  const noEv = []; let evPages = 0;
  for (const cn of ctx.window.MD_CG_PACKS) {
    const p = packPages[pageOf[cn]]; if (!p || !p.text) continue;
    if (p.text.includes('{{Choice')) { fs.writeFileSync(path.join(ROOT, '..', 'limbus-kb', 'raw', 'packs', p.title.replace(/ /g, '_').replace(/[\\/:*?"<>|]/g, '') + '.txt'), p.text); evPages++; }
    else noEv.push(cn);
  }
  console.log(`  有专属事件的卡包页面 ${evPages}，确认没有的 ${noEv.length}（之后跑 gen-pack-events.cjs、gen-event-search.cjs）`);

  const out = { ids: idInfo, egos, bosses, enemies, noEv };
  fs.writeFileSync(path.join(WEB, 'custom-guide-wiki.js'), `// 自动生成：node tools/fetch-cg-wiki.cjs。资料来自 limbuscompany.wiki.gg。\nwindow.MD_CG_WIKI = ${JSON.stringify(out)};\n`, 'utf8');
  console.log('✓ 写入 src/web/custom-guide-wiki.js');
})().catch(e => { console.error(e); process.exit(1); });
