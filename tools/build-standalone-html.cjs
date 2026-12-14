
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { KB, SRC } = require('./lib.cjs');

const web = path.join(SRC, 'web');
const output = process.argv[2];
if (!output) throw Error('请指定输出 HTML 的路径。');
const read = file => fs.readFileSync(path.join(web, file), 'utf8');
const mime = { '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp' };
const assets = {};
function walk(directory) {
  for (const item of fs.readdirSync(path.join(web, directory), {withFileTypes:true})) {
    const name = directory + '/' + item.name;
    if (item.isDirectory()) walk(name);
    else if (mime[path.extname(name)]) addAsset(name);
  }
}
function addAsset(name) {
  const bytes = fs.readFileSync(path.join(web, name));
  const type = mime[path.extname(name)];
  const valid = type==='image/png' ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : type==='image/jpeg' ? bytes[0]===255 && bytes[1]===216
    : bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP';
  if (!valid) throw Error('图片格式异常：'+name);
  assets[name] = [type, bytes.toString('base64')];
}
walk('assets');
for (const name of fs.readdirSync(web)) if (mime[path.extname(name)]) addAsset(name);

const context = vm.createContext({window:{}});
for (const name of ['image-catalog','wiki-images','identity-images','ego-images','identity-atlas-data','external-gifts']) {
  vm.runInContext(read(name+'.js'), context);
}
const data = context.window;
const kb = JSON.parse(fs.readFileSync(path.join(KB,'data','kb.json'),'utf8'));
const local = source => String(source||'').replace(/^\.\//,'');
const known = (...sources) => sources.map(local).find(source=>Object.hasOwn(assets,source));
const aliases = {};
const missing = [];
function record(kind, name, remote, file) {
  if (!file) missing.push(kind+'：'+name);
  else if (remote && /^https?:/.test(remote)) aliases[remote.split(/[?#]/)[0]]=file;
}
for (const g of kb.gifts) {
  const existing = data.MD_IMAGE_CATALOG.gifts[g.cn];
  const file = known(data.MD_WIKI_IMG.gifts[g.cn],existing?.cache);
  for (const remote of new Set([g.img,existing?.remote])) record('饰品',g.cn||g.en,remote,file);
}
for (const p of kb.packs) {
  const existing=data.MD_IMAGE_CATALOG.packs[p.cn];
  record('卡包',p.cn||p.en,p.img,known(data.MD_WIKI_PACK_IMG(p.cn),existing?.cache,existing?.original));
}
for (const [kind, entries] of [['头像',data.MD_IDENTITY_IMG],['E.G.O',data.MD_EGO_IMG]]) {
  for (const [name, source] of Object.entries(entries)) record(kind,name,source,known(source));
}
let skills=0;
const atlasNames=[];
for (const entry of Object.values(data.MD_IDENTITY_ATLAS)) {
  atlasNames.push(entry.cn);
  for (const skill of entry.skills) {
    if (/^data:image\/(?:png|webp|jpeg);base64,/.test(skill.image||'')) skills++;
    else missing.push('技能：'+entry.cn+' / '+skill.name);
  }
}
if (missing.length) throw Error([...new Set(missing)].join('\n'));

const runtime = String.raw`
(() => {
  const urls = new Map();
  function resolve(input) {
    const value=String(input||'');
    const key=aliases[value.split(/[?#]/)[0]]||value.replace(/^\.\//,'');
    const asset=assets[key];
    if (!asset) return '';
    if (!urls.has(key)) {
      const bytes=Uint8Array.from(atob(asset[1]),ch=>ch.charCodeAt(0));
      urls.set(key,URL.createObjectURL(new Blob([bytes],{type:asset[0]})));
    }
    return urls.get(key);
  }
  window.MD_STANDALONE_IMAGE = resolve;
  function hydrate(img) {
    const source=img.getAttribute('src');
    if (!source || /^(data:|blob:)/.test(source))return;
    const url=resolve(source)||resolve(img.getAttribute('data-backup'));
    if (url) img.src=url;
    else {
      const label=document.createElement('span');
      label.className='r13Missing';
      label.textContent='暂无图';
      label.title=img.alt;
      img.replaceWith(label);
    }
  }
  new MutationObserver(records=>{
    for (const record of records) {
      if (record.type==='attributes') hydrate(record.target);
      else for (const node of record.addedNodes) {
        if (node.nodeType!==1)continue;
        if (node.matches('img'))hydrate(node);
        else node.querySelectorAll('img').forEach(hydrate);
      }
    }
  }).observe(document.documentElement,{childList:true,subtree:true,attributeFilter:['src']});
})();
`;
const script = body => '<script>'+body.replace(/<\/script/gi,'<\\/script')+'</script>';
const assetUrl = name => 'data:'+assets[name][0]+';base64,'+assets[name][1];
const embedCss = body => body.replace(/url\((['"]?)([^'")]+)\1\)/g,(tag,_quote,source)=>{
 const key=local(source);return assets[key]?'url("'+assetUrl(key)+'")':tag;
});
let page=read('overlay.html').replace(/<link rel="manifest"[^>]*>\s*/,'')
  .replace(/<link rel="stylesheet" href="\.\/([^"?]+)(?:\?[^"]*)?">/g,(_tag,file)=>'<style>'+embedCss(read(file))+'</style>')
  .replace(/(<link rel="(?:icon|apple-touch-icon)" href="|<img id="heroImg" src=")\.\/(overlay-icon-192\.png)"/g,(_tag,prefix,name)=>prefix+assetUrl(name)+'"')
  .replace(/<script src="\.\/([^"?]+)(?:\?[^"]*)?"><\/script>/g,(_tag,file)=>{
    let body=read(file);
    if(file==='overlay.js'){
      body=body.replace(/if\('serviceWorker' in navigator && location\.protocol==='https:'\)[^\n]+/,'');
      // Resolve before writing HTML so the browser never requests the original image URL.
      const escapeStart='const escapeHTML=s=>String(s';
      if(!body.includes(escapeStart))throw Error('无法定位 HTML 转义入口');
      body=body.replace(escapeStart,'const escapeHTML=s=>String((window.MD_STANDALONE_IMAGE(s)||s)');
    }
    return script(body);
  });
const images=script('const assets='+JSON.stringify(assets)+';\nconst aliases='+JSON.stringify(aliases)+';\n'+runtime);
page=page.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="img-src data: blob:; connect-src none; object-src none; base-uri none">\n'+images);
fs.writeFileSync(output,page,'utf8');
console.log(JSON.stringify({output,bytes:Buffer.byteLength(page),assets:Object.keys(assets).length,gifts:kb.gifts.length,packs:kb.packs.length,portraits:Object.keys(data.MD_IDENTITY_IMG).length,skills}));

