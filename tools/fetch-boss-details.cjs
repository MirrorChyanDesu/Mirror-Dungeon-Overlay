'use strict';
// R79：抓取 wiki Boss 面板/抗性/技能 + 零协会官中敌人被动与技能 → src/web/boss-details.js
// 原始缓存保存在 ../limbus-kb/raw/wiki-cg/boss-pages.json 与 ../limbus-kb/raw/llc/{CN,EN}/
// 用法：node tools/fetch-boss-details.cjs [--refresh]
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), WEB = path.join(ROOT, 'src', 'web');
const RAW = path.join(ROOT, '..', 'limbus-kb', 'raw');
const WIKI_RAW = path.join(RAW, 'wiki-cg');
const LLC_RAW = path.join(RAW, 'llc');
const REFRESH = process.argv.includes('--refresh');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; personal-wiki-reader/1.0)' };
const API = 'https://limbuscompany.wiki.gg/api.php?format=json&formatversion=2&';
const GH_TREE = 'https://api.github.com/repos/LocalizeLimbusCompany/LocalizeLimbusCompany/git/trees/main?recursive=1';
const GH_RAW = 'https://raw.githubusercontent.com/LocalizeLimbusCompany/LocalizeLimbusCompany/main/';
const wait = ms => new Promise(r => setTimeout(r, ms));

async function fetchJson(url) {
  for (let i = 0; i < 5; i++) {
    await wait(250);
    const r = await fetch(url, { headers: UA });
    if (r.status === 429 || r.status === 403) { await wait(3000 * (i + 1)); continue; }
    if (!r.ok) throw Error(r.status + ' ' + url.slice(0, 140));
    return r.json();
  }
  throw Error('请求失败: ' + url.slice(0, 120));
}

async function fetchWikiPages(titles) {
  fs.mkdirSync(WIKI_RAW, { recursive: true });
  const file = path.join(WIKI_RAW, 'boss-pages.json');
  let have = {};
  if (fs.existsSync(file) && !REFRESH) have = JSON.parse(fs.readFileSync(file, 'utf8'));
  const need = [...new Set(titles)].filter(t => t && !have[t]);
  for (let i = 0; i < need.length; i += 50) {
    const batch = need.slice(i, i + 50);
    const q = 'action=query&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(batch.join('|'));
    const j = await fetchJson(API + q);
    const norm = Object.fromEntries([...(j.query.normalized || []), ...(j.query.redirects || [])].map(x => [x.to, x.from]));
    for (const p of j.query.pages || []) {
      const o = { title: p.title, missing: !!p.missing, text: p.revisions?.[0]?.slots?.main?.content || '' };
      let from = o.title;
      while (norm[from]) from = norm[from];
      have[from] = o;
      have[o.title] = o;
    }
    console.log(`  wiki boss-pages ${Math.min(i + 50, need.length)}/${need.length}`);
  }
  fs.writeFileSync(file, JSON.stringify(have));
  return have;
}

async function ensureLlcEnemyFiles() {
  const cnDir = path.join(LLC_RAW, 'CN'), enDir = path.join(LLC_RAW, 'EN');
  fs.mkdirSync(cnDir, { recursive: true }); fs.mkdirSync(enDir, { recursive: true });
  const wantRe = /^(EN|LLC_zh-CN)\/(Passives|Skills)(?:_Enemy|_Abnormality).*\.json$/i;
  const existingCn = fs.readdirSync(cnDir).filter(f => /^(Passives|Skills)(?:_Enemy|_Abnormality)/i.test(f));
  const existingEn = fs.readdirSync(enDir).filter(f => /^(Passives|Skills)(?:_Enemy|_Abnormality)/i.test(f));
  if (!REFRESH && existingCn.length >= 75 && existingEn.length >= 75) return;

  console.log('获取 LocalizeLimbusCompany 敌人与异想体被动/技能列表…');
  const tree = await fetchJson(GH_TREE);
  const targets = (tree.tree || []).map(x => x.path).filter(p => wantRe.test(p));

  const missing = targets.filter(p => {
    const langDir = p.startsWith('EN/') ? enDir : cnDir;
    const base = path.basename(p);
    return REFRESH || !fs.existsSync(path.join(langDir, base));
  });
  console.log(`  需下载零协会/EN 敌人+异想体文本 ${missing.length} / ${targets.length}`);
  for (let i = 0; i < missing.length; i += 10) {
    const chunk = missing.slice(i, i + 10);
    await Promise.all(chunk.map(async p => {
      const langDir = p.startsWith('EN/') ? enDir : cnDir;
      const base = path.basename(p);
      const r = await fetch(GH_RAW + encodeURI(p), { headers: UA });
      if (r.ok) {
        const txt = await r.text();
        fs.writeFileSync(path.join(langDir, base), txt, 'utf8');
      }
    }));
    if (i + 10 < missing.length) await wait(120);
  }
}

const looseKey = s => String(s || '').toLowerCase().replace(/<[^>]*>/g, '').replace(/[’']/g, '').replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '');
let KW_CN = {};
const cleanText = s => String(s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<[^>]*>/g, '')
  .replace(/\[([A-Za-z0-9_:-]+)\]/g, (m, id) => {
    const cleanId = id.split(':')[0];
    if (KW_CN[id]) return '「' + KW_CN[id] + '」';
    if (KW_CN[cleanId]) return '「' + KW_CN[cleanId] + '」';
    return '「特殊效果」';
  })
  .replace(/\\n|\r?\n+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

function loadLlcPairs(prefixRegex) {
  const load = (dir) => {
    const map = new Map();
    if (!fs.existsSync(dir)) return map;
    for (const f of fs.readdirSync(dir).filter(f => prefixRegex.test(f))) {
      try {
        const raw = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '');
        const list = JSON.parse(raw).dataList || [];
        for (const item of list) {
          if (item && item.id != null) map.set(String(item.id), item);
        }
      } catch {}
    }
    return map;
  };
  const enById = load(path.join(LLC_RAW, 'EN'));
  const cnById = load(path.join(LLC_RAW, 'CN'));
  const byEnName = new Map();
  for (const [id, en] of enById) {
    const cn = cnById.get(id);
    if (!cn || !cn.name) continue;
    const k = looseKey(en.name);
    if (!k) continue;
    // Also store cleaned levelList[0].name if skills
    const cnName = cleanText(cn.name);
    const cnDesc = cleanText(cn.desc || '');
    if (!byEnName.has(k) || (!byEnName.get(k).desc && cnDesc)) {
      byEnName.set(k, { id, name: cnName, desc: cnDesc });
    }
  }
  // Support Skills where name/desc may sit inside levelList[0]
  if (/Skills/i.test(prefixRegex.source)) {
    for (const [id, en] of enById) {
      const cn = cnById.get(id);
      if (!cn) continue;
      const enLev = (en.levelList && en.levelList[0]) || en;
      const cnLev = (cn.levelList && cn.levelList[0]) || cn;
      const k = looseKey(enLev.name || en.name);
      const cnName = cleanText(cnLev.name || cn.name);
      if (!k || !cnName) continue;
      if (!byEnName.has(k)) byEnName.set(k, { id, name: cnName, desc: cleanText(cnLev.desc || cn.desc || '') });
    }
  }
  return byEnName;
}

// Extract balanced {{Template ...}} blocks cleanly (supports alternation e.g. 'ABInfo|ABPage|ENPage')
function extractTemplates(text, tmplName) {
  const out = [];
  const re = new RegExp('\\{\\{\\s*(?:' + tmplName + ')\\b(?![/\\w])', 'gi');
  let m;
  while ((m = re.exec(text)) !== null) {
    let i = m.index, d = 0;
    for (; i < text.length; i++) {
      if (text.startsWith('{{', i)) { d++; i++; }
      else if (text.startsWith('}}', i)) { d--; i++; if (!d) { out.push({ start: m.index, text: text.slice(m.index, i + 1) }); break; } }
    }
  }
  return out;
}

function topLevelFields(tmplText) {
  // Parse top-level |key=val AND positional args (_pos[]) inside {{ ... }} ignoring nested {{...}}
  const inner = tmplText.replace(/^\{\{[^\n|}]*/, '').replace(/\}\}$/, '');
  const fields = { _pos: [] };
  let depth = 0, cur = '';
  const push = seg => {
    const t = seg.trim();
    if (!t) return;
    const eq = t.indexOf('=');
    const keyPart = eq > 0 ? t.slice(0, eq).trim() : '';
    if (eq > 0 && /^[a-zA-Z0-9_ -]+$/.test(keyPart)) {
      fields[keyPart.toLowerCase()] = t.slice(eq + 1).trim();
    } else {
      fields._pos.push(t);
    }
  };
  for (let i = 0; i < inner.length; i++) {
    if (inner.startsWith('{{', i) || inner.startsWith('[[', i)) { depth++; cur += inner.slice(i, i + 2); i++; continue; }
    if ((inner.startsWith('}}', i) || inner.startsWith(']]', i)) && depth > 0) { depth--; cur += inner.slice(i, i + 2); i++; continue; }
    if (inner[i] === '|' && depth === 0) { push(cur); cur = ''; continue; }
    cur += inner[i];
  }
  push(cur);
  return fields;
}

const RISK_ZH = { ZAYIN: 'ZAYIN', TETH: 'TETH', HE: 'HE', WAW: 'WAW', ALEPH: 'ALEPH', human: '', danger: '高危头目', Undef: '', '-': '', '???': '' };
const SIN_ZH = { wrath: '暴怒', lust: '色欲', sloth: '怠惰', gluttony: '暴食', gloom: '忧郁', pride: '傲慢', envy: '嫉妒' };
const TYPE_ZH = { slash: '斩击', pierce: '突刺', blunt: '打击', guard: '防御', evade: '闪避', counter: '反击' };
const PART_ZH = {
  body: '本体', mainbody: '本体', torso: '躯干', head: '头部', core: '核心',
  leftarm: '左臂', rightarm: '右臂', arm: '手臂', arms: '双臂',
  lefthand: '左手', righthand: '右手', hand: '手部', leftleg: '左腿', rightleg: '右腿', leg: '腿部', legs: '双腿',
  leftwing: '左翼', rightwing: '右翼', wing: '羽翼', wings: '双翼',
  weapon: '武器', sword: '剑身', blade: '刀刃', greatsword: '大剑', shield: '盾牌', hammer: '大锤', lance: '长枪',
  lantern: '提灯', bell: '铜铃', wheel: '轮盘', coffin: '棺椁', crown: '冠冕', mask: '面具', cloak: '披风',
  scissors: '剪刀', umbrella: '雨伞', mirror: '镜面', claw: '利爪', claws: '双爪', tail: '尾部',
  eye: '眼部', eyes: '眼部', mouth: '口部', jaw: '下颚', chest: '胸部', heart: '心脏', back: '背部',
  shell: '外壳', armor: '装甲', candle: '蜡烛', candles: '蜡烛', rose: '玫瑰', flower: '花苞', petals: '花瓣',
  root: '根部', roots: '根须', branch: '枝干', horn: '角部', horns: '双角', thread: '丝线', threads: '丝线',
  sack: '麻袋', tentacle: '触手', tentacles: '触手', cage: '牢笼', orb: '宝珠', ring: '指环'
};

function partCnName(raw, fallbackCn, idx) {
  const s = cleanText(raw);
  const k = s.toLowerCase().replace(/[^a-z]/g, '');
  if (PART_ZH[k]) return PART_ZH[k];
  if (/[\u4e00-\u9fa5]/.test(s) && !/[a-zA-Z]{2,}/.test(s)) return s;
  if (fallbackCn && /[\u4e00-\u9fa5]/.test(fallbackCn) && idx === 1) return fallbackCn;
  return idx === 1 ? '本体' : '部位 ' + idx;
}

const cleanNumStr = s => String(s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{[^}]*\}\}/g, '').trim();
const num = s => { const m = cleanNumStr(s).match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; };
const resVal = s => { const m = cleanNumStr(s).match(/\d+(?:\.\d+)?/); return m ? Number(parseFloat(m[0]).toFixed(2)) : 1; };

function stripWiki(s) {
  return cleanText(
    String(s || '')
      .replace(/<br\s*\/?>/gi, '；')
      .replace(/\{\{(?:SkillCon|StatusEffect|Keyword|Icons)\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
      .replace(/\{\{[^}]*\}\}/g, '')
      .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
      .replace(/'''?/g, '')
  );
}

(async () => {
  const wkCtx = { window: {} }; vm.createContext(wkCtx);
  vm.runInContext(fs.readFileSync(path.join(WEB, 'custom-guide-wiki.js'), 'utf8'), wkCtx);
  const enemiesMeta = wkCtx.window.MD_CG_WIKI.enemies || {};
  const bossIds = Object.keys(enemiesMeta);

  const obCtx = { window: {} }; vm.createContext(obCtx);
  vm.runInContext(fs.readFileSync(path.join(WEB, 'overlay-bosses.js'), 'utf8'), obCtx);
  const hiddenTips = {};
  for (const h of (obCtx.window.MD_OVERLAY_BOSSES && obCtx.window.MD_OVERLAY_BOSSES.hidden) || []) {
    if (h && h.name && h.danger) hiddenTips[h.name] = h.danger;
  }

  // Load EnBox metadata
  const enboxTxt = JSON.parse(fs.readFileSync(path.join(WIKI_RAW, 'enbox.json'), 'utf8'))['Module:EnBox/data'].text;
  const enbox = {};
  for (const m of enboxTxt.matchAll(/\["(\d+)"\]\s*=\s*\{([^}]*)\}/g)) {
    const g = k => (m[2].match(new RegExp(k + '\\s*=\\s*"([^"]*)"')) || [])[1] || '';
    enbox[m[1]] = { risk: g('risk'), page: g('page'), name: g('name') };
  }

  // Load BattleKeywords CN so [Laceration] -> 「流血」 etc.
  for (const f of fs.readdirSync(path.join(LLC_RAW, 'CN'))) {
    if (/^BattleKeywords.*\.json$/.test(f)) {
      const list = JSON.parse(fs.readFileSync(path.join(LLC_RAW, 'CN', f), 'utf8').replace(/^\uFEFF/, '')).dataList || [];
      for (const x of list) if (x && x.id && x.name) KW_CN[String(x.id)] = String(x.name).replace(/<[^>]*>/g, '').trim();
    }
  }

  // Load LLC Chinese Enemies (for part desc) & AbnormalityGuides (for codeName & story fallback)
  const llcEnemies = {}, llcAbnorm = {};
  for (const f of fs.readdirSync(path.join(LLC_RAW, 'CN'))) {
    if (/^Enemies.*\.json$/.test(f)) {
      const list = JSON.parse(fs.readFileSync(path.join(LLC_RAW, 'CN', f), 'utf8').replace(/^\uFEFF/, '')).dataList || [];
      for (const x of list) if (x && x.id != null) llcEnemies[String(x.id)] = x;
    } else if (/^AbnormalityGuides.*\.json$/.test(f)) {
      const list = JSON.parse(fs.readFileSync(path.join(LLC_RAW, 'CN', f), 'utf8').replace(/^\uFEFF/, '')).dataList || [];
      for (const x of list) if (x && x.name) llcAbnorm[x.name.replace(/\s+/g, '')] = x;
    }
  }

  const baseTitles = bossIds.map(id => (enbox[id] && enbox[id].page ? enbox[id].page.split('#')[0] : '')).filter(Boolean);
  const wikiPages = await fetchWikiPages(baseTitles);
  await ensureLlcEnemyFiles();

  const cnPassives = loadLlcPairs(/^Passives(?:_Enemy|_Abnormality)/i);
  const cnSkills = loadLlcPairs(/^Skills(?:_Enemy|_Abnormality)/i);

  const out = {};
  let withStats = 0, withParts = 0, withPassives = 0, withSkills = 0;

  for (const id of bossIds) {
    const meta = enemiesMeta[id] || {};
    const box = enbox[id] || {};
    const baseTitle = box.page ? box.page.split('#')[0] : '';
    const anchor = box.page && box.page.includes('#') ? box.page.split('#').slice(1).join('#') : '';
    const pageObj = baseTitle ? wikiPages[baseTitle] : null;
    const text = (pageObj && pageObj.text) || '';

    const riskRaw = box.risk || '';
    const risk = Object.prototype.hasOwnProperty.call(RISK_ZH, riskRaw) ? RISK_ZH[riskRaw] : '';
    const cleanCn = String(meta.cn || '').replace(/（暂译）$/, '');
    const ab = llcAbnorm[cleanCn.replace(/\s+/g, '')] || null;
    const tip = hiddenTips[cleanCn] || '';

    // Find matching {{ABInfo}} / {{ABPage}} / {{ENPage}} / {{AbnormalitiesInfo}} / {{EnemyInfo}} block
    let abBlockText = '';
    if (text) {
      const blocks = extractTemplates(text, 'ABInfo|ABPage|ENPage|AbnormalitiesInfo|EnemyInfo');
      if (blocks.length) {
        let hit = blocks.find(b => {
          const f = topLevelFields(b.text);
          return String(f.id || '').trim() === String(id);
        });
        if (!hit && anchor) {
          const mdIdx = text.search(/==[^=\n]*Mirror Dungeon[^=\n]*==/i);
          if (mdIdx >= 0) hit = blocks.find(b => b.start >= mdIdx);
        }
        abBlockText = (hit || blocks[0]).text;
      }
    }

    const entry = { cn: meta.cn || '' };
    if (risk) entry.risk = risk;
    const flds = abBlockText ? topLevelFields(abBlockText) : {};

    const code = cleanText(flds.abnocode || (ab && ab.codeName) || '');
    if (code && !/undef/i.test(code) && !/[a-z]{3,}/i.test(code)) entry.code = code;

    // Risk from abnorisk if not set from EnBox
    if (!entry.risk && flds.abnorisk) {
      const rm = flds.abnorisk.toUpperCase().match(/\b(ZAYIN|TETH|HE|WAW|ALEPH)\b/);
      if (rm) entry.risk = rm[1];
    }

    // Parts (ABInfo/ABPage parts OR top-level ENPage resists)
    const parts = [];
    const partKeys = Object.keys(flds).filter(k => /^abnoparts\d*$/.test(k)).sort((a, b) => (Number(a.slice(9)) || 0) - (Number(b.slice(9)) || 0));
    const fallbackPartDesc = llcEnemies[id] && llcEnemies[id].desc ? cleanText(llcEnemies[id].desc) : '';
    for (let pi = 0; pi < partKeys.length; pi++) {
      const pt = flds[partKeys[pi]];
      const pf = topLevelFields(pt);
      if (!pf.slash && !pf.pierce && !pf.blunt && !pf.hp) continue;
      const pEntry = {
        n: partCnName(pf.partsname || '', fallbackPartDesc, pi + 1),
        phys: [resVal(pf.slash), resVal(pf.pierce), resVal(pf.blunt)],
        sins: [resVal(pf.wrath), resVal(pf.lust), resVal(pf.sloth), resVal(pf.gluttony), resVal(pf.gloom), resVal(pf.pride), resVal(pf.envy)]
      };
      const php = num(pf.hp);
      if (php) pEntry.hp = php;
      parts.push(pEntry);
    }
    if (!parts.length && (flds.slash || flds.pierce || flds.blunt)) {
      const topHp = num(flds.hp);
      const pEntry = {
        n: fallbackPartDesc && /[\u4e00-\u9fa5]/.test(fallbackPartDesc) ? fallbackPartDesc : '本体',
        phys: [resVal(flds.slash), resVal(flds.pierce), resVal(flds.blunt)],
        sins: [resVal(flds.wrath), resVal(flds.lust), resVal(flds.sloth), resVal(flds.gluttony), resVal(flds.gloom), resVal(flds.pride), resVal(flds.envy)]
      };
      if (topHp) pEntry.hp = topHp;
      parts.push(pEntry);
    }

    const mainHp = num(flds.hp) || (parts[0] && parts[0].hp) || null;
    if (mainHp) entry.hp = mainHp;
    const firstPartFields = partKeys[0] ? topLevelFields(flds[partKeys[0]]) : {};
    const spd = cleanText(flds.speed || firstPartFields.speed || '');
    if (spd && /^[\d\s~-]+$/.test(spd)) entry.spd = spd;
    const stg = [num(flds.stagger1 || firstPartFields.stagger1), num(flds.stagger2 || firstPartFields.stagger2), num(flds.stagger3 || firstPartFields.stagger3)].filter(x => x != null && x > 0);
    if (stg.length) entry.stg = stg;
    if (parts.length) { entry.parts = parts; withParts++; }
    if (entry.hp || parts.length) withStats++;

    // Collect any passive/skill blocks from both top-level flds and nested abnopartsN fields
    const extraBlocks = partKeys.map(k => topLevelFields(flds[k]));
    const collectKeyed = (rx, sortNum) => {
      const vals = [];
      for (const src of [flds, ...extraBlocks]) {
        const ks = Object.keys(src).filter(k => rx.test(k)).sort((a, b) => sortNum(a) - sortNum(b));
        for (const k of ks) if (src[k]) vals.push(src[k]);
      }
      return vals;
    };

    // Passives (strictly only emit if Chinese localization exists)
    const passives = [];
    const seenP = new Set();
    for (const rawP of collectKeyed(/^passive\d+$/, k => Number(k.slice(7)))) {
      const pBlocks = extractTemplates(rawP, 'Passive');
      const items = pBlocks.length ? pBlocks.map(b => topLevelFields(b.text)) : [{ name: stripWiki(rawP.split(/<br/i)[0]) }];
      for (const pf of items) {
        const enName = stripWiki(pf.name || (pf._pos && pf._pos[0]) || '');
        if (!enName) continue;
        const hit = cnPassives.get(looseKey(enName));
        if (!hit || !hit.name || seenP.has(hit.name)) continue;
        seenP.add(hit.name);
        let desc = hit.desc || '';
        if (desc.length > 72) desc = desc.slice(0, 70) + '…';
        passives.push(desc ? [hit.name, desc] : [hit.name]);
        if (passives.length >= 6) break;
      }
      if (passives.length >= 6) break;
    }
    if (passives.length) { entry.passives = passives; withPassives++; }

    // Skills (strictly only emit if Chinese localization exists)
    const skills = [];
    const seenS = new Set();
    const wikiSkillNames = new Set();
    for (const rawS of collectKeyed(/^skill\d+$/, k => Number(k.slice(5)))) {
      const sBlocks = extractTemplates(rawS, 'Skill');
      for (const sb of sBlocks) {
        const sf = topLevelFields(sb.text);
        const enName = stripWiki(sf.name || '');
        if (!enName) continue;
        wikiSkillNames.add(looseKey(enName));
        if (skills.length >= 8) continue;
        const hit = cnSkills.get(looseKey(enName));
        if (!hit || !hit.name || seenS.has(hit.name)) continue;
        seenS.add(hit.name);
        const sin = SIN_ZH[cleanText(sf.sin || '').toLowerCase()] || '';
        const tp = TYPE_ZH[cleanText(sf.type || '').toLowerCase()] || '';
        const coins = num(sf.coin) || 0;
        skills.push([hit.name, sin, tp, coins]);
      }
    }
    if (skills.length) { entry.skills = skills; withSkills++; }
    if (wikiSkillNames.size > skills.length && skills.length < 8) entry.skTotal = wikiSkillNames.size;

    if (tip) entry.tip = tip;
    out[id] = entry;
  }

  const dest = path.join(WEB, 'boss-details.js');
  fs.writeFileSync(dest, `// 自动生成：node tools/fetch-boss-details.cjs（R79 卡包 Boss 详细面板与零协会官中被动/技能）\nwindow.MD_BOSS_DETAILS = ${JSON.stringify(out)};\n`, 'utf8');
  console.log(`✓ boss-details.js：总 Boss ${bossIds.length}，面板/抗性 ${withParts}（基础数值 ${withStats}），官中被动 ${withPassives}，官中技能 ${withSkills}`);
})();
