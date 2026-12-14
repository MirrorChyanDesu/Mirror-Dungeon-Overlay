'use strict';
// R19：图片统一用 wiki.gg 的干净图（饰品无边框、卡包无作者标注），本地优先，联网地址兜底；旧截图只作最后的备用
const fs = require('fs'), path = require('path');
const { WEB } = require('../datafile.cjs');
const OJS = path.join(WEB, 'overlay.js'); let js = fs.readFileSync(OJS, 'utf8');
const swap = (from, to) => {
  // 已改过就跳过：新文字已存在，且（原文已不在 或 新文字本身就包含原文）
  if (js.includes(to) && (!js.includes(from) || to.includes(from))) return;
  const n = js.split(from).length - 1;
  if (n !== 1) throw Error(`overlay.js：“${from.slice(0, 60)}”出现 ${n} 次，预期 1 次`);
  js = js.replace(from, to);
};
swap(`function icon(n){n=canonical(n);const c=IMAGE_CATALOG.gifts?.[n];return (c?.cache?.startsWith('./assets/')?c.cache:'')||imageLocalFor(n)||kbImg(n)||originIcon(n)`,
     `function wikiGiftImg(n){return window.MD_WIKI_IMG?.gifts?.[n]||''}
function icon(n){n=canonical(n);const c=IMAGE_CATALOG.gifts?.[n];return wikiGiftImg(n)||kbImg(n)||(c?.cache?.startsWith('./assets/')?c.cache:'')||imageLocalFor(n)||originIcon(n)`);
// 备用图也优先用无框的联网图
swap(`function giftImage(n){const url=icon(n),fallback=originIcon(n);`, `function giftImage(n){const url=icon(n),fallback=kbImg(n)||originIcon(n);`);
swap(`function packOrigin(n){return video().packs?.[n]||IMAGE_CATALOG.packs?.[n]?.original||IMAGE_CATALOG.packs?.[n]?.remote||kbPackImg(n)||''}`,
     `function packOrigin(n){return (window.MD_WIKI_PACK_IMG?.(n))||kbPackImg(n)||video().packs?.[n]||IMAGE_CATALOG.packs?.[n]?.original||IMAGE_CATALOG.packs?.[n]?.remote||''}`);
swap(`function packIcon(n){return IMAGE_CATALOG.packs?.[n]?.cache||IMAGE_CATALOG.packs?.[n]?.original||packOrigin(n)}`,
     `function packIcon(n){return (window.MD_WIKI_PACK_IMG?.(n))||IMAGE_CATALOG.packs?.[n]?.cache||packOrigin(n)}`);
fs.writeFileSync(OJS, js, 'utf8');

const HTML = path.join(WEB, 'overlay.html'); let html = fs.readFileSync(HTML, 'utf8');
if (!html.includes('wiki-images.js')) html = html.replace('<script src="./kb-gifts.js?v=R18"></script>', '<script src="./kb-gifts.js?v=R18"></script>\n<script src="./wiki-images.js?v=R19"></script>');
fs.writeFileSync(HTML, html, 'utf8');
console.log('图片优先级已更新');
