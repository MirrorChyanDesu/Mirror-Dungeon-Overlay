'use strict';
// 读写 src/web 里 "window.NAME = {JSON}" 形式的数据文件
const fs = require('fs'), path = require('path');
const { SRC } = require('./lib.cjs');
const WEB = path.join(SRC, 'web');
const RE = /^((?:\s*\/\/[^\n]*\n)*)\s*window\.([A-Za-z0-9_]+)\s*=\s*([\s\S]*?);?\s*$/;

function read(file) {
  const text = fs.readFileSync(path.join(WEB, file), 'utf8');
  const m = RE.exec(text); if (!m) throw Error(file + ' 不是 window.X = JSON 格式');
  return { header: m[1], name: m[2], data: JSON.parse(m[3]) };
}
function write(file, { header, name, data }) {
  fs.writeFileSync(path.join(WEB, file), `${header || ''}window.${name} = ${JSON.stringify(data, null, 1)};\n`, 'utf8');
}
const JSON_FILES = ['external-gifts.js', 'image-catalog.js', 'overlay-bosses.js', 'overlay-knowledge.js', 'overlay-store.js', 'smart-shop.js', 'video-guides.js', 'md-r9-guides.js'];
module.exports = { read, write, JSON_FILES, WEB };

if (require.main === module && process.argv[2] === '--format') {
  const assert = require('assert');
  for (const f of JSON_FILES) {
    const before = read(f); write(f, before);
    assert.deepStrictEqual(read(f).data, before.data);
    console.log('已格式化', f);
  }
}
