'use strict';
// 把 wiki 卡包页面里的问号事件（{{AbEvent}} / {{Choice}}）整理成中文，生成 src/web/pack-events.js
// 每个选项：要过什么检定、成功 / 失败给什么（具体饰品名或“随机 1 件某关键词饰品”）、失败会不会阵亡
// 用法：node tools/gen-pack-events.cjs（资料库 ../limbus-kb 更新后重跑）
const fs = require('fs'), path = require('path');
const { KB, SRC } = require('./lib.cjs');
const kb = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const DIR = path.join(KB, 'raw', 'packs');
const SIN = { Wrath: '暴怒', Lust: '色欲', Sloth: '怠惰', Gluttony: '暴食', Gloom: '忧郁', Pride: '傲慢', Envy: '嫉妒' };
const KW = { Burn: '烧伤', Bleed: '流血', Tremor: '震颤', Rupture: '破裂', Sinking: '沉沦', Poise: '呼吸', Charge: '充能', Slash: '斩击', Pierce: '突刺', Blunt: '打击', Keywordless: '无体系' };
const giftByEn = new Map(kb.gifts.map(g => [String(g.en || '').toLowerCase(), g]));
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const giftByNorm = new Map(kb.gifts.map(g => [norm(g.en), g]));
const findGift = en => giftByEn.get(en.toLowerCase()) || giftByNorm.get(norm(en));
const packByPage = new Map(kb.packs.map(p => [norm(p.page), p]));

// 取出一个 {{...}} 的完整内容（处理嵌套）
function block(s, start) { let d = 0; for (let i = start; i < s.length - 1; i++) { if (s[i] === '{' && s[i + 1] === '{') { d++; i++; } else if (s[i] === '}' && s[i + 1] === '}') { d--; i++; if (!d) return s.slice(start, i + 1); } } return s.slice(start); }
function blocksOf(s, name) { const out = []; let i = 0; const key = '{{' + name; while ((i = s.indexOf(key, i)) >= 0) { const b = block(s, i); out.push(b); i += b.length; } return out; }
function topField(b, field) { // 只取第一层的 |field=
  let d = 0; for (let i = 0; i < b.length; i++) { if (b.startsWith('{{', i)) { d++; i++; continue; } if (b.startsWith('}}', i)) { d--; i++; continue; }
    if (d === 1 && b.startsWith('|' + field + '=', i)) { let j = i + field.length + 2, e = 0; for (; j < b.length; j++) { if (b.startsWith('{{', j)) { e++; j++; continue; } if (b.startsWith('}}', j)) { if (!e) break; e--; j++; continue; } if (!e && b[j] === '|') break; } return b.slice(i + field.length + 2, j).trim(); } }
  return ''; }
const clean = s => s.replace(/<br\s*\/?>/g, ' ').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').replace(/'''?/g, '').replace(/\s+/g, ' ').trim();
const sinsIn = s => [...new Set((s.match(/\b(Wrath|Lust|Sloth|Gluttony|Gloom|Pride|Envy)\b/g) || []).map(x => SIN[x]))];
const kwIn = s => { const m = /\b(Burn|Bleed|Tremor|Rupture|Sinking|Poise|Charge|Slash|Pierce|Blunt|Keywordless) E\.G\.O Gift/.exec(s); return m ? KW[m[1]] : ''; };
const giftsIn = s => [...new Set([...s.matchAll(/StatCon\|gift\w*\|([^}|]+)/g)].map(m => m[1].trim()))].map(en => { const g = findGift(en); return g ? g.cn : null; }).filter(Boolean);

// 官方事件文本（零协会仓库 EN / CN，同一编号）：用 wiki 的英文标题、选项文字找到编号，再取中文
const LLC = path.join(KB, 'raw', 'llc');
const rdL = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, '')).dataList || []; } catch { return []; } };
const T = { EN: {}, CN: {} };
for (const d of ['EN', 'CN']) for (const fn of fs.readdirSync(path.join(LLC, d)).filter(x => /Events/.test(x))) for (const x of rdL(path.join(LLC, d, fn))) T[d][x.id] = Object.assign(T[d][x.id] || {}, x);
const nm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/<[^>]*>/g, '').replace(/[^a-z0-9]/g, '');
const byTitle = new Map(), byMsg = new Map();
for (const [id, x] of Object.entries(T.EN)) { if (!T.CN[id]) continue; const t = nm(x.title || x.name); if (t && !byTitle.has(t)) byTitle.set(t, id); (x.options || []).forEach((o, i) => { const k = nm(o.message); if (k) (byMsg.get(k) || byMsg.set(k, []).get(k)).push([id, i]); }); }
let hitT = 0, hitO = 0;
const out = {}; let nEv = 0, nOpt = 0, miss = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.txt'))) {
  const s = fs.readFileSync(path.join(DIR, f), 'utf8'); if (!s.includes('{{Choice')) continue;
  const pack = packByPage.get(norm(f.replace(/\.txt$/, '').replace(/_/g, ' '))); if (!pack) { miss++; continue; }
  const events = [];
  for (const ev of blocksOf(s, 'AbEvent')) {
    const opts = [], evName = clean(topField(ev, 'eventname')); const evId = byTitle.get(nm(evName)); let zhTitle = evId ? (T.CN[evId].title || T.CN[evId].name || '') : '', optEv = '';
    for (let k = 1; k <= 6; k++) {
      const c = topField(ev, 'choice' + k); if (!c || !c.startsWith('{{Choice')) continue;
      const desc = clean(topField(c, 'desc')), all = c;
      const cands = byMsg.get(nm(clean(topField(c, 'choice')))) || []; const pick = cands.find(([id]) => id === evId) || cands[0]; const zhOpt = pick ? (T.CN[pick[0]].options || [])[pick[1]]?.message || '' : ''; if (zhOpt) hitO++; if (pick && !optEv) optEv = pick[0];
      const checks = blocksOf(all, 'SkillCheck');
      const sins = sinsIn(desc + ' ' + checks.map(x => [topField(x, 'sin1'), topField(x, 'sin2'), topField(x, 'sin3')].join(' ')).join(' '));
      const pass = checks.length ? checks.map(x => topField(x, 'passresult') + topField(x, 'passtext').replace(/[^]*?(StatCon\|gift)/, '$1')).join(' ') : topField(c, 'result');
      const fail = checks.map(x => topField(x, 'failresult')).join(' ');
      const gp = giftsIn(pass), gf = giftsIn(fail).filter(n => !gp.includes(n)), gAll = giftsIn(all);
      const kw = kwIn(desc);
      const deadly = /hplose\|100%/.test(fail) || /hplose\|100%/.test(pass);
      let what = '';
      if (gp.length) what = (sins.length ? '检定成功' : '') + (gp.length > 1 ? '可能获得 ' + gp.join(' / ') + '（看结果）' : '获得 ' + gp[0]);
      else if (kw) what = (sins.length ? '检定成功获得' : '获得') + '随机 1 件' + kw + '饰品';
      else if (gAll.length) what = '获得 ' + gAll.join('、');
      else if (/No particular effect/i.test(desc) || !desc) what = '没有特别效果';
      else what = '其他效果（见 wiki）';
      if (gf.length) what += '；失败获得 ' + gf.join('、');
      opts.push({ n: k, zh: zhOpt.replace(/<[^>]*>/g, ''), sins, what, gifts: [...new Set([...gp, ...gf, ...(gp.length || gf.length ? [] : gAll)])], kw, deadly, combat: /StatCon\|combat/.test(fail) });
      nOpt++;
    }
    if (!zhTitle && optEv) zhTitle = T.CN[optEv].title || T.CN[optEv].name || '';
    if (opts.some(o => o.gifts.length || o.kw)) { if (zhTitle) hitT++; events.push({ title: zhTitle.replace(/<[^>]*>/g, ''), opts }); nEv++; }
  }
  if (events.length) out[pack.cn] = events;
}
fs.writeFileSync(path.join(SRC, 'web', 'pack-events.js'), '// 自动生成：node tools/gen-pack-events.cjs。来源：limbuscompany.wiki.gg 各卡包页面的问号事件。\nwindow.MD_PACK_EVENTS = ' + JSON.stringify(out) + ';\n', 'utf8');
console.log(`卡包 ${Object.keys(out).length} 个，事件 ${nEv} 个（中文标题 ${hitT}），选项 ${nOpt} 个（中文选项 ${hitO}）；对不上卡包 ${miss}`);
console.log(Object.keys(out).join('、'));
