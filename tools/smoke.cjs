'use strict';
// 自动测试：同步源码 → 全新启动 → 切换两支队伍、几个楼层和阶段 → 截图 → 汇总报错
// 用法：node tools/smoke.cjs     截图在 screenshots/，失败时退出码为 1
const fs = require('fs'), path = require('path');
const lib = require('./lib.cjs');
const SHOTS = path.join(lib.ROOT, 'screenshots');
const SHOT_FLOORS = [0, 1, 7, 10, 11, 15]; // 这些楼层截图；所有楼层都检查缺图
const FLOORS = [...Array(16).keys()];
const missing = new Map(), brokenRemote = new Map(), english = new Map();

(async () => {
  lib.stop(); lib.sync();
  fs.rmSync(SHOTS, { recursive: true, force: true });
  lib.launch({ fresh: true });
  const c = await lib.connect();
  const problems = [];
  try {
    await lib.sleep(1500);
    const base = await c.eval(`({ toolbar: !!document.querySelector('#app .toolbar'), teams: [...document.querySelectorAll('#team option')].map(o => [o.value, o.textContent]), floors: document.querySelectorAll('#floor option').length, rescue: !!document.getElementById('mirror-rescue-message') })`);
    if (!base.toolbar || base.rescue) problems.push('主界面没有正常载入');
    console.log(`界面：${base.teams.length} 支队伍，${base.floors} 个楼层选项`);
    // 展开窗口，截图能看到更多内容
    // 默认测小窗口（迷你条，这是平时主要的用法）；SMOKE_EXPANDED=1 时测展开窗口
    const EXPANDED = process.env.SMOKE_EXPANDED === '1';
    if (EXPANDED) { await c.eval(`document.getElementById('native-size')?.click()`); await lib.sleep(600); }
    console.log(`窗口：${EXPANDED ? '展开' : '迷你条'} ${JSON.stringify(await c.eval(`[innerWidth, innerHeight]`))}`);

    for (const [team, label] of base.teams) {
      await c.eval(`(() => { const s = document.getElementById('team'); s.value = ${JSON.stringify(team)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
      console.log(`进度：${label}`);
      for (const floor of FLOORS) {
        const ok = await c.eval(`(() => { const s = document.getElementById('floor'); const o = [...s.options].find(o => Number(o.value) === ${floor}); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
        if (!ok) { problems.push(`${label} 没有第 ${floor} 层`); continue; }
        await lib.sleep(250);
        const tabs = await c.eval(`[...document.querySelectorAll('[data-r14-tab]')].map(b => b.dataset.r14Tab + ':' + b.textContent.trim())`);
        if (!tabs.length) problems.push(`${label} 第${floor}层：没有找到页签`);
        for (const tab of tabs) {
          const [tabId, tabName] = tab.split(':');
          const stage = tabId + '-' + tabName.replace(/[\s/\\]+/g, '');
          await c.eval(`document.querySelector('[data-r14-tab="${tabId}"]')?.click()`); await lib.sleep(800);
          const state = await c.eval(`({ cmd: document.getElementById('command')?.textContent.trim(), sheet: document.getElementById('sheetBody')?.innerText.trim().length || 0, broken: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && !i.src.startsWith('http')).map(i => i.getAttribute('src')), missing: [...document.querySelectorAll('.r13Missing')].map(m => m.closest('[title],[data-item],[data-owned-gift]')?.getAttribute('data-owned-gift') || m.closest('[data-item]')?.getAttribute('data-item') || m.parentElement?.textContent.trim().slice(0, 20)), badRemote: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.src.startsWith('http')).map(i => i.alt + ' ' + i.src) })`);
          // 界面文字里不该有英文（饰品名、事件名都要中文）
          const eng = await c.eval(`(() => { const t = (document.getElementById('sheetBody')?.innerText || '') + ' ' + (document.getElementById('command')?.textContent || ''); return [...new Set(t.match(/[A-Za-z][A-Za-z'&.:-]*/g) || [])].filter(w => w.length > 2 && !/^(Wiki|wiki|EGO|E\\.G\\.O|LCB|LCCB|Type|Mk\.|WAW|E\.G\.O\.|AEDD|AI|MHz|Rusty|MouranKK|WARP|BOSS|Ctrl|Alt|K|S|A|B|II|III|IV|EX)$/.test(w)); })()`);
          for (const w of eng) english.set(w, `${label} 第${floor}层 ${stage}`);
          for (const m of state.missing) missing.set(m, `${label} 第${floor}层`);
          for (const b of state.badRemote) brokenRemote.set(b, `${label} 第${floor}层`);
          if (!state.cmd) problems.push(`${label} 第${floor}层 ${stage}：主提示是空的`);
          if (state.broken.length) problems.push(`${label} 第${floor}层 ${stage}：本地图片加载失败 ${[...new Set(state.broken)].slice(0, 3).join(', ')}`);
          // 迷你条：每个页签的主要内容不用下拉就要能看到
          if (!EXPANDED) {
            const KEY = floor === 0 ? { '0': '#r12Goal', '1': '.r21play p', '2': 'select', '3': '.r16checkgrid .r16tile, .r16checkhead' } /* R36：开局页签改成 阵容 / 玩法 / 开局·路线 / 饰品 */ : { '0': '.packChoice', '1': '.r14giftgrid .r16tile, .r14giftgrid p', '2': '.r21chips button', '3': '.r16checkgrid .r16tile, .r16checkhead', '4': '.r22advrow' };
            const sel = KEY[tabId];
            if (sel) {
              let vis = 'none';
              for (let t = 0; t < 4 && vis !== 'ok'; t++) { if (t) await lib.sleep(350); vis = await c.eval(`(() => { const pages = [...document.querySelectorAll('.r14page')]; const ci = [...document.querySelectorAll('[data-r14-tab]')].findIndex(b => b.classList.contains('chosen')); const page = pages[ci] || pages.find(p => Math.abs(p.getBoundingClientRect().left - p.parentElement.getBoundingClientRect().left) < 8) || document.body; const el = page.querySelector(${JSON.stringify(sel)}); if (!el) return 'none:选中' + ci + '/' + pages.length + ':' + (page.innerText || '').trim().slice(0, 60).replace(/s+/g, ' '); const r = el.getBoundingClientRect(), pr = page.getBoundingClientRect(); return r.top + Math.min(r.height, 40) <= Math.min(innerHeight, pr.bottom) + 1 ? 'ok' : 'below:' + Math.round(r.top) + '/' + Math.round(Math.min(innerHeight, pr.bottom)); })()`); }
              if (vis !== 'ok') problems.push(`${label} 第${floor}层 ${stage}：迷你条里主要内容要下拉才看得到（${vis}）`);
            }
          }
          if (SHOT_FLOORS.includes(floor)) await c.screenshot(path.join(SHOTS, `${team}-F${String(floor).padStart(2, '0')}-${stage}.png`));
        }
      }
    }
    // R22：收集核对里点一个饰品，页面不跳回顶部、展开的分组不收起
    {
      await c.eval(`(() => { const s = document.getElementById('team'); s.value = 'burnVideo'; s.dispatchEvent(new Event('change', { bubbles: true })); const f = document.getElementById('floor'); f.value = '7'; f.dispatchEvent(new Event('change', { bubbles: true })); })()`); await lib.sleep(400);
      await c.eval(`document.querySelector('[data-r14-tab="3"]').click()`); await lib.sleep(700);
      const r = await c.eval(`(async () => { const page = document.querySelectorAll('.r14page')[3]; const d = page.querySelectorAll('details')[1]; d.open = true; await new Promise(r => setTimeout(r, 100)); page.scrollTop = page.scrollHeight; const before = page.scrollTop; const tile = d.querySelector('[data-owned-gift]'); tile.click(); await new Promise(r => setTimeout(r, 300)); const p2 = document.querySelectorAll('.r14page')[3]; const res = { before, after: p2.scrollTop, open: p2.querySelectorAll('details')[1].open, name: tile.dataset.ownedGift }; p2.querySelectorAll('details')[1].querySelector('[data-owned-gift="' + res.name + '"]').click(); return res; })()`);
      console.log('收集核对点选：', JSON.stringify(r));
      if (!r.open || Math.abs(r.after - r.before) > 30) problems.push(`收集核对：点了饰品后跳走了（${JSON.stringify(r)}）`);
    }
    // R22：新开一局会清空记录
    {
      const r = await c.eval(`(async () => { window.confirm = () => true; const f = document.getElementById('floor'); f.value = '3'; f.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); document.querySelector('[data-owned-gift]:not([disabled])').click(); await new Promise(r => setTimeout(r, 300)); const st = () => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => localStorage.getItem(k).includes('ownedGifts')))); const before = (st().ownedGifts.burnVideo || []).length; document.getElementById('settings').click(); await new Promise(r => setTimeout(r, 300)); document.querySelector('#refBody [data-r22-newrun]').click(); await new Promise(r => setTimeout(r, 400)); return { before, after: (st().ownedGifts.burnVideo || []).length, floor: document.getElementById('floor').value }; })()`);
      console.log('新开一局：', JSON.stringify(r));
      if (!(r.before > 0 && r.after === 0 && r.floor === '0')) problems.push(`新开一局没有清空记录（${JSON.stringify(r)}）`);
    }
    // R22：一条框
    if (!EXPANDED) {
      await c.eval(`(() => { const f = document.getElementById('floor'); f.value = '11'; f.dispatchEvent(new Event('change', { bubbles: true })); })()`); await lib.sleep(300);
      await c.eval(`window.MD_WINDOW.setMode('strip')`); await lib.sleep(900);
      const r = await c.eval(`({ h: innerHeight, text: document.getElementById('r22strip').innerText.trim(), shown: getComputedStyle(document.getElementById('r22strip')).display, sheet: getComputedStyle(document.getElementById('sheet')).display, bar: Math.round(document.querySelector('#app .toolbar').getBoundingClientRect().height), clipped: [...document.querySelectorAll('#r22strip img, #r22strip small, #r22strip b')].some(e => { const b = e.getBoundingClientRect(); return b.top < -1 || b.bottom > innerHeight + 1; }) })`);
      console.log('一条框：', JSON.stringify(r));
      await c.screenshot(path.join(SHOTS, 'strip-F11.png'));
      if (r.clipped || r.bar < 56) problems.push(`一条框里的图片或文字被裁掉（${JSON.stringify(r)}）`);
      if (r.h > 72 || r.shown === 'none' || !r.text || r.sheet !== 'none') problems.push(`一条框不正常（${JSON.stringify(r)}）`);
      await c.eval(`window.MD_WINDOW.setMode('compact')`); await lib.sleep(900);
      const h = await c.eval(`innerHeight`); if (h < 200) problems.push(`从一条框恢复后高度只有 ${h}`);
    }
    // R23：预测改变路线（三队 × 每个可预测饰品及两两组合）：不留不用去的包，S 级饰品不能丢
    {
      const rc = await c.eval(fs.readFileSync(path.join(__dirname, 'route-check.js.txt'), 'utf8'));
      console.log(`预测与路线：${rc.problems.length ? rc.problems.length + ' 个问题' : '通过'}，${rc.changes.length} 种单项预测会改路线`);
      problems.push(...rc.problems);
    }
    // R23：拖大窗口后点 ▣ 两次要回到标准迷你条 560×250
    if (!EXPANDED) {
      await c.eval(`window.resizeTo(820, 520)`); await lib.sleep(900);
      const big = await c.eval(`[outerWidth, outerHeight]`);
      await c.eval(`document.getElementById('native-size').click()`); await lib.sleep(900);
      await c.eval(`document.getElementById('native-size').click()`); await lib.sleep(900);
      const r = await c.eval(`({ w: outerWidth, h: outerHeight, merged: document.documentElement.classList.contains('mdMerged'), btnsInToolbar: !!document.querySelector('#app .toolbar #mdWinBtns #native-size'), nativeBar: getComputedStyle(document.getElementById('mirror-native-controls')).display, toolbarTop: Math.round(document.querySelector('#app .toolbar').getBoundingClientRect().top) })`);
      console.log('窗口复位：', JSON.stringify({ big, ...r }));
      if (Math.abs(r.w - 560) > 4 || Math.abs(r.h - 250) > 4) problems.push(`点 ▣ 后没有回到 560×250（拖大到 ${big}，回来是 ${r.w}×${r.h}）`);
      if (!r.merged || !r.btnsInToolbar || r.nativeBar !== 'none' || r.toolbarTop > 2) problems.push(`窗口按钮没有并进工具栏（${JSON.stringify(r)}）`);
    }
    // R23：“简”隐藏缺什么、说明句、获取方式；再点恢复
    {
      const r = await c.eval(`(async () => { const s = document.getElementById('team'); s.value = 'pinkyVideo'; s.dispatchEvent(new Event('change', { bubbles: true })); const f = document.getElementById('floor'); f.value = '3'; f.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 400)); const vis = sel => [...document.querySelectorAll(sel)].some(e => e.offsetParent !== null || getComputedStyle(e).display !== 'none' && e.closest('.r14page')); const shown = () => ({ tag: [...document.querySelectorAll('.packTag')].some(e => getComputedStyle(e).display !== 'none'), note: [...document.querySelectorAll('.r14note')].some(e => getComputedStyle(e).display !== 'none'), src: [...document.querySelectorAll('.r22tile .r21src')].some(e => getComputedStyle(e).display !== 'none') }); if (document.body.classList.contains('r23lean')) { document.getElementById('r23lean').click(); await new Promise(r => setTimeout(r, 300)); } const before = shown(); const noteText = document.querySelector('.r14note')?.textContent || ''; document.getElementById('r23lean').click(); await new Promise(r => setTimeout(r, 300)); const lean = shown(); document.getElementById('r23lean').click(); await new Promise(r => setTimeout(r, 300)); return { before, lean, after: shown(), noteText }; })()`);
      console.log('精简：', JSON.stringify(r));
      if (!r.before.tag || !r.before.note || r.lean.tag || r.lean.note || r.lean.src || !r.after.tag) problems.push(`“简”按钮没有正确隐藏/恢复（${JSON.stringify(r)}）`);
      if (/烧震|呼震/.test(r.noteText)) problems.push(`小指良第3层显示了别队说明：${r.noteText}`);
      await c.eval(`(() => { const s = document.getElementById('team'); s.value = 'burnVideo'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    }
  } finally {
    // 页面里的报错
    for (const e of c.events) {
      if (e.method === 'Runtime.exceptionThrown') problems.push('页面异常：' + (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text).split('\n')[0]);
      if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') problems.push('控制台错误：' + e.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 200));
    }
    // 先读日志，再像用户一样点 × 正常退出（强制结束进程会留下假的“渲染进程崩溃”记录）
    const log = path.join(lib.DEV_PROFILE, 'overlay-startup-errors.log');
    if (fs.existsSync(log)) problems.push('错误日志：\n' + fs.readFileSync(log, 'utf8').trim().split('\n').slice(-10).join('\n'));
    try { await c.eval(`document.getElementById('native-close')?.click()`); } catch {}
    c.close();
    for (let i = 0; i < 20 && lib.isRunning(); i++) await lib.sleep(250);
    lib.stop();
  }
  if (missing.size) problems.push(`显示“缺图”的饰品 ${missing.size} 个：` + [...missing].map(([n, w]) => `${n}（${w}）`).slice(0, 30).join('、'));
  if (english.size) problems.push(`界面里有英文 ${english.size} 处：` + [...english].map(([w, at]) => `${w}（${at}）`).slice(0, 25).join('、'));
  if (brokenRemote.size) problems.push(`联网图片加载失败 ${brokenRemote.size} 个：` + [...brokenRemote.keys()].slice(0, 15).join('；'));
  const shots = fs.readdirSync(SHOTS).length;
  console.log(`截图：${shots} 张 → screenshots/`);
  if (problems.length) { console.log(`✗ 发现 ${problems.length} 个问题：`); [...new Set(problems)].forEach(p => console.log('  - ' + p)); process.exit(1); }
  console.log('✓ 自动测试通过');
})().catch(e => { console.error('✗ 测试中断：' + e.message); lib.stop(); process.exit(1); });
