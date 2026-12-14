// 生成网页版：把 src/web 复制到 dist/web，并加 index.html（GitHub Pages 入口）
const fs=require('fs'),path=require('path');
const SRC=path.join(__dirname,'..','src','web'),OUT=path.join(__dirname,'..','dist','web');
fs.rmSync(OUT,{recursive:true,force:true});fs.cpSync(SRC,OUT,{recursive:true});
fs.copyFileSync(path.join(OUT,'overlay.html'),path.join(OUT,'index.html'));fs.copyFileSync(path.join(OUT,'overlay.html'),path.join(OUT,'pc.html'));
fs.writeFileSync(path.join(OUT,'.nojekyll'),'');
let n=0,b=0;(function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else{n++;b+=fs.statSync(p).size}}})(OUT);
console.log('网页版已生成',OUT,n,'个文件',(b/1048576).toFixed(1)+'MB');

require('./build-update.cjs');
