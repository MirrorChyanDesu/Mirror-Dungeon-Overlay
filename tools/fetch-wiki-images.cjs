'use strict';
// 把工具用到的饰品图标、卡包图下载到 src/web/assets/wiki/，并生成 src/web/wiki-images.js
// - 饰品图标：wiki.gg 的无边框图标（统一风格，替换旧的带框截图）
// - 卡包图：wiki.gg 的卡包原图（替换从视频截图裁出来、带作者标注的卡面）
// 图片版权归 Project Moon；来源 limbuscompany.wiki.gg。资料库更新后可重跑：node tools/fetch-wiki-images.cjs
const fs = require('fs'), path = require('path');
const { KB, SRC } = require('./lib.cjs');
const WEB = path.join(SRC, 'web');
const OUT = path.join(WEB, 'assets', 'wiki');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; personal-wiki-reader/1.0)' };
const kb = JSON.parse(fs.readFileSync(path.join(KB, 'data', 'kb.json'), 'utf8'));
const key = s => String(s || '').replace(/[\s·・:：!！,，'’]/g, '').toLowerCase();

// 工具源码里出现过的中文名（除了自动生成的 kb-gifts.js 和英文目录）
const text = fs.readdirSync(WEB).filter(f => f.endsWith('.js') && !['kb-gifts.js', 'external-gifts.js', 'wiki-images.js'].includes(f))
  .map(f => fs.readFileSync(path.join(WEB, f), 'utf8')).join('\n');
// R33：商店会动态列出所有能买的饰品，所以全部饰品图标都下载到本地（离线也能显示）
const usedGifts = kb.gifts.filter(g => g.img && g.cn);
const usedPacks = kb.packs.filter(p => p.img && p.cn && (text.includes(p.cn) || text.includes(p.cn.replace(/\s/g, ''))));

async function grab(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 200) return 'cached';
  const r = await fetch(url, { headers: UA }); if (!r.ok) throw Error(r.status + ' ' + url);
  const buf = Buffer.from(await r.arrayBuffer());
  if (!(buf[0] === 0x89 && buf[1] === 0x50) && !(buf[0] === 0xff && buf[1] === 0xd8) && buf.toString('ascii', 0, 4) !== 'RIFF') throw Error('不是图片 ' + url);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf); return 'new';
}
(async () => {
  const map = { gifts: {}, packs: {} }; let fresh = 0, failed = [];
  const ext = u => (/\.(png|jpe?g|webp)(\?|$)/i.exec(u) || [, 'png'])[1].toLowerCase();
  const jobs = [
    ...usedGifts.map(g => ({ kind: 'gifts', name: g.cn, url: g.img, rel: `assets/wiki/gifts/${g.id}.${ext(g.img)}` })),
    ...usedPacks.map((p, i) => ({ kind: 'packs', name: p.cn, url: p.img, rel: `assets/wiki/packs/${encodeURIComponent(p.en.replace(/[^\w]+/g, '_'))}.${ext(p.img)}` })),
  ];
  for (let i = 0; i < jobs.length; i += 6) {
    await Promise.all(jobs.slice(i, i + 6).map(async j => {
      try { if (await grab(j.url, path.join(WEB, j.rel)) === 'new') fresh++; map[j.kind][j.kind === 'packs' ? key(j.name) : j.name] = './' + j.rel; }
      catch (e) { failed.push(j.name + '：' + e.message); }
    }));
  }
  // 卡包原图很大（约 350KB），界面只显示约 95px 高：统一缩到 240px 高（PNG），用 Windows 自带的 System.Drawing
  const packDir = path.join(OUT, 'packs');
  if (fs.existsSync(packDir)) {
    const ps = `Add-Type -AssemblyName System.Drawing; Get-ChildItem -LiteralPath '${packDir.replace(/'/g, "''")}' -File | ForEach-Object {
      $img = [System.Drawing.Image]::FromFile($_.FullName); $h = $img.Height; $w = $img.Width
      if ($h -le 260) { $img.Dispose(); return }
      $nh = 240; $nw = [int]($w * $nh / $h)
      $bmp = New-Object System.Drawing.Bitmap $nw, $nh; $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($img, 0, 0, $nw, $nh); $g.Dispose(); $img.Dispose()
      $tmp = $_.FullName + '.tmp'; $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
      Move-Item -Force -LiteralPath $tmp -Destination $_.FullName }`;
    require('child_process').execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'inherit' });
  }
  fs.writeFileSync(path.join(WEB, 'wiki-images.js'),
`// 自动生成：node tools/fetch-wiki-images.cjs。图片来自 limbuscompany.wiki.gg，版权归 Project Moon。
window.MD_WIKI_IMG = ${JSON.stringify(map, null, 1)};
window.MD_WIKI_PACK_IMG = function (name) { return window.MD_WIKI_IMG.packs[String(name || '').replace(/[\\s·・:：!！,，'’]/g, '').toLowerCase()] || ''; };
`, 'utf8');
  const size = d => fs.existsSync(d) ? fs.readdirSync(d).reduce((s, f) => s + fs.statSync(path.join(d, f)).size, 0) : 0;
  console.log(`饰品图标 ${Object.keys(map.gifts).length} 个，卡包图 ${Object.keys(map.packs).length} 个，新下载 ${fresh}，共 ${((size(path.join(OUT, 'gifts')) + size(path.join(OUT, 'packs'))) / 1048576).toFixed(1)} MB`);
  if (failed.length) console.log('失败：\n  ' + failed.join('\n  '));
})();
