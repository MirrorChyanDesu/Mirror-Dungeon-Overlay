'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { KB, SRC } = require('./lib.cjs');

const { packs } = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const rows = fs.readFileSync(path.join(KB, '人格表.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
const identities = rows.map(row => {
  const cells = row.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)
    .map(cell => cell.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim());
  const [id, sinner, name, englishSinner, englishName] = cells;
  return [id, name + ' ' + sinner, englishName + ' ' + englishSinner];
});
const index = {
  identities,
  packs: packs.filter(p => p.cn).map(p => [p.cn, p.en, p.hard])
};
fs.writeFileSync(path.join(SRC, 'web', 'search-catalog.js'),
  '// 自动生成：node tools/gen-search-catalog.cjs\nwindow.MD_SEARCH_CATALOG = ' + JSON.stringify(index) + ';\n');
