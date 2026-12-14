'use strict';
// 镜牢通用问号事件（从通用事件池随机出的那些）：用零协会仓库的官方中文事件文本，生成 src/web/md-events.js，供“饰品 / 路线”页搜索
// 只收镜牢 / 镜牢活动卡包的事件文件（不收主线、铁道），只留选项写了效果的事件
// 用法：node tools/gen-md-events.cjs
const fs = require('fs'), path = require('path');
const { KB, SRC } = require('./lib.cjs');
const LLC = path.join(KB, 'raw', 'llc');
const rd = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, '')).dataList || []; } catch { return []; } };
const MD = /^ActionEvents_(Mirror\d*|mowe(-re)?|night-clean-up(-re)?|lcbcheckup(-re)?|tkt|twth|Ycgd|exme)\.json$|^ActionEvents-(walpu\d|cultivation|pilgrimage|tktRe)\.json$/;
const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const nm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/<[^>]*>/g, '').replace(/[^a-z0-9]/g, '');
// 标题：中文 name 为空时，用英文 name 去英文 AbEvents 找同名标题的编号，再取中文标题
const enAct = {}, cnAbById = {}, enAbByTitle = new Map();
for (const f of fs.readdirSync(path.join(LLC, 'EN')).filter(f => /^ActionEvents/.test(f))) for (const x of rd(path.join(LLC, 'EN', f))) enAct[x.id] = x;
for (const f of fs.readdirSync(path.join(LLC, 'CN')).filter(f => /^AbEvents/.test(f))) for (const x of rd(path.join(LLC, 'CN', f))) cnAbById[x.id] = x.title;
for (const f of fs.readdirSync(path.join(LLC, 'EN')).filter(f => /^AbEvents/.test(f))) for (const x of rd(path.join(LLC, 'EN', f))) if (x.title && !enAbByTitle.has(nm(x.title))) enAbByTitle.set(nm(x.title), x.id);
const out = [], seen = new Set(); let titled = 0;
for (const f of fs.readdirSync(path.join(LLC, 'CN')).filter(f => MD.test(f))) {
  for (const x of rd(path.join(LLC, 'CN', f))) {
    const opts = (x.options || []).map(o => [strip(o.message), strip(o.messageDesc)]).filter(o => o[0]);
    if (!opts.some(o => o[1])) continue; // 没有写效果的中间步骤不收
    let t = strip(x.name);
    if (!t) { const en = enAct[x.id]; const id = en && enAbByTitle.get(nm(en.name)); if (id && cnAbById[id]) t = strip(cnAbById[id]); }
    const key = opts.map(o => o.join('>')).join('|'); if (seen.has(key)) continue; seen.add(key);
    if (t) titled++;
    out.push({ o: opts }); // 官方文本的 name 是内部开发用名（有的是韩文），不是游戏里显示的标题，不用
  }
}
fs.writeFileSync(path.join(SRC, 'web', 'md-events.js'), '// 自动生成：node tools/gen-md-events.cjs。镜牢通用问号事件，文字来自零协会汉化的官方事件文本。\nwindow.MD_EVENTS = ' + JSON.stringify(out) + ';\n', 'utf8');
console.log(`事件 ${out.length} 个`);
console.log(out.filter(e => e.o.some(o => /环形垫圈/.test(o[0]))).map(e => JSON.stringify(e)).join('\n'));
