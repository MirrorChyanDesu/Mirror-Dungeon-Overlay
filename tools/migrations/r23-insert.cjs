'use strict';
// 把 r23-block.js.txt 插到 overlay.js 的 “// R14 initialization.” 之前（已插入则跳过）
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', '..', 'src', 'web', 'overlay.js');
let s = fs.readFileSync(file, 'utf8');
if (s.includes('// ===== R23：')) { console.log('R23 已插入，跳过'); process.exit(0); }
const mark = '// R14 initialization.';
if (!s.includes(mark)) throw Error('找不到插入点');
const block = fs.readFileSync(path.join(__dirname, 'r23-block.js.txt'), 'utf8');
s = s.replace(mark, block + mark);
fs.writeFileSync(file, s);
console.log('R23 已插入');
