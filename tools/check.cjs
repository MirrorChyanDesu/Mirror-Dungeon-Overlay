'use strict';
// 检查：1) 所有 JS 语法  2) 工具里的饰品名、卡包名、中英对应是否和资料库(limbus-kb)一致
// 用法：node tools/check.cjs        有语法错误时退出码为 1；名称问题只报告，写到 reports/名称检查.md
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const { SRC, KB, ROOT } = require('./lib.cjs');

// ---------- 1. 语法 ----------
const jsFiles = [path.join(SRC, 'main.cjs'), path.join(SRC, 'preload.cjs'), ...fs.readdirSync(path.join(SRC, 'web')).filter(f => f.endsWith('.js')).map(f => path.join(SRC, 'web', f))];
let syntaxErrors = 0;
for (const f of jsFiles) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { syntaxErrors++; console.log('✗ 语法错误', path.relative(ROOT, f), '\n', String(e.stderr).split('\n').slice(0, 5).join('\n')); }
}
console.log(syntaxErrors ? `语法：${syntaxErrors} 个文件有错` : `语法：${jsFiles.length} 个文件全部通过`);

// ---------- 1b. 隐私：发布内容里不能出现个人邮箱 / 带邮箱名的网址 ----------
// 作者邮箱从 overlay.js 的反馈面板常量 R37_MAIL 读，本文件不写邮箱原文（源码要公开到 GitHub）
const MAIL = (fs.readFileSync(path.join(SRC, 'web', 'overlay.js'), 'utf8').match(/R37_MAIL='([^']+)'/) || [])[1] || '';
const MAIL_USER = MAIL.split('@')[0];
const PRIVATE = [...(MAIL_USER ? [new RegExp(MAIL_USER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')] : []), /wix-site-host\.com/i, /wixstatic\.com/i, /@gmail\.com/i];
const walkFiles = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'assets' ? [] : walkFiles(path.join(d, e.name))) : [path.join(d, e.name)]);
const leaks = [...walkFiles(SRC), ...walkFiles(path.join(ROOT, 'release-extras'))]
  .filter(f => /\.(js|cjs|html|css|json|txt|md|csv|ps1|cmd)$/i.test(f))
  .filter(f => {
    let t = fs.readFileSync(f, 'utf8');
    // 例外（2026-11-28 用户要求）：反馈按钮用的作者邮箱，只允许出现在 overlay.js（反馈面板）和 main.cjs（只放行这个 mailto）
    if (/[\\/]web[\\/]overlay\.js$|[\\/]main\.cjs$/.test(f)) t = t.split(MAIL).join('').split(MAIL.replace(/\./g, '\\.')).join('');
    return PRIVATE.some(re => re.test(t));
  });
if (leaks.length) { syntaxErrors++; console.log('✗ 隐私：以下文件含个人邮箱或带邮箱名的网址：\n  ' + leaks.map(f => path.relative(ROOT, f)).join('\n  ')); }
else console.log('隐私：发布内容里没有个人邮箱');

// ---------- 2. 加载工具数据 ----------
const html = fs.readFileSync(path.join(SRC, 'web', 'overlay.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="\.\/([^"?]+)/g)].map(m => m[1]).filter(f => f !== 'overlay.js');
const win = { addEventListener() {}, location: { protocol: 'file:' } };
const ctx = vm.createContext({ window: win, document: { addEventListener() {}, querySelector() { return null; } }, localStorage: { getItem() { return null; } }, navigator: {}, console });
for (const f of scripts) { try { vm.runInContext(fs.readFileSync(path.join(SRC, 'web', f), 'utf8'), ctx, { filename: f }); } catch (e) { console.log('✗ 数据文件加载失败', f, e.message); syntaxErrors++; } }
const W = win;

// ---------- 3. 资料库 ----------
if (!fs.existsSync(path.join(KB, 'data', 'kb.json'))) { console.log('跳过名称检查：找不到资料库', KB); process.exit(syntaxErrors ? 1 : 0); }
const kb = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const key = s => String(s || '').replace(/[\s·・:：!！,，'’]/g, '').toLowerCase();
const giftCN = new Map(), giftEN = new Map(), packCN = new Map();
for (const g of kb.gifts) { giftCN.set(key(g.cn), g); if (g.en) giftEN.set(key(g.en), g); }
for (const p of kb.packs) if (p.cn) packCN.set(key(p.cn), p);
const manual = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'manual-names.json'), 'utf8')).packs || {};
for (const [en, cn] of Object.entries(manual)) if (!en.startsWith('_')) packCN.set(key(cn), { cn, en });
// 术语对照：写法 → 标准名
const alias = new Map();
const csv = fs.readFileSync(path.join(KB, '术语对照.csv'), 'utf8').replace(/^﻿/, '').split(/\r?\n/).slice(1);
for (const line of csv) {
  const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')) || [];
  const [forms, std, kind, conf] = cells; if (!forms || !std || std.startsWith('(')) continue;
  for (const f of forms.split('/').map(s => s.trim()).filter(Boolean)) if (key(f) !== key(std)) alias.set(key(f), { std, kind, conf, form: f });
}

// ---------- 4. 收集工具里引用的名称 ----------
const refs = { gift: new Map(), pack: new Map() };
const add = (type, name, where) => { name = String(name || '').trim(); if (!name || name.length > 40) return; if (!refs[type].has(name)) refs[type].set(name, new Set()); refs[type].get(name).add(where); };
const VG = W.VIDEO_GUIDES || {}, STORE = W.MD_OVERLAY_STORE || {}, KNOW = W.MD_OVERLAY_KNOWLEDGE || {};
for (const [team, g] of Object.entries(VG)) {
  Object.keys(g.packs || {}).forEach(p => add('pack', p, `video-guides ${team}.packs`));
  (g.floors || []).forEach((f, i) => i > 0 && String(f.target || '').split('：')[0].split(/[／/]/).forEach(p => add('pack', p, `video-guides ${team} 第${i}层 target`)));
}
for (const [team, floors] of Object.entries(STORE)) (floors || []).forEach((s, i) => { if (!s) return; (s.packs || []).forEach(p => add('pack', p, `overlay-store ${team} 第${i}层`)); (s.gifts || []).forEach(x => add('gift', x, `overlay-store ${team} 第${i}层`)); });
Object.keys(KNOW.packs || {}).forEach(p => add('pack', p, 'overlay-knowledge.packs'));
(KNOW.gifts || []).forEach(g => add('gift', g.name, 'overlay-knowledge.gifts'));
for (const [p, r] of Object.entries(W.MD_BURN_ROUTES || {})) { add('pack', p, 'burn-routes'); (r.gifts || []).forEach(x => add('gift', typeof x === 'string' ? x : x.name, `burn-routes ${p}`)); }
Object.keys(W.MD_IMAGE_CATALOG?.packs || {}).forEach(p => add('pack', p, 'image-catalog.packs'));
Object.keys(W.MD_IMAGE_CATALOG?.gifts || {}).forEach(g => add('gift', g, 'image-catalog.gifts'));
(W.MD_SMART_SHOP || []).forEach(s => add('gift', s.name, 'smart-shop'));
Object.values(W.GIFT_AUDIT?.zh || {}).forEach(z => add('gift', z, 'gift-audit.zh'));
for (const src of [W.MD_R7_DATA?.bosses, W.MD_R8_DATA?.bosses]) Object.keys(src || {}).forEach(p => add('pack', p, 'md-r7/r8 bosses'));

// ---------- 5. 比对 ----------
const out = { ok: 0, alias: [], unknown: [], pairing: [] };
for (const [type, map] of Object.entries(refs)) for (const [name, where] of map) {
  const k = key(name), table = type === 'gift' ? giftCN : packCN;
  if (table.has(k)) { out.ok++; continue; }
  const a = alias.get(k);
  if (a) out.alias.push({ type, name, std: a.std, conf: a.conf, kind: a.kind, where: [...where] });
  else out.unknown.push({ type, name, where: [...where] });
}
// 中英对应：工具写的英文名 → 资料库里这个英文名对应的中文名
const pairs = [];
for (const [cn, v] of Object.entries(W.MD_IMAGE_CATALOG?.gifts || {})) if (v?.name) pairs.push([cn, v.name, 'image-catalog']);
for (const [en, cn] of Object.entries(W.GIFT_AUDIT?.zh || {})) pairs.push([cn, en, 'gift-audit']);
for (const g of KNOW.gifts || []) if (g.english) pairs.push([g.name, g.english, 'overlay-knowledge']);
for (const s of W.MD_SMART_SHOP || []) if (s.en) pairs.push([s.name, s.en, 'smart-shop']);
const seenPair = new Set();
for (const [cn, en, where] of pairs) {
  const g = giftEN.get(key(en)); if (!g || key(g.cn) === key(cn)) continue;
  const id = cn + '|' + en; if (seenPair.has(id)) continue; seenPair.add(id);
  out.pairing.push({ cn, en, kbCN: g.cn, where });
}

// ---------- 6. 写报告 ----------
const fmtWhere = w => w.slice(0, 3).join('；') + (w.length > 3 ? ` 等 ${w.length} 处` : '');
const lines = ['# 名称检查报告', '', `生成时间：${new Date().toLocaleString('zh-CN')}　资料库：${path.relative(ROOT, KB)}`, '',
  `- 与资料库一致：${out.ok}`, `- 用了别名或错字（有标准名可替换）：${out.alias.length}`, `- 资料库里查不到：${out.unknown.length}`, `- 中英文对应不一致：${out.pairing.length}`, ''];
lines.push('## 有标准名可替换', '', '| 类型 | 工具里的写法 | 标准名 | 可信度 | 出现位置 |', '|---|---|---|---|---|');
for (const a of out.alias.sort((x, y) => x.type.localeCompare(y.type))) lines.push(`| ${a.type === 'gift' ? '饰品' : '卡包'} | ${a.name} | ${a.std} | ${a.conf} | ${fmtWhere(a.where)} |`);
lines.push('', '## 中英文对应不一致', '', '工具里把这个英文名配成了另一个中文名。多数是灰机wiki和零协会的译名差异。', '', '| 工具中文名 | 英文名 | 资料库中文名 | 出处 |', '|---|---|---|---|');
for (const p of out.pairing) lines.push(`| ${p.cn} | ${p.en} | ${p.kbCN} | ${p.where} |`);
lines.push('', '## 资料库里查不到', '', '可能是：字幕错字、描述文字被当成名字、或资料库还没收录。需要人工判断。', '', '| 类型 | 写法 | 出现位置 |', '|---|---|---|');
for (const u of out.unknown.sort((x, y) => x.type.localeCompare(y.type))) lines.push(`| ${u.type === 'gift' ? '饰品' : '卡包'} | ${u.name} | ${fmtWhere(u.where)} |`);
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
const reportFile = path.join(ROOT, 'reports', '名称检查.md');
fs.writeFileSync(reportFile, lines.join('\n') + '\n', 'utf8');
console.log(`名称：一致 ${out.ok}，可替换 ${out.alias.length}，查不到 ${out.unknown.length}，中英不一致 ${out.pairing.length} → ${path.relative(ROOT, reportFile)}`);
process.exit(syntaxErrors ? 1 : 0);
