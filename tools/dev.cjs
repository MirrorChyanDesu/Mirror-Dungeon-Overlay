'use strict';
// 同步源码并启动软件（开发用，独立的用户数据，不影响你平时用的进度）
// 用法：node tools/dev.cjs          保留上次的开发数据
//       node tools/dev.cjs --fresh  清空开发数据，模拟第一次打开
const lib = require('./lib.cjs');
lib.stop();
lib.sync();
const pid = lib.launch({ fresh: process.argv.includes('--fresh') });
console.log(`已同步 src → runtime 并启动（PID ${pid}），调试端口 ${lib.DEBUG_PORT}`);
