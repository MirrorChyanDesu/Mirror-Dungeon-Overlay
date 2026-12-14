'use strict';
// R40：事件 / 饰品搜索的数据。合并两份资料，生成 src/web/event-search.js：
//  1) 零协会汉化的全部官方事件文本（raw/llc/CN/ActionEvents*，所有文件，不再只收镜牢文件名的）
//  2) wiki 卡包页面整理出的“这个选项具体给哪件饰品”（src/web/pack-events.js，由 gen-pack-events.cjs 生成）
// 每个选项：游戏原文、官方效果说明、具体饰品（有就列）、是否随机
// 用法：node tools/gen-pack-events.cjs 之后再跑 node tools/gen-event-search.cjs
const fs = require('fs'), path = require('path');
const { KB, SRC } = require('./lib.cjs');
const LLC = path.join(KB, 'raw', 'llc');
const rd = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, '')).dataList || []; } catch { return []; } };
const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/[ \t]+/g, ' ').trim();
const firstLine = s => strip(s).split('\n')[0].trim();
const key = s => firstLine(s).replace(/[\s。．.，,！!？?“”"「」…—\-]/g, '');
const kb = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const GIFT_CN = new Set(kb.gifts.map(g => g.cn).filter(Boolean));

// wiki 卡包事件
global.window = {};
require(path.join(SRC, 'web', 'pack-events.js'));
const PE = window.MD_PACK_EVENTS || {};

const events = [];            // {t, p:[卡包], o:[{m, d, g:[饰品], r:'随机说明'|'', s:[检定]}]}
const byOpt = new Map();      // 选项第一行 → [事件, 选项序号]
const evKey = e => e.o.map(o => key(o.m)).join('|');
const byEvKey = new Map();
for (const [pack, list] of Object.entries(PE)) for (const e of list) {
  const opts = (e.opts || e).map(o => ({ m: firstLine(o.zh) || ('选项' + o.n), cond: strip(o.zh).split('\n').slice(1).join(' '), d: o.what || '', g: o.gifts || [], s: o.sins || [], r: /随机/.test(o.what || '') ? (o.kw ? '随机 1 件' + o.kw + '饰品' : '随机饰品') : '', deadly: !!o.deadly, combat: !!o.combat, wiki: true }));
  const ev = { t: (e.title || '').replace(/\s*(选项|饰品 选项)?\s*\(#\d+\)$/, ''), p: [pack], o: opts };
  const k = evKey(ev);
  if (byEvKey.has(k)) { const old = byEvKey.get(k); if (!old.p.includes(pack)) old.p.push(pack); continue; }
  byEvKey.set(k, ev); events.push(ev);
  ev.o.forEach((o, i) => { const kk = key(o.m); if (kk && !byOpt.has(kk)) byOpt.set(kk, [ev, i]); });
}

// 官方标题：中文 name 有中文就用；否则用英文 name 去 AbEvents 找同名标题（同 gen-md-events.cjs）
const nm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/<[^>]*>/g, '').replace(/[^a-z0-9]/g, '');
const enAct = {}, cnAbById = {}, enAbByTitle = new Map();
for (const f of fs.readdirSync(path.join(LLC, 'EN')).filter(f => /^ActionEvents.*\.json$/.test(f))) for (const x of rd(path.join(LLC, 'EN', f))) enAct[x.id] = x;
for (const f of fs.readdirSync(path.join(LLC, 'CN')).filter(f => /^AbEvents.*\.json$/.test(f))) for (const x of rd(path.join(LLC, 'CN', f))) cnAbById[x.id] = x.title;
for (const f of fs.readdirSync(path.join(LLC, 'EN')).filter(f => /^AbEvents.*\.json$/.test(f))) for (const x of rd(path.join(LLC, 'EN', f))) if (x.title && !enAbByTitle.has(nm(x.title))) enAbByTitle.set(nm(x.title), x.id);
const titleOf = x => { const n = strip(x.name); if (n && /[一-鿿]/.test(n) && !/[가-힯]/.test(n)) return n; const en = enAct[x.id]; const id = en && enAbByTitle.get(nm(en.name)); const t = id && cnAbById[id] ? strip(cnAbById[id]) : ''; return /[가-힯_]/.test(t) ? '' : t; };
// 官方效果里点名的饰品：“……”里是饰品名就算
const namedGifts = d => [...String(d).matchAll(/[“"「]([^”"」]+)[”"」]/g)].map(m => m[1].trim()).filter(n => GIFT_CN.has(n));
const isRandom = d => /随机/.test(d) || /获得\d*件[^“"「]{0,12}饰品/.test(d);

let matched = 0, added = 0;
const seenNew = new Set();
for (const f of fs.readdirSync(path.join(LLC, 'CN')).filter(f => /^ActionEvents.*\.json$/.test(f))) for (const x of rd(path.join(LLC, 'CN', f))) {
  const opts = (x.options || []).map(o => ({ raw: strip(o.message), m: firstLine(o.message), d: strip(o.messageDesc) })).filter(o => o.m);
  if (!opts.some(o => o.d)) continue;
  // 能对上 wiki 卡包事件的：补官方效果说明
  const hit = opts.map(o => byOpt.get(key(o.m))).find(Boolean);
  if (hit) {
    const ev = hit[0]; matched++;
    if (!ev.t || /[가-힯_]/.test(ev.t)) ev.t = titleOf(x);
    for (const o of opts) { const w = ev.o.find(z => key(z.m) === key(o.m)); if (w && o.d) w.od = o.d; }
    continue;
  }
  const k = opts.map(o => key(o.m) + '>' + o.d).join('|'); if (seenNew.has(k)) continue; seenNew.add(k);
  const ev = { t: titleOf(x), p: [], o: opts.map(o => { const g = namedGifts(o.d); return { m: o.m, cond: o.raw.split('\n').slice(1).join(' '), od: o.d, g, r: !g.length && isRandom(o.d) ? '随机' : '', s: [] }; }) };
  events.push(ev); added++;
}

// 输出：短字段名，减小文件
const out = events.map(e => ({ t: /[가-힯_]/.test(e.t) ? '' : e.t, p: e.p, o: e.o.map(o => { const r = { m: o.m }; if (o.cond) r.c = o.cond; if (o.od) r.od = o.od; if (o.d && o.wiki) r.d = o.d; if (o.s?.length) r.s = o.s; if (o.g?.length) r.g = o.g; if (o.r) r.r = o.r; if (o.deadly) r.x = 1; if (o.combat) r.f = 1; return r; }) }));
fs.writeFileSync(path.join(SRC, 'web', 'event-search.js'), '// 自动生成：node tools/gen-event-search.cjs。事件文字来自零协会汉化的官方事件文本；具体给哪件饰品来自 wiki 卡包页面。\nwindow.MD_EVENT_SEARCH = ' + JSON.stringify(out) + ';\n', 'utf8');
const nOpt = out.reduce((a, e) => a + e.o.length, 0), nGift = out.reduce((a, e) => a + e.o.filter(o => o.g).length, 0), nRand = out.reduce((a, e) => a + e.o.filter(o => o.r).length, 0);
const gifts = [...new Set(out.flatMap(e => e.o.flatMap(o => o.g || [])))];
console.log(`事件 ${out.length} 个（wiki 卡包 ${events.length - added}，其中对上官方文本 ${matched}；只有官方文本 ${added}）；选项 ${nOpt}，有具体饰品 ${nGift}，随机 ${nRand}；涉及饰品 ${gifts.length} 件`);
console.log(JSON.stringify(out.find(e => e.t === '惩戒鸟')));
console.log(JSON.stringify(out.find(e => e.o.some(o => /你似乎在逃避/.test(o.m)))));
