'use strict';
// 在正在运行的开发版软件里执行一段脚本，或截图（调试用）
// 用法：node tools/eval.cjs "document.title"
//       node tools/eval.cjs --file 脚本.js
//       node tools/eval.cjs --shot screenshots/x.png
const fs = require('fs');
const lib = require('./lib.cjs');
(async () => {
  const c = await lib.connect(8000);
  try {
    const a = process.argv.slice(2);
    if (a[0] === '--shot') { console.log(await c.screenshot(a[1] || 'screenshots/eval.png')); return; }
    const expr = a[0] === '--file' ? fs.readFileSync(a[1], 'utf8') : a.join(' ');
    const v = await c.eval(expr);
    console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1));
  } finally { c.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
