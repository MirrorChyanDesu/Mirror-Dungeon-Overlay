'use strict';
// R62z：生成 web/support-passives.js —— 每个人格的“后台被动”（支援被动）
//  中文名称 / 效果 / 简短说明：零协会汉化 LLC_zh-CN/Passives.json（被动编号 = 人格编号 × 100 + 21）
//  人格编号 → wiki 页面名：零协会 EN/Personalities.json（标题 + 罪人名）
//  需要几个什么罪孽（持有 / 共鸣）：wiki 人格页的 passive2；并用 wiki 上的英文被动名和零协会英文名核对，对不上的不写
//  效果里的 [Sinking] 这类关键词：按零协会 BattleKeywords / Bufs 换成中文
// 用法：node tools/gen-support-passives.cjs <零协会文件夹(cn.json en.json enper.json)> <limbus-kb/raw/llc> <输出 web 文件夹>
const fs = require('fs'), path = require('path');
const [LLC, KB, WEB] = process.argv.slice(2);
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')).dataList || [];
const CN = new Map(rd(path.join(LLC, 'cn.json')).map(x => [x.id, x]));
const EN = new Map(rd(path.join(LLC, 'en.json')).map(x => [x.id, x]));
const PER = rd(path.join(LLC, 'enper.json'));
// 关键词中文名
const KW = new Map();
const walk = d => fs.readdirSync(d).flatMap(f => { const q = path.join(d, f); return fs.statSync(q).isDirectory() ? walk(q) : [q]; });
for (const f of walk(path.join(KB, 'CN')).filter(f => /Keywords|Bufs/.test(f) && f.endsWith('.json'))) { try { for (const x of rd(f)) if (x.id && x.name && !KW.has(x.id)) KW.set(x.id, x.name.trim()); } catch {} }
const missKw = new Set();
KW.set('TabExplain', ''); // 只是界面上的“点开说明”标记，不是关键词
const kw = s => String(s || '').replace(/\[([A-Za-z0-9_]+)\]/g, (m, id) => { if (KW.has(id)) return KW.get(id); missKw.add(id); return m; }).replace(/\s+/g, ' ').replace(/([一-鿿）)】])\s+(?=[一-鿿（(【])/g, '$1').trim(); // 关键词图标后面的空格在中文里不要
const SIN = { Wrath: '暴怒', Lust: '色欲', Sloth: '怠惰', Gluttony: '暴食', Gloom: '忧郁', Pride: '傲慢', Envy: '嫉妒' };
const norm = s => s.normalize('NFC').replace(/::\s+/g, '::').replace(/:\s*【/g, ':【').replace(/\s+/g, ' ').trim();
const alt = t => t.replace(/\s+【/g, '【').replace(/】\s+(?=[A-Z])/g, '】'); // 有的页面名 】 后没有空格（食指苦行者），有的有（黄蜂【变调】）
const lc = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const ids = PER.filter(p => p.id && p.name).map(p => ({ id: p.id, title: norm(String(p.title || '').replace(/\n/g, ' ') + ' ' + p.name) }));
  const out = {}, bad = [];
  for (let i = 0; i < ids.length; i += 40) {
    const batch = ids.slice(i, i + 40);
    const u = 'https://limbuscompany.wiki.gg/api.php?action=query&format=json&formatversion=2&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent([...new Set(batch.flatMap(b => [b.title, alt(b.title)]))].join('|'));
    let j; for (let k = 0; k < 4; k++) { await wait(600); const r = await fetch(u, { headers: { 'User-Agent': 'kb-research' } }); if (r.ok) { j = await r.json(); break; } await wait(4000); }
    const page = new Map((j?.query?.pages || []).map(p => [norm(p.title), p]));
    for (const r of j?.query?.redirects || []) if (page.has(norm(r.to))) page.set(norm(r.from), page.get(norm(r.to)));
    for (const b of batch) {
      const c = CN.get(b.id * 100 + 21), e = EN.get(b.id * 100 + 21);
      if (!c) { if (b.id % 100 !== 1) bad.push(b.title + '：零协会没有后台被动'); continue; }
      const p0 = page.get(b.title), p = p0 && !p0.missing ? p0 : page.get(alt(b.title)) || p0, s = p?.revisions?.[0]?.slots?.main?.content || '';
      // passive2={{Passive|名字|sin=..|req=..|sin2=..|req2=.. Owned|效果}}：参数顺序不固定，有的要两种罪孽
      const raw = (s.match(/\|\s*passive2\s*=\s*\{\{Passive\|([^\n]*)/) || [])[1] || '';
      const parts = raw.split('|').map(x => x.trim()), kv = {}, pos = [];
      for (const x of parts) { const q = x.match(/^(sin\d?|req\d?)\s*=\s*(.*)$/i); if (q) kv[q[1].toLowerCase()] = q[2]; else pos.push(x); }
      const pname = (pos[0] || '').replace(/<[^>]+>/g, '');
      const typ = /Res/i.test(kv.req3 || kv.req2 || kv.req || '') ? '共鸣' : '持有';
      const one = (sn, rq) => sn && rq && /\d/.test(rq) ? `${rq.match(/\d+/)[0]} 个${SIN[sn[0].toUpperCase() + sn.slice(1).toLowerCase()] || sn}` : '';
      let req = '';
      if (!p || p.missing) bad.push(b.title + '：wiki 没有这一页');
      else if (!kv.sin) bad.push(b.title + '：wiki 没写罪孽要求');
      else if (e && lc(pname) !== lc(e.name)) bad.push(`${b.title}：被动名对不上（wiki ${pname} / 零协会 ${e.name}），不写罪孽要求`);
      else req = typ + ' ' + [one(kv.sin, kv.req), one(kv.sin2, kv.req2), one(kv.sin3, kv.req3)].filter(Boolean).join(' ＋ ');
      out[p && !p.missing ? norm(p.title) : b.title] = [c.name.trim(), kw(c.desc), kw(c.summary), req];
    }
  }
  const file = path.join(WEB, 'support-passives.js');
  fs.writeFileSync(file, `// 自动生成：node tools/gen-support-passives.cjs（R62z）\n// 每个人格的后台被动：[名称, 效果（零协会汉化）, 简短说明（零协会汉化）, 生效要求（wiki：持有 / 共鸣几个什么罪孽）]\nwindow.MD_SUPPORT_PASSIVES = ${JSON.stringify(out)};\n`, 'utf8');
  console.log('写入', Object.keys(out).length, '个人格；有要求的', Object.values(out).filter(x => x[3]).length);
  if (bad.length) console.log('注意：\n' + bad.join('\n'));
  if (missKw.size) console.log('没找到中文的关键词：', [...missKw].join(' '));
})();
