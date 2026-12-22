// Real touch events (CDP) on the gig card: fast chained swipes, a direction change, a second finger, a bannered gig.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const res = {};
  for (const port of [4173, 4174]) {
    const c = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
    await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await c.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(`http://localhost:${port}/gig-app/`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(600);
    const cdp = await c.newCDPSession(p);
    const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id: id || 0 })) });
    const swipe = async (x0, x1, y, steps = 6, gap = 8) => { await T('touchStart', [[x0, y]]); for (let i = 1; i <= steps; i++) { await T('touchMove', [[x0 + (x1 - x0) * i / steps, y]]); await p.waitForTimeout(gap); } await T('touchEnd', []); };
    const cur = () => p.evaluate(() => { const t = nav.stack[nav.stack.length - 1]; return (gig(t.id) || {}).no; });
    const state = () => p.evaluate(() => ({ w: document.documentElement.scrollWidth, sx: scrollX, tx: getComputedStyle(document.querySelector('#hsw')).transform }));
    const log = [];
    await p.evaluate(() => { const seq = D.gigs.slice().sort((a, b) => a.date.localeCompare(b.date)); const g = seq[Math.floor(seq.length / 2)]; g.needsInfo = true; openGig(g.id); });
    await p.waitForTimeout(400);
    const box = await p.evaluate(() => { const r = document.querySelector('#hsw').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    const y = box[1] + 60;
    log.push(['start', await cur()]);
    for (let i = 0; i < 4; i++) { await swipe(320, 60, y, 5, 4); await p.waitForTimeout(40); } await p.waitForTimeout(500); log.push(['4 fast left', await cur(), await state()]);
    for (let i = 0; i < 3; i++) { await swipe(60, 330, y, 5, 4); await p.waitForTimeout(30); } await p.waitForTimeout(500); log.push(['3 fast right', await cur(), await state()]);
    await swipe(320, 60, y, 5, 4); await swipe(60, 330, y, 5, 4); await swipe(320, 60, y, 5, 4); await p.waitForTimeout(500); log.push(['L R L', await cur(), await state()]);
    // direction change mid-swipe: goes left then comes back: should stay
    await T('touchStart', [[300, y]]); for (const x of [260, 200, 150, 200, 260, 295]) { await T('touchMove', [[x, y]]); await p.waitForTimeout(12); } await T('touchEnd', []); await p.waitForTimeout(500); log.push(['out and back', await cur(), await state()]);
    // second finger mid-swipe
    await T('touchStart', [[300, y, 0]]); await T('touchMove', [[220, y, 0]]); await T('touchStart', [[220, y, 0], [100, y + 200, 1]]); await T('touchMove', [[120, y, 0], [100, y + 220, 1]]); await T('touchMove', [[60, y, 0], [100, y + 240, 1]]); await T('touchEnd', [[100, y + 240, 1]]); await T('touchEnd', []); await p.waitForTimeout(500); log.push(['second finger', await cur(), await state()]);
    // touch during slide-in
    await swipe(320, 60, y, 5, 4); await p.waitForTimeout(60); await swipe(320, 60, y, 5, 4); await p.waitForTimeout(600); log.push(['mid-animation', await cur(), await state()]);
    // vertical drag doesn't change gig
    await T('touchStart', [[200, y]]); for (const yy of [y + 30, y + 80, y + 140]) { await T('touchMove', [[205, yy]]); await p.waitForTimeout(12); } await T('touchEnd', []); await p.waitForTimeout(400); log.push(['vertical', await cur(), (await state()).w]);
    // switch bar on Gigs: swipe the reel sideways
    await p.evaluate(() => tab('gigs')); await p.waitForTimeout(400);
    const seg = () => p.evaluate(() => ui.gigSeg);
    const r = await p.evaluate(() => { const q = document.querySelector('#tlbox').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    log.push(['seg0', await seg()]); await swipe(320, 60, r[1], 6, 8); await p.waitForTimeout(500); log.push(['seg left', await seg()]); await swipe(60, 330, r[1], 6, 8); await p.waitForTimeout(500); await swipe(60, 330, r[1], 6, 8); await p.waitForTimeout(500); log.push(['seg right x2', await seg(), await p.evaluate(() => document.documentElement.scrollWidth)]);
    // sheet: drag top bar down to close
    await p.evaluate(() => filterForm()); await p.waitForTimeout(400);
    const sh = await p.evaluate(() => { const q = document.querySelector('.shtop').getBoundingClientRect(); return [q.left + q.width / 2, q.top + 12, document.querySelectorAll('.ov').length]; });
    await T('touchStart', [[sh[0], sh[1]]]); for (const d of [30, 80, 140, 200]) { await T('touchMove', [[sh[0], sh[1] + d]]); await p.waitForTimeout(16); } await T('touchEnd', []); await p.waitForTimeout(500);
    log.push(['sheet drag close', sh[2], await p.evaluate(() => document.querySelectorAll('.ov').length)]);
    res[port] = { errs, log }; await c.close();
  }
  const a = JSON.stringify(res[4173]), z = JSON.stringify(res[4174]);
  console.log(a === z ? 'TOUCH RUNS IDENTICAL' : 'TOUCH DIFF\n' + a + '\n' + z); console.log(JSON.stringify(res[4174], null, 0));
  await b.close();
})();
