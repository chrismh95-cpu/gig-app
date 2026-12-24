// The looks (src/rivals/_looks/): the whole app in another skin. A look may change colors, type, shapes, icons, motion and how the
// app talks. It may not move anything, break a gesture, lose a meaning or make words hard to read. This walks every look, in light
// and in dark, over the main pages and pop-ups, on three phone sizes, and checks exactly that. LOOK=roadcase runs one look.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const D: any, LOOKS: any, lookSet: any, lookNow: any, themeSet: any, tab: any, closeSheet: any, wizClose: any, PERSONAS: any, ownKey: any;
beforeAll(async () => { Phone.picks = null; await startAll(); }); afterAll(async () => { await stopAll(); });   // the main version, as it ships
const W = (ph: Phone, c: string) => ph.run((c: string) => (window as any).eval(c), c);
const PAGES = [...["home", "gigs", "people", "money", "more", "admin", "track", "options", "settings", "profile", "coach", "marketing", "flyers"].map(t => `tab("${t}")`),
  `openGig(D.gigs.filter(g=>g.date>today()&&g.status!=="cancelled")[0].id)`, `openGig(D.gigs.filter(g=>g.date<today()&&["booked","invoiced"].includes(g.status)).sort((a,b)=>b.date.localeCompare(a.date))[0].id)`, `openGig(D.gigs.find(g=>g.status==="paid").id)`,
  `openPeople("client",D.clients[0].id)`, `openPeople("venue",D.venues[0].id)`, `openPeople("band",D.bands[0].id)`, `tab("gigs");gigForm()`,
  `(()=>{const g=D.gigs.filter(g=>g.date>today())[0];openGig(g.id);gigEdit(g.id,"when")})()`, `(()=>{const g=D.gigs.filter(g=>g.date>today())[0];openGig(g.id);gigEdit(g.id,"pay")})()`,
  `tab("money");go("month",today().slice(0,7))`, `tab("home");searchSheet()`, `tab("home");void ask("Delete this gig?","It can't be brought back.",{yes:"Delete",no:"Keep it",danger:true})`, `tab("gigs");filterForm()`, `D.setup={};setupOpen()`,
  // Picky: his card on a page, his pop-up, a walkthrough on a page (tapped Next too early, so everything he can show is up) and inside a pop-up.
  `D.setup={done:"2026-01-01"};D.settings.pickyBtn=false;D.settings.plays="leader";tab("gigs")`, `D.settings.pickyBtn=true;tab("gigs");pickyHelp()`, `tab("gigs");tourStart("page","g-open");tourNext()`, `tab("gigs");tourStart("page","g-filter");tourDo()`];
// Words too close in brightness to the flat color right behind them (3 to 1; 2.5 for bold words, where today's own light look sits). Behind a picture or a gradient it can't be told, so those are
// left to the eye; that's why a look's cards should stay flat colors (the roles), with the shine on buttons.
const hard = (ph: Phone) => ph.run(() => {
  const px = (s: string) => (s.match(/[\d.]+/g) || []).map(Number).map((v, i) => s.startsWith("color(") && i < 3 ? v * 255 : v), lum = (c: number[]) => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const probe = document.createElement("i"); probe.style.cssText = "position:fixed;background:var(--bg)"; document.body.appendChild(probe); const page = px(getComputedStyle(probe).backgroundColor); probe.remove();
  const out: string[] = [], T = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (T.nextNode()) { const e = T.currentNode.parentElement!, t = T.currentNode.textContent!.trim(); if (!t || !e.getClientRects().length || e.closest("nav,.nh,script,style,option,svg,:disabled,.paper,.setl,#print")) continue; const cs = getComputedStyle(e), c = px(cs.color); if (c.length === 4 && c[3] < .2) continue; if (cs.webkitBackgroundClip === "text" || cs.visibility === "hidden" || +cs.opacity < .2) continue;
    let b: Element | null = e, bg: number[] | null = null, pic = false; for (; b; b = b.parentElement) { const s = getComputedStyle(b); if (s.backgroundImage !== "none") { pic = true; break; } const k = px(s.backgroundColor); if (k.length === 3 || k[3] > .9) { bg = k; break; } } if (pic) continue; if (!bg || b === document.body || b === document.documentElement) bg = page;
    const x = lum(c), y = lum(bg), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < (+cs.fontWeight >= 600 ? 2.5 : 3)) out.push(`"${t.slice(0, 28)}" ${r.toFixed(1)} .${String(e.className).slice(0, 30)}`); }
  return [...new Set(out)].slice(0, 5);
});
const hue = (s: string) => { const m = (s.match(/[\d.]+/g) || []).map(Number), [r, g, b] = s.trim().startsWith("#") ? [1, 3, 5].map(i => parseInt(s.trim().slice(i, i + 2), 16)) : m; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return -1; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return Math.round((h * 60 + 360) % 360); };
const within = (h: number, lo: number, hi: number) => lo <= hi ? h >= lo && h <= hi : h >= lo || h <= hi;

test("the looks are listed, each with what the Dev page needs, and the standard look is still there with none picked", async () => {
  const ph = await Phone.open(); const L = await ph.run(() => LOOKS.map((l: any) => ({ code: l.code, label: l.label, note: l.note, top: l.top, sw: l.sw, dark: l.dark, voice: l.voice || null })));
  expect(L.length).toBeGreaterThan(0); expect(new Set(L.map((l: any) => l.code)).size).toBe(L.length);
  for (const l of L) { expect([l.code, /^[a-z]+$/.test(l.code), !!l.label, (l.note || "").length > 20, Array.isArray(l.top) ? l.top.length === 2 : /^#[0-9A-Fa-f]{6}$/.test(l.top), (l.sw || []).length >= 3]).toEqual([l.code, true, true, true, true, true]);
    // How it talks: whole lines, the settled words stay, nothing shouts, and nothing a person could take for the app doing something else.
    for (const [k, v] of Object.entries(l.voice || {}) as [string, string][]) { for (const w of ["band", "take-home", "gig pay", "Invoicing", "Go to", "Needs you"]) if (new RegExp("\\b" + w + "\\b", "i").test(k)) expect([l.code, k, new RegExp("\\b" + w + "\\b", "i").test(v)]).toEqual([l.code, k, true]); expect([k, v.length > 0 && v.length <= Math.max(k.length * 1.6, k.length + 14), v !== v.toUpperCase() || v.length < 4]).toEqual([k, true, true]); } }
  expect(await ph.run(() => [document.documentElement.dataset.look || "", lookNow()])).toEqual(["", null]); await ph.close();
});

describe.each((process.env.LOOK ? [process.env.LOOK] : ["roadcase", "office", "jukebox"]).map(c => [c]))("the %s look", code => {
  for (const device of ["iPhone 14", "iPhone SE", "iPhone 14 Pro Max"]) test(`${device}: every page in light and dark keeps its place, its meanings and words you can read`, async () => {
    const ph = await Phone.open(device), asked: string[] = []; ph.page.on("request", r => { if (!/^http:\/\/127\.0\.0\.1[:/]|^(data|blob|about):|fonts\.(googleapis|gstatic)\.com/.test(r.url())) asked.push(r.url()); });
    await ph.run(() => { D.settings.pickyBtn = true; }); const L = await ph.run((c: string) => { const l = LOOKS.find((x: any) => x.code === c); return l ? { top: l.top, dark: l.dark } : null; }, code); expect([code, !!L]).toEqual([code, true]);
    await ph.run((c: string) => { lookSet(c, false); }, code); await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(300);
    expect(await ph.run(() => document.documentElement.dataset.look)).toBe(code); const bad: string[] = [];
    // How it talks: a line the app says comes out the look's way, as it's drawn.
    const v1 = await ph.run((c: string) => { const l = LOOKS.find((x: any) => x.code === c), e = Object.entries(l.voice || {})[0]; if (!e) return null; const p = document.createElement("p"); p.id = "vz"; p.textContent = e[0] as string; document.body.appendChild(p); return e; }, code);
    if (v1) { await ph.wait(80); expect(await ph.run(() => { const p = document.querySelector("#vz")!, t = p.textContent; p.remove(); return t; })).toBe(v1[1]); }
    for (const mode of L!.dark === "always" ? ["dark"] : ["light", "dark"]) {
      await ph.run((m: string) => themeSet(m), mode); await ph.wait(120);
      const top = Array.isArray(L!.top) ? L!.top[mode === "dark" ? 1 : 0] : L!.top, rgb = [1, 3, 5].map(i => parseInt(top.slice(i, i + 2), 16)).join(", ");
      // The phone's own bar, the page's body and the look's top are one color (an iPhone blends the clock strip from the body's).
      expect([mode, await ph.run(() => [document.documentElement.classList.contains("dark"), (document.querySelector('meta[name="theme-color"]') as HTMLMetaElement).content.toLowerCase(), getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).backgroundColor])]).toEqual([mode, [mode === "dark", top.toLowerCase(), `rgb(${rgb})`, `rgb(${rgb})`]]);
      // Each color keeps its meaning: green booked, red a problem, blue invoiced, yellow waiting, gray an inquiry.
      const tk = await ph.run(() => { const s = getComputedStyle(document.documentElement); return ["--green", "--red", "--blue", "--yellow", "--gray"].map(k => s.getPropertyValue(k).trim()); });
      const H = await ph.run((tk: string[]) => tk.map(v => { const i = document.createElement("i"); i.style.color = v; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; }), tk);
      const hs = H.map(hue), sat = (s: string) => { const m = (s.match(/[\d.]+/g) || []).map(Number); return Math.max(...m.slice(0, 3)) - Math.min(...m.slice(0, 3)); };
      expect([mode, "green", within(hs[0], 85, 175)]).toEqual([mode, "green", true]); expect([mode, "red", within(hs[1], 340, 20)]).toEqual([mode, "red", true]); expect([mode, "blue", within(hs[2], 195, 255)]).toEqual([mode, "blue", true]); expect([mode, "yellow", within(hs[3], 28, 62)]).toEqual([mode, "yellow", true]); expect([mode, "gray", sat(H[4]) < 60]).toEqual([mode, "gray", true]);
      for (const go of PAGES) {
        await W(ph, `(()=>{try{if(document.querySelector("#wiz")&&document.querySelector("#wiz").innerHTML)wizClose();const n=document.querySelector("#ask_no");if(n)n.click();tourEnd(1);closeSheet()}catch(e){}})()`); await ph.wait(60);
        try { await W(ph, go); } catch (e) { bad.push(`${mode} ${go}: ${String(e).slice(0, 80)}`); continue; } await ph.wait(260);
        const s = await ph.sideways(); if (s.wider || s.scrolledX || s.canPan) bad.push(`${mode} ${go}: wider than the screen ${JSON.stringify(s)}`);
        bad.push(...(await hard(ph)).map(x => `${mode} ${go}: ${x}`));
        // Paper stays white.
        const paper = await ph.run(() => [...document.querySelectorAll(".paper,.setl")].filter(e => e.getClientRects().length).map(e => getComputedStyle(e).backgroundColor).filter(c => (c.match(/\d+/g) || []).slice(0, 3).some(v => +v < 245))); if (paper.length) bad.push(`${mode} ${go}: paper isn't white (${paper[0]})`);
      }
      await W(ph, `(()=>{try{wizClose()}catch(e){}closeSheet()})()`);
    }
    expect(bad).toEqual([]); expect(ph.errors).toEqual([]); expect(asked).toEqual([]);
    // Back to the standard look: nothing of the look is left on the page.
    await ph.run(() => { lookSet("", false); themeSet("light"); }); await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML);
    expect(await ph.run(() => [document.documentElement.dataset.look || "", document.documentElement.classList.contains("dark"), (document.querySelector('meta[name="theme-color"]') as HTMLMetaElement).content.toLowerCase()])).toEqual(["", false, "#18233d"]); await ph.close();
  }, 240000);
});
