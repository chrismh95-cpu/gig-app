// Flyers (More › Marketing): a picture for one gig, or for your next dates, made from what's already in the app. No AI, nothing
// uploaded: it's drawn on the phone. D.flyers: [{ id, gigId ("" = your dates), ids: gigs on a dates flyer, look, col, top, act, place, when, note, at }].
const FW = 1080, FH = 1350;   // 4:5, the tallest a feed shows without cropping
const FLY_LOOKS = [["marquee", "Marquee"], ["stripes", "Stripes"], ["print", "Print shop"], ["plain", "Plain"]];
// ground, second color, and the words on the ground. "month" = the color the app gives that month.
const FLY_COLS = [["night", "Midnight", "#18233D", "#F2B94B", "#FFFFFF"], ["brick", "Brick", "#8E2F22", "#F6D9A8", "#FFFFFF"], ["pine", "Pine", "#1F5139", "#F3C56B", "#FFFFFF"], ["plum", "Plum", "#4A2C5E", "#F5A97F", "#FFFFFF"], ["sky", "Sky", "#BFDDF2", "#1D3E6B", "#14223C"], ["mustard", "Mustard", "#E9B23C", "#7A2418", "#2A1A0C"]];
const flyers = () => (D.flyers || []).slice().sort((a, b) => b.at - a.at);
// Gigs a flyer makes sense for: coming up, booked, and not somebody's wedding.
const flyPublic = g => { const c = client(g.clientId); return !/^(Private|Corporate|Planner|Church)$/.test((c || {}).kind || "") && !/wedding|reception|private|birthday|party|corporate|rehearsal|ceremony|anniversary|church|service|worship|funeral|memorial/i.test(g.title); };
const flyComing = () => VG().filter(g => g.date >= today() && ["booked", "invoiced", "paid"].includes(g.status) && flyPublic(g)).sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")));
const flyOf = gid => flyers().find(f => f.gigId === gid || (f.ids || []).includes(gid));
const flyWant = () => { const to = addD(today(), 30); return flyComing().filter(g => g.date <= to && !flyOf(g.id)); };
const flyWhen = g => { const d = pd(g.date); return `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}${g.start ? `\n${ftime(g.start)}${g.end ? " to " + ftime(g.end) : ""}` : ""}`; };
const flyAct = g => g && g.act !== "solo" && band(g.act) ? band(g.act).name : D.settings.business || D.settings.name || "Live music";
const flyPlace = g => { const v = venue(g.venueId), c = client(g.clientId); return v ? v.name : c ? c.name : g.title; };
const flyName = f => f.gigId ? f.place || f.act : `${f.act}, next dates`;

VIEWS.flyers = () => {
  const all = flyers(), want = flyWant(), last = all[0];
  let h = moreTop("Flyers");
  if (last) h += `<div class="card pad fl-last"><button class="fl-pic" onclick="go('flyer','${last.id}')" aria-label="Open ${esc(flyName(last))}"><canvas data-fly="${last.id}" width="540" height="675"></canvas></button><div class="grow"><div class="t2">Last one you worked on</div><div class="t1">${esc(flyName(last))}</div>${savedAt(last.at)}<button class="btn" onclick="flyShare('${last.id}')">Send it out</button><button class="btn2" onclick="go('flyer','${last.id}')">Change it</button></div></div>`;
  h += `<div id="fl_need">${sec("Could use a flyer", want.length ? "next 30 days" : "")}</div><div class="card">${capList("flneed", want.map(g => `<button class="row" onclick="flyNew('${g.id}')">${cal(g.date)}<div class="grow"><div class="t1 ell">${esc(flyPlace(g))}</div><div class="t2 ell">${esc(flyAct(g))}</div></div><b class="add">+ Flyer</b></button>`), empty(flyComing().length ? "Every gig in the next month has one. Look at you." : "Gigs anyone can walk into show up here. Private ones don't."))}</div>`;
  h += `<button class="btn2 gomore" id="fl_dates" onclick="flyNew('dates')">+ One flyer with all your next dates</button>`;
  if (all.length > 1) { const cap = capper("flyers"); h += sec("All your flyers", all.length) + `<div class="fl-grid">${cap.take(all.slice(1).map(f => `<button onclick="go('flyer','${f.id}')"><canvas data-fly="${f.id}" width="324" height="405"></canvas><span class="t2 ell">${esc(flyName(f))}</span></button>`)).join("")}</div>${cap.more()}`; }
  setTimeout(flyPaintAll); return h;
};
function flyPaintAll() { document.querySelectorAll("canvas[data-fly]").forEach(c => { const f = (D.flyers || []).find(x => x.id === c.dataset.fly); if (f) flyDraw(c, f); }); }

// ---- One flyer: the picture on top, everything on it below. It keeps itself; there's no Save to forget. ----
function flyNew(what) {
  const g = what !== "dates" && gig(what), last = flyers()[0], next = flyComing().slice(0, 8);
  if (!g && !next.length) return toast("No upcoming gigs to put on it yet");
  const f = { id: "f_" + uid(), gigId: g ? g.id : "", look: last ? last.look : "marquee", col: last ? last.col : "night", top: g ? "Live music" : "Catch us live", act: flyAct(g || next[0]), place: g ? flyPlace(g) : "", when: g ? flyWhen(g) : "", note: "", at: Date.now() };
  if (!g) { f.ids = next.map(x => x.id); const n = {}; next.forEach(x => n[flyAct(x)] = (n[flyAct(x)] || 0) + 1); f.act = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]; if (f.act !== flyAct({ act: "solo" })) f.ids = next.filter(x => flyAct(x) === f.act).map(x => x.id); else f.top = "Catch me live"; }
  (D.flyers = D.flyers || []).push(f); flyKeep(); if (nav.tab !== "flyers") { markOrigin(); tab2("flyers"); } go("flyer", f.id);
}
const flyKeep = () => { store(JSON.stringify(D)); schedulePush(); };
VIEWS.flyer = id => {
  const f = (D.flyers || []).find(x => x.id === id); if (!f) return backBtn("Flyers") + empty("This flyer was deleted.");
  const g = f.gigId && gig(f.gigId), box = (k, l, at = "") => field(l, input("fl_" + k, f[k], `oninput="flySet('${id}','${k}',this.value)" ${at}`)), area = (k, l, at = "") => field(l, `<textarea id="fl_${k}" rows="2" oninput="flySet('${id}','${k}',this.value)" ${at}>${esc(f[k])}</textarea>`);
  let h = backBtn("Flyers") + `<div class="fl-big"><canvas data-fly="${id}" width="${FW}" height="${FH}" role="img" aria-label="Your flyer: ${esc([f.top, f.act, f.place, f.when].filter(Boolean).join(", "))}"></canvas></div>`;
  h += `<div class="btns" style="margin-top:14px"><button class="btn" id="fl_send" onclick="flyShare('${id}')">Send it out</button><button class="btn2" onclick="flyShare('${id}',1)">Save the picture</button></div>`;
  h += `<div style="text-align:center" id="fl_sv">${savedAt(f.at)}</div>`;
  h += sec("Look", "", "", "fl_look") + `<div class="card pad"><div class="fl-looks" role="group" aria-label="Look">${FLY_LOOKS.map(([k, l]) => `<button aria-pressed="${f.look === k}" onclick="flySet('${id}','look','${k}',1)"><canvas width="180" height="225" data-look="${k}"></canvas>${l}</button>`).join("")}</div><div class="fl-cols" role="group" aria-label="Color">${FLY_COLS.map(([k, l, a, b]) => `<button aria-pressed="${f.col === k}" aria-label="${l}" style="background:linear-gradient(135deg,${a} 50%,${b} 50%)" onclick="flySet('${id}','col','${k}',1)"></button>`).join("")}</div></div>`;
  h += sec("Words", "", "", "fl_words") + `<div class="card pad" style="padding-top:4px">${box("top", "Top line", 'placeholder="Live music"')}${box("act", "Who's playing")}${g || !f.ids ? box("place", "Where") + area("when", "When") : ""}${box("note", "Something extra", 'placeholder="No cover. Bring the kids"')}</div>`;
  if (f.ids) h += sec("Dates on it", `${flyComing().filter(x => f.ids.includes(x.id)).length} of 8`) + `<div class="card">${flyComing().filter((x, i) => i < STEP || f.ids.includes(x.id)).map(x => `<label class="check"><input type="checkbox" value="${x.id}" ${f.ids.includes(x.id) ? "checked" : ""} onchange="flyTick('${id}',this)"><span class="grow"><span class="t1 ell" style="display:block">${esc(flyPlace(x))}</span><span class="t2 ell" style="display:block">${fshort(x.date)}, ${esc(flyAct(x))}</span></span></label>`).join("") || empty("Nothing coming up.")}</div>`;
  if (g) h += `<button class="btn2 gomore" onclick="openGig('${g.id}')">Go to the gig ›</button>`;
  h += `<button class="btn2 danger" style="width:100%;margin-top:14px" onclick="flyDel('${id}')">Delete flyer</button>`;
  setTimeout(() => { flyPaintAll(); flyLooks(f); }); return h;
};
function flyLooks(f) { document.querySelectorAll("canvas[data-look]").forEach(c => flyDraw(c, { ...f, look: c.dataset.look })); }
let flT = null;
function flySet(id, k, v, redraw) {
  const f = D.flyers.find(x => x.id === id); f[k] = k === "act" || k === "place" ? nameCase(v) : v; f.at = Date.now(); clearTimeout(flT);
  if (redraw) { flyKeep(); return render(); }
  flyPaintAll(); flT = setTimeout(() => { flyKeep(); const s = $("#fl_sv"); if (s) s.innerHTML = savedAt(f.at); }, 500);   // the picture keeps up as you type
}
function flyTick(id, b) {
  const f = D.flyers.find(x => x.id === id), on = flyComing().filter(x => f.ids.includes(x.id)).map(x => x.id); if (b.checked && on.length >= 8) { b.checked = false; return toast("Eight is as many as anyone will read"); }
  if (!b.checked && on.length === 1) { b.checked = true; return toast("Keep at least one date"); }
  f.ids = b.checked ? [...on, b.value] : on.filter(x => x !== b.value); f.at = Date.now(); flyKeep(); render();
}
async function flyDel(id) { if (!await ask("Delete this flyer?", "", { yes: "Delete", danger: true })) return; D.flyers = D.flyers.filter(x => x.id !== id); back(); save(); }
async function flyShare(id, keep) {
  const f = D.flyers.find(x => x.id === id), c = document.createElement("canvas"); c.width = FW; c.height = FH; flyDraw(c, f);
  const blob = await new Promise(r => c.toBlob(r, "image/png")), file = new File([blob], (flyName(f).replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "flyer") + ".png", { type: "image/png" });
  if (!keep && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  download(file); toast("Picture saved");
}

// ---- Drawing. Everything is laid out on 1080 × 1350 and scaled to whatever canvas it's given. ----
const FLY_F = "'Bricolage Grotesque','Avenir Next Condensed',system-ui,sans-serif";
if (document.fonts) document.fonts.load(`800 60px ${FLY_F}`).then(() => { if (document.querySelector("canvas[data-fly]")) { flyPaintAll(); } }).catch(() => {});
// Words in a box: as big as they fit (up to `max`), on up to `lines` lines. Gives back how tall they came out.
function flyText(x, txt, cx, top, w, max, lines, o = {}) {
  const rows = String(txt || "").split("\n").map(s => s.trim()).filter(Boolean); if (!rows.length) return 0;
  const weight = o.w || 800, wrap = size => { x.font = `${weight} ${size}px ${FLY_F}`; const out = []; for (const r of rows) { let cur = ""; for (const word of r.split(/\s+/)) { const t = cur ? cur + " " + word : word; if (cur && x.measureText(t).width > w) { out.push(cur); cur = word; } else cur = t; } out.push(cur); } return out; };
  let size = max, l = wrap(size); while (size > 22 && (l.length > Math.max(lines, rows.length) || l.some(s => x.measureText(s).width > w))) { size -= 2; l = wrap(size); }
  const lh = size * (o.lh || 1.02); x.textAlign = o.al || "center"; x.textBaseline = "alphabetic"; l.forEach((s, i) => x.fillText(s, cx, top + size * .8 + i * lh)); return size * .98 + (l.length - 1) * lh;
}
// Date rows for a flyer with several gigs on it.
// The dates a flyer shows: only what's still coming up. Cancelled and played ones drop off by themselves. Once they've all been
// played, the flyer stays the way it was.
function flyDates(f) { const l = flyComing().filter(g => f.ids.includes(g.id)); return l.length ? l : f.ids.map(gig).filter(g => g && g.date < today() && g.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date)); }
function flyRows(x, f, left, w, top, bottom, c1, c2) {
  const gs = flyDates(f); if (!gs.length) return;
  const rh = Math.min(150, (bottom - top) / gs.length), s = Math.min(50, rh * .5), y0 = top + (bottom - top - rh * gs.length) / 2;
  gs.forEach((g, i) => {
    const y = y0 + i * rh + rh / 2, d = pd(g.date); x.textBaseline = "middle"; x.textAlign = "left"; x.font = `800 ${s}px ${FLY_F}`; x.fillStyle = c1; const dt = `${MON[d.getMonth()]} ${d.getDate()}`; x.fillText(dt, left, y);
    x.textAlign = "right"; x.font = `600 ${s * .72}px ${FLY_F}`; const tm = g.start ? ftime(g.start) : ""; x.fillText(tm, left + w, y); const tw = tm ? x.measureText(tm).width + 24 : 0;
    x.textAlign = "left"; x.fillStyle = c2; let p = flyPlace(g), z = s; const room = w - s * 3.9 - tw; x.font = `800 ${z}px ${FLY_F}`; while (z > s * .6 && x.measureText(p).width > room) { z -= 1; x.font = `800 ${z}px ${FLY_F}`; } while (p.length > 3 && x.measureText(p).width > room) p = p.replace(/.…?$/, "") + "…"; x.fillText(p, left + s * 3.9, y);
  }); x.textBaseline = "alphabetic";
}
function flyDraw(cv, f) {
  const x = cv.getContext("2d"), [, , A, B, C] = FLY_COLS.find(c => c[0] === f.col) || FLY_COLS[0], many = !!f.ids;
  x.setTransform(cv.width / FW, 0, 0, cv.height / FH, 0, 0); x.clearRect(0, 0, FW, FH);
  const fill = (c, ...r) => { x.fillStyle = c; x.fillRect(...r); }, rr = (l, t, w, h, r) => { x.beginPath(); x.roundRect(l, t, w, h, r); }, mid = FW / 2;
  if (f.look === "marquee") {
    // A theater sign: bulbs around the act, the letterboard under it with where and when.
    fill(A, 0, 0, FW, FH); const g = x.createRadialGradient(mid, 430, 60, mid, 430, 760); g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(0,0,0,.28)"); fill(g, 0, 0, FW, FH);
    x.fillStyle = C; flyText(x, f.top, mid, 70, 860, 62, 1, { w: 600 });
    x.fillStyle = B; rr(70, 180, 940, 500, 44); x.fill(); x.fillStyle = A; rr(122, 232, 836, 396, 20); x.fill();
    const bulb = (cx, cy) => { x.fillStyle = "rgba(0,0,0,.22)"; x.beginPath(); x.arc(cx, cy + 3, 14, 0, 7); x.fill(); x.fillStyle = "#FFFBEA"; x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fill(); };
    for (let i = 0; i < 18; i++) { const cx = 96 + i * (888 / 17); bulb(cx, 206); bulb(cx, 654); } for (let i = 1; i < 9; i++) { const cy = 206 + i * (448 / 9); bulb(96, cy); bulb(984, cy); }
    x.save(); rr(122, 232, 836, 396, 20); x.clip(); x.fillStyle = C; const t = document.createElement("canvas").getContext("2d"), fit = z => flyText(t, f.act, 0, 0, 760, z, 3); let az = 210, hh = fit(az); while (hh > 356 && az > 70) { az -= 10; hh = fit(az); } flyText(x, f.act, mid, 430 - hh / 2, 760, az, 3); x.restore();   /* a long name on three lines gets smaller letters until it fits inside the bulbs */
    const bh = f.note ? many ? 520 : 400 : 550; fill("#FBFAF5", 70, 726, 940, bh); x.fillStyle = "rgba(0,0,0,.1)"; for (let y = 726 + 100; y < 726 + bh - 20; y += 100) x.fillRect(70, y, 940, 3);
    if (many) flyRows(x, f, 110, 860, 740, 712 + bh, "#B3261E", "#1A1A1F"); else { x.fillStyle = "#1A1A1F"; const m = document.createElement("canvas").getContext("2d"), pa = flyText(m, f.place, 0, 0, 860, 104, 2), wz = Math.max(36, Math.min(78, (bh - 90 - pa) / 2.1)), pb = flyText(m, f.when, 0, 0, 860, wz, 2), y = 726 + (bh - pa - pb - 30) / 2; flyText(x, f.place, mid, y, 860, 104, 2); x.fillStyle = "#B3261E"; flyText(x, f.when, mid, y + pa + 30, 860, wz, 2); }
    x.fillStyle = C; flyText(x, f.note, mid, many ? 1270 : 1178, 900, many ? 44 : 60, many ? 1 : 2, { w: 600 });
  } else if (f.look === "stripes") {
    // A record sleeve: bands of color sweeping around the corner, words set left.
    fill(A, 0, 0, FW, FH); const n = [B, A, B, A, B]; n.forEach((c, i) => { x.fillStyle = c; x.globalAlpha = c === B ? 1 - i * .16 : 1; x.beginPath(); x.arc(FW, 0, 560 - i * 92, 0, 7); x.fill(); x.globalAlpha = 1; });
    const L = { al: "left" }; x.fillStyle = B; flyText(x, f.top, 80, many ? 440 : 560, 880, 60, 1, { ...L, w: 600 }); x.fillStyle = C; const y0 = many ? 520 : 645, a = flyText(x, f.act, 76, y0, 930, many ? 130 : 165, 2, { ...L, lh: .94 });
    if (many) flyRows(x, f, 80, 920, y0 + a + 40, 1230, B, C); else { let y = y0 + a + 44; y += flyText(x, f.place, 80, y, 920, 76, 2, L) + 20; x.fillStyle = B; flyText(x, f.when, 80, y, 920, Math.max(34, Math.min(62, (1225 - y) / 2.1)), 2, L); }
    x.fillStyle = C; flyText(x, f.note, 80, 1256, 920, 46, 1, { ...L, w: 600 });
  } else if (f.look === "print") {
    // A show card off a letterpress: heavy bars of ink on card stock, every line set as wide as it goes.
    fill("#F6F4EE", 0, 0, FW, FH); fill(A, 0, 0, FW, 150); x.fillStyle = C; flyText(x, f.top, mid, 44, 960, 84, 1);
    x.fillStyle = A === "#BFDDF2" || A === "#E9B23C" ? B : A; const ink = x.fillStyle; const a = flyText(x, f.act, mid, 200, 990, many ? 210 : 330, 3, { lh: .9 }), y = 235 + a;
    fill(ink, 45, y, 990, 14); fill(ink, 45, y + 24, 990, 5);
    if (many) flyRows(x, f, 60, 960, y + 50, 1200, ink, "#1B1B1F"); else { x.fillStyle = "#1B1B1F"; const b = flyText(x, f.place, mid, y + 70, 980, 130, 2, { lh: .95 }); x.fillStyle = ink; flyText(x, f.when, mid, y + 110 + b, 980, Math.max(40, Math.min(96, (1190 - y - 110 - b) / 2.1)), 2); }
    fill(A, 0, 1215, FW, 135); x.fillStyle = C; flyText(x, f.note, mid, 1250, 960, 62, 1);
  } else {
    // Plain: lots of room, one line of color down the side.
    fill("#FFFFFF", 0, 0, FW, FH); fill(A, 0, 0, 46, FH); fill(B, 46, 0, 12, FH); const L = { al: "left" }, ink = "#17171C";
    x.fillStyle = "#6B6B73"; flyText(x, f.top, 140, 120, 860, 54, 1, { ...L, w: 600 }); x.fillStyle = ink; const a = flyText(x, f.act, 134, 210, 870, many ? 130 : 170, 3, { ...L, lh: .96 });
    if (many) flyRows(x, f, 140, 850, 210 + a + 50, 1200, A === "#BFDDF2" || A === "#E9B23C" ? B : A, ink); else { let y = Math.max(720, 270 + a); y += flyText(x, f.place, 140, y, 860, 84, 2, L) + 26; x.fillStyle = A === "#BFDDF2" || A === "#E9B23C" ? B : A; flyText(x, f.when, 140, y, 860, 66, 2, L); }
    x.fillStyle = "#6B6B73"; flyText(x, f.note, 140, 1236, 860, 46, 1, { ...L, w: 600 });
  }
}
