// What a person can see on the pretend phone right now, as numbered lines. `eyes` runs inside the page.
// It knows nothing about the app's code: everything is worked out from what is drawn, by asking the browser what is on top
// at each spot. So something behind a pop-up, under the taskbar or scrolled away is never listed, in any version of the app.
export function eyes() {
  const W = innerWidth, H = innerHeight, squash = s => String(s || "").replace(/\s+/g, " ").trim();
  const CTRL = "button,a[href],input,textarea,select,summary,[role=button],[role=switch],[role=tab],[role=checkbox],[role=radio],[role=link]";
  const TICK = "input[type=checkbox],input[type=radio]";
  const cs = e => getComputedStyle(e);
  const clipped = (el, x, y) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = cs(p); if (s.overflowX !== "visible" || s.overflowY !== "visible") { const r = p.getBoundingClientRect(); if (x < r.left - 1 || x > r.right + 1 || y < r.top - 1 || y > r.bottom + 1) return true; } if (s.position === "fixed") break; } return false; };
  const fixedRoot = e => { for (; e && e !== document.body; e = e.parentElement) if (cs(e).position === "fixed") return e; return null; };
  const stickyRoot = e => { for (; e && e !== document.body; e = e.parentElement) if (cs(e).position === "sticky") return cs(e).bottom !== "auto" ? e : null; return null; };
  // A bar fixed at the bottom (the taskbar): the page fades out behind it and in the sliver under it, so nothing of the page counts from its top down.
  let floorY = H; for (const y of [H - 20, H - 40, H - 60]) { const f = fixedRoot(document.elementFromPoint(W / 2, y)), r = f && f.getBoundingClientRect(); if (r && r.height < H * .3 && r.width > W * .7 && r.top > H * .5) { floorY = r.top; break; } }
  const sees = (el, x, y) => {
    if (y >= floorY && !fixedRoot(el)) return false;
    if (x < 0 || y < 0 || x >= W || y >= H || el.closest("[inert]")) return false;
    const hit = document.elementFromPoint(x, y); if (!hit) return false;
    if (hit === el || el.contains(hit)) return true;
    const f = fixedRoot(hit); if (f && !f.contains(el)) return cs(el).pointerEvents === "none" && !!fixedRoot(el);
    if (cs(el).pointerEvents === "none") return !clipped(el, x, y);
    if (hit.contains(el)) return hit !== document.body && hit !== document.documentElement && hit.id !== "app" && !clipped(el, x, y);
    const l = el.closest("label"); return !!l && l.contains(hit) && !clipped(el, x, y);   // a switch's invisible box lies over its picture
  };
  const spots = r => [[.5, .5], [.08, .5], [.92, .5], [.5, .15], [.5, .85]].map(([a, b]) => [r.left + r.width * a, r.top + r.height * b]);
  const onScreen = el => { const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3 && spots(r).some(([x, y]) => sees(el, x, y)); };
  const shown = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });

  // ---- which layer is on top ----
  const modals = [...document.querySelectorAll("[role=dialog],[role=alertdialog],[aria-modal=true]")].filter(m => m.checkVisibility() && !m.closest("[inert]") && onScreen(m));
  const top = modals[modals.length - 1] || null, h = top && top.querySelector("h1,h2,h3");
  const layer = top ? squash(h ? h.textContent : top.getAttribute("aria-label")) || "(no title)" : "";
  const full = top ? top.getBoundingClientRect().height > H * .95 && top.getBoundingClientRect().top < 5 : false;
  const kind = !top ? "" : top.getAttribute("role") === "alertdialog" ? "question" : top.closest(".pkov") ? "pick list" : full ? "full screen" : "pop-up";

  // ---- collect: every visible piece of text belongs to one "unit": a control, a tick box with its label, or a row of plain text ----
  const units = new Map();
  const unit = (el, k) => { let u = units.get(el); if (!u) units.set(el, u = { el, k, bits: [] }); return u; };
  const blockOf = e => { while (e.parentElement && /^(inline|contents)/.test(cs(e).display) && !e.matches(CTRL)) e = e.parentElement; return e; };
  const multi = el => { const t = new Set(); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (squash(w.currentNode.data)) t.add(blockOf(w.currentNode.parentElement)); return t.size; };
  // Does it look like a button? A wide row with a few texts in it, or with nothing drawn around it, reads as a plain row even if a tap does something.
  const looks = new Map();
  const buttony = el => {
    if (looks.has(el)) return looks.get(el);
    const s = cs(el), r = el.getBoundingClientRect(), wide = r.width > W * .6, painted = s.backgroundImage !== "none" || !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(s.backgroundColor) || s.boxShadow !== "none" || parseFloat(s.borderLeftWidth) > 0;
    const tinted = (() => { const c = (s.color.match(/[\d.]+/g) || []).map(Number); return Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) > 60; })();
    const v = el.matches("select,input,textarea,[role=switch],[role=tab]") || !(wide && multi(el) >= 2) && (!wide || painted || tinted);
    looks.set(el, v); return v;
  };
  const rowOf = start => {
    const tapRow = start.closest("[onclick],button,a[href],label,summary,[role=button]");
    if (tapRow && tapRow.getBoundingClientRect().height < H * .4) return tapRow;
    let e = blockOf(start);
    for (let p = e.parentElement; p && !p.matches("body,#app,header,nav,main,section,[role=dialog]"); p = p.parentElement) {
      const r = p.getBoundingClientRect(); if (r.height > (r.width < W * .6 ? 165 : 88) || squash(p.textContent).length > 170 || [...p.querySelectorAll(CTRL)].filter(c => c.checkVisibility()).length > 2) break; e = p;
    }
    return e;
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, p = n.parentElement; let t = squash(n.data); if (!t || !p || p.closest("script,style,noscript,option,textarea,select") || !shown(p)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const rs = [...rg.getClientRects()].filter(r => r.width > 1.5 && r.height > 4);
    if (cs(p).overflowX !== "visible") { const o = p.getBoundingClientRect(); if (o.width < 3 || o.height < 3) continue; }   // words only a screen reader gets
    const seen = rs.filter(r => [[.5, .5], [.1, .5], [.9, .5]].some(([a, b]) => sees(p, r.left + r.width * a, r.top + r.height * b))); if (!seen.length) continue;
    // Words cut off with "…" are read the way they look.
    const bl = blockOf(p), bs = cs(bl); if (bs.textOverflow === "ellipsis" && bs.overflowX !== "visible" && bl.scrollWidth > bl.clientWidth + 1 && bl.childNodes.length === 1) t = t.slice(0, Math.max(3, Math.floor(t.length * bl.clientWidth / bl.scrollWidth) - 1)).trim() + "…";
    const ctl = p.closest(CTRL), lab = p.closest("label"), box = lab && lab.querySelector("input,textarea,select");
    const r = seen[0], bit = { t, b: bl, x: r.left, y: r.top, h: r.height, size: parseFloat(cs(p).fontSize), node: p };
    if (ctl && buttony(ctl)) unit(ctl, "ctl").bits.push(bit);
    else if (box && box.matches(TICK)) unit(lab, "tick").bits.push(bit);
    else if (box && onScreen(box)) unit(box, "ctl").bits.push(bit);
    else unit(rowOf(p), "text").bits.push(bit);
  }
  // Words the styles draw (a small tag on a card, say): they're on the screen like any other.
  document.querySelectorAll("#app *, [role=dialog] *").forEach(e => ["::before", "::after"].forEach(ps => {
    let c = getComputedStyle(e, ps).content; if (!c || c === "none" || c === "normal" || !/[a-z]{2}/i.test(c)) return;
    c = squash(c.replace(/attr\(([\w-]+)\)/g, (m, a) => e.getAttribute(a) || "").replace(/["]/g, "")); if (!/[a-z]{2}/i.test(c) || /counter|url\(/.test(c) || !shown(e) || !onScreen(e)) return;
    const r = e.getBoundingClientRect(), ctl = e.closest(CTRL), u = ctl && buttony(ctl) ? unit(ctl, "ctl") : unit(rowOf(e), "text"), bit = { t: c, b: ps, x: r.left, y: r.top, h: 14, size: 12, node: e };
    ps === "::before" ? u.bits.unshift(bit) : u.bits.push(bit);
  }));
  document.querySelectorAll(CTRL).forEach(c => {
    if (units.has(c)) return; const lab = c.closest("label");
    if (c.matches(TICK)) { const o = lab || c; if (!units.has(o) && onScreen(o) && !squash(o.textContent)) unit(o, "tick"); return; }
    if (c.matches("input[type=hidden]") || !shown(c) || !onScreen(c)) return;
    if (c.matches("button,a,summary,[role]") && [...c.querySelectorAll("*"), c].some(e => !e.closest(".vh") && [...e.childNodes].some(n => n.nodeType === 3 && squash(n.data)) && e.checkVisibility() && e.getBoundingClientRect().width > 2)) return;   // it has words, but they're off the screen
    unit(c, "ctl");
  });
  document.querySelectorAll("canvas,img").forEach(c => { const r = c.getBoundingClientRect(); if (r.width > 60 && r.height > 60 && shown(c) && onScreen(c) && !c.closest("button,a")) unit(c, "pic"); });

  // ---- words for each unit ----
  const ON = /(^|\s)(on|active|sel|selected|current|picked)(\s|$)/;
  const isOn = el => { const a = ["aria-pressed", "aria-selected", "aria-checked", "aria-current", "aria-expanded"].map(k => el.getAttribute(k)); return a.slice(0, 4).some(v => v && v !== "false") || a.every(v => v == null) && ON.test(el.getAttribute("class") || ""); };
  const after = el => { for (const e of [el, ...el.querySelectorAll("*")].slice(0, 40)) { const c = cs(e, "::after"), t = (getComputedStyle(e, "::after").content || "").replace(/^"|"$/g, ""); if (/^[›>→]$/.test(t)) return " ›"; } return ""; };
  const join = bits => { let s = "", last = null; bits.forEach(b => { s += (!s ? "" : b.b === last ? " " : " | ") + b.t; last = b.b; }); return s.replace(/\s+([,.!?:;)”])/g, "$1").replace(/ \| ([›·*])/g, " $1"); };
  const nice = (type, v) => { if (!v) return ""; if (type === "date") { const d = new Date(v + "T12:00"); return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }); } if (type === "time") { let [a, b] = v.split(":").map(Number); return `${a % 12 || 12}:${String(b).padStart(2, "0")} ${a < 12 ? "AM" : "PM"}`; } return v; };
  const nameOf = el => squash(el.getAttribute("aria-label") || (el.getAttribute("aria-labelledby") || "").split(" ").map(i => (document.getElementById(i) || {}).textContent || "").join(" ") || el.getAttribute("title") || (el.querySelector && el.querySelector("svg title,img[alt]") || {}).textContent || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`) || {}).textContent);
  const list = [...units.values()].map(u => {
    const { el, k } = u, r = el.getBoundingClientRect(), stuck = stickyRoot(el), floor = stuck && stuck.getBoundingClientRect(), off = el.disabled || el.getAttribute("aria-disabled") === "true" ? " (grayed out)" : "";
    let text = "", words = join(u.bits);
    if (k === "tick") {
      const i = el.matches(TICK) ? el : el.querySelector(TICK), sw = !words && r.width < 80 && !!el.querySelector("i,span") || i.getAttribute("role") === "switch";
      if (sw) { let n = nameOf(i) || nameOf(el) || words; if (!n) { const row = el.parentElement && el.parentElement.querySelector(".t1"); n = squash(row && row.textContent); } text = `[ switch${n ? " " + n : ""}: ${i.checked ? "ON" : "OFF"} ]`; }
      else text = `(${i.checked ? "x" : " "}) ${words || nameOf(i) || "(a box to tick)"}`;
    } else if (k === "pic") text = `(a picture${nameOf(el) || el.alt ? ": " + (nameOf(el) || el.alt) : ""})`;
    else if (k === "text") {
      const big = Math.max(...u.bits.map(b => b.size)) >= 20 && words.length < 90 && !words.includes(" | ") && !el.matches("[onclick],button,a");
      text = (big ? `== ${words} ==` : words) + (el.matches("[onclick],button,a,[role=button]") ? after(el) : "") + (el.matches("button,a") && isOn(el) ? " (picked)" : "");
    } else if (el.matches("input,textarea")) {
      const type = (el.getAttribute("type") || "text").toLowerCase();
      if (/^(button|submit|reset)$/.test(type)) text = `[ ${el.value} ]`;
      else {
        const marks = u.bits.filter(b => /^[$%]$/.test(b.t)), sign = (marks[0] || {}).t || "", why = u.bits.filter(b => b.node.closest("[role=alert]")).map(b => b.t).join(" "), lab = join(u.bits.filter(b => !marks.includes(b) && !b.node.closest("[role=alert]"))) || nameOf(el);
        words = [lab, why].filter(Boolean).join(" ");
        const v = nice(type, el.value), ph = el.placeholder ? `empty, hint: ${el.placeholder}` : "empty", what = type === "date" ? "date box, " : type === "time" ? "time box, " : type === "file" ? "pick a file, " : "";
        text = `< ${lab ? lab + ": " : ""}${what}${v ? (sign === "$" ? "$" : "") + v + (sign === "%" ? "%" : "") : (sign === "$" ? "$, " : "") + ph + (sign === "%" ? ", %" : "")} >${why ? `  !! ${why}` : ""}${document.activeElement === el ? "  (you're typing here)" : ""}`;
      }
    } else if (el.matches("select")) { const why = u.bits.filter(b => b.node.closest("[role=alert]")).map(b => b.t).join(" "), lab = join(u.bits.filter(b => !b.node.closest("[role=alert]"))) || nameOf(el), o = el.options[el.selectedIndex]; words = [lab, o && o.text, why].filter(Boolean).join(" "); text = `[ ${lab ? lab + ": " : ""}${o ? o.text : ""} ▾ ]${why ? `  !! ${why}` : ""}`; }
    else text = words ? `[ ${words} ]${isOn(el) ? " (on)" : ""}` : `[ icon: ${nameOf(el) || "no name"} ]${isOn(el) ? " (on)" : ""}`;
    const b0 = u.bits[0], bar = fixedRoot(el), atEnd = !!floor && floor.top > H * .6 && H - floor.bottom < 60 || !!bar && !(top && (bar.contains(top) || top.contains(bar))) && bar.getBoundingClientRect().top > H * .5;
    const note = !!bar && !bar.querySelector(CTRL) && !bar.matches(CTRL) && bar !== top && !(top && bar.contains(top));
    // Little dots drawn on a small button (a day with a gig on it) are something you can see too.
    if (k === "ctl" && r.width < 70 && r.height > 20) { const dots = [...el.querySelectorAll("*")].filter(e => { const q = e.getBoundingClientRect(); return !e.firstChild && q.width > 3 && q.width < 11 && Math.abs(q.width - q.height) < 2 && !/^rgba\(0, 0, 0, 0\)$/.test(cs(e).backgroundColor); }).length; if (dots) text = text.replace(/ \]/, " " + "•".repeat(dots) + " ]"); }
    return { el, k, text: text + off, words, w: r.width, y: Math.max(r.top, b0 ? Math.min(...u.bits.map(b => b.y)) : r.top), x: r.left, h: r.height, atEnd: atEnd && !note, note };
  });
  // Order: top to bottom, left to right; what sits inside or beside a row comes right after it, indented.
  const parentOf = u => list.filter(o => o !== u && o.k === "text" && o.el.contains(u.el)).sort((a, b) => a.h - b.h)[0] || null;
  list.forEach(u => u.up = parentOf(u));
  list.forEach(u => { if (!u.up && u.k !== "text" && u.k !== "tick" && !u.atEnd) { const mid = u.y + u.h / 2, row = u.el.parentElement && u.el.parentElement.getBoundingClientRect(); const o = row && row.height < 130 && list.find(o => o !== u && !o.up && o.k === "text" && u.el.parentElement.contains(o.el) && o.x < u.x && mid > o.y - 8 && mid < o.y + o.h + 8); if (o) u.up = o; } });
  const roots = list.filter(u => !u.up), mid = u => u.y + Math.min(u.h, H) / 2, across = (a, b) => Math.abs(mid(a) - mid(b)) < Math.min(a.h, b.h) / 2 ? a.x - b.x : a.y - b.y || a.x - b.x;
  roots.sort((a, b) => b.note - a.note || a.atEnd - b.atEnd || across(a, b));
  const out = []; const put = (u, d) => { out.push({ ...u, d }); list.filter(c => c.up === u).sort(across).forEach(c => put(c, d + 1)); }; roots.forEach(u => put(u, 0));

  // ---- can it scroll? ----
  let sc = null; const from = top ? document.elementFromPoint(W / 2, Math.min(H - 5, top.getBoundingClientRect().top + top.getBoundingClientRect().height / 2)) : null;
  for (let e = from; e && e !== document.body; e = e.parentElement) if (/(auto|scroll)/.test(cs(e).overflowY) && e.scrollHeight > e.clientHeight + 2) { sc = e; break; }
  const S = sc ? { y: sc.scrollTop, max: sc.scrollHeight - sc.clientHeight } : top ? { y: 0, max: 0 } : { y: scrollY, max: document.documentElement.scrollHeight - innerHeight };
  const box = (sc || top || document.documentElement).getBoundingClientRect();
  // Another card peeking in at the edge of the screen (a hint that you can swipe).
  let pl = false, pr = false; if (!top) document.querySelectorAll("#app [inert]").forEach(e => { const r = e.getBoundingClientRect(); if (r.height < 40 || r.top > H * .85 || r.bottom < 40) return; if (r.left < W - 4 && r.left > W * .7) pr = true; if (r.right > 4 && r.right < W * .3) pl = true; });
  const peek = pl && pr ? "left and right" : pl ? "left" : pr ? "right" : "";
  const head = [...document.querySelectorAll("#app h1,#app h2")].find(e => shown(e)), page = squash(head && head.textContent);
  let where = ""; try { const s = nav.stack[nav.stack.length - 1]; where = nav.tab + (s ? "/" + s.view + (s.id ? ":" + s.id : "") : ""); } catch (e) {}
  const a = document.activeElement, typing = !!a && (a.matches("textarea") || a.matches("input") && !/^(checkbox|radio|button|submit|reset|file|range|color|date|time|month)$/.test(a.type));
  window.__eyes = out.map(u => u.el);
  return {
    layer, kind, page, where, typing, peek, more: S.max - S.y > 12, less: S.y > 12, y: Math.round(S.y), area: { top: Math.max(0, box.top), bottom: Math.min(H, box.bottom) }, W, H,
    lines: out.map(u => ({ text: u.text, words: u.words, d: u.d, y: u.y + Math.min(u.h, H) / 2, h: u.h, end: u.atEnd, note: u.note, tag: u.el.tagName, type: u.el.getAttribute("type") || "" })),
    sig: [where, page, layer].join(" | "),
  };
}

// Where to put the finger for line n: the middle of what's showing of it, never on a smaller button inside it.
export function aim(n) {
  const el = (window.__eyes || [])[n]; if (!el || !el.isConnected) return null;
  const CTRL = "button,a[href],input,textarea,select,summary,[role=button],label", H = innerHeight, r = el.getBoundingClientRect();
  const t = Math.max(0, r.top), b = Math.min(H, r.bottom), pts = [[.5, .5], [.3, .5], [.15, .5], [.7, .5], [.5, .25], [.5, .75], [.08, .5], [.92, .5], [.3, .2], [.3, .8]].map(([x, y]) => [r.left + r.width * x, t + (b - t) * y]);
  const ok = ([x, y]) => { const hit = document.elementFromPoint(x, y); if (!hit) return 0; if (hit === el) return 2; if (el.contains(hit)) { const c = hit.closest(CTRL); return !c || c === el || c.contains(el) || el.matches("label") ? 2 : 0; } const l = el.closest("label"); return l && l.contains(hit) ? 1 : hit.contains(el) && getComputedStyle(el).pointerEvents === "none" ? 1 : 0; };
  const p = pts.find(p => ok(p) === 2) || pts.find(p => ok(p) === 1); if (!p) return null;
  return { x: p[0], y: p[1], left: Math.max(0, r.left), right: Math.min(innerWidth, r.right), tag: el.tagName, type: (el.getAttribute("type") || "").toLowerCase() };
}
