// Signed-in sync, old build vs new build, against a local server (cd server && npx wrangler dev --local --port 8787
// --var ALLOWED_ORIGINS:http://localhost:4173,http://localhost:4174). Two "phones" per build: sign up, save, sign in on
// the second, edit both ways, then a real conflict answered both ways (OK = keep online, Cancel = keep this phone).
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const res = {};
  for (const port of [4173, 4174]) {
    const log = [], email = `t${port}_${Date.now()}@example.com`;
    const phone = async (name) => {
      const c = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
      await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
      await c.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; });
      const p = await c.newPage(); p.on('pageerror', e => log.push([name, 'ERROR', String(e)]));
      p.answer = true; p.on('dialog', d => { log.push([name, 'asked', d.message().slice(0, 60), p.answer ? 'OK' : 'Cancel']); p.answer ? d.accept() : d.dismiss(); });
      await p.goto(`http://localhost:${port}/gig-app/?api=http://localhost:8787`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
      p.st = async (what) => log.push([name, what, await p.evaluate(() => ({ in: signedIn(), v: SYNC.version, dirty: !!SYNC.dirty, err: SYNC.err || '', pay: D.gigs[0].pay, gigs: D.gigs.length, sample: !!D.settings.sample, line: syncLine().replace(/ · [^<]*/, '').replace(/<[^>]+>/g, ''), feed: !!SYNC.feed }))]);
      p.account = async (mode) => { await p.evaluate(m => { tab('more'); accountSheet(m) }, mode); await p.fill('#a_email', email); await p.fill('#a_pw', 'correct horse 99'); await p.click('#a_go'); await p.waitForTimeout(2500); };
      p.edit = async (pay, wait = 2600) => { await p.evaluate(v => { D.gigs[0].pay = v; save() }, pay); await p.waitForTimeout(wait); };
      return [c, p];
    };
    const [c1, p1] = await phone('phone1'), [c2, p2] = await phone('phone2');
    await p1.st('fresh'); await p1.account('up'); await p1.st('signed up');
    await p1.edit(777); await p1.st('edited 777');
    await p2.account('in'); await p2.st('signed in, took online copy');
    await p2.edit(888); await p2.st('edited 888');
    await p1.evaluate(() => pull()); await p1.waitForTimeout(1500); await p1.st('pulled 888');
    // conflict 1: phone1 edits offline, phone2 edits online, phone1 comes back and keeps the online copy
    await c1.setOffline(true); await p1.edit(111); await p1.st('offline edit 111');
    await p2.edit(222); await p2.st('edited 222');
    await c1.setOffline(false); p1.answer = true; await p1.evaluate(() => push()); await p1.waitForTimeout(2500); await p1.st('conflict, kept online');
    // conflict 2: same, but keep this phone's copy
    await c1.setOffline(true); await p1.edit(333); await p2.edit(444);
    await c1.setOffline(false); p1.answer = false; await p1.evaluate(() => push()); await p1.waitForTimeout(2500); await p1.st('conflict, kept phone');
    await p2.evaluate(() => pull()); await p2.waitForTimeout(1500); await p2.st('phone2 pulled');
    // reload keeps the session and the data
    await p1.reload({ waitUntil: 'domcontentloaded' }); await p1.waitForTimeout(2500); await p1.st('after reload');
    p1.answer = true; await p1.evaluate(() => signOut()); await p1.waitForTimeout(1000); await p1.st('signed out');
    res[port] = log; await c1.close(); await c2.close();
  }
  const a = JSON.stringify(res[4173]), z = JSON.stringify(res[4174]);
  console.log(a === z ? 'SYNC RUNS IDENTICAL' : 'SYNC DIFF'); for (const l of res[4174]) console.log(JSON.stringify(l));
  if (a !== z) for (const l of res[4173]) console.log('old', JSON.stringify(l));
  await b.close();
})();
