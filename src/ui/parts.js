// Small building blocks every screen uses: gig numbers, status dots, date boxes, rings, pills, gig rows, form fields, detail rows, helper tips, toasts.
const gno = (g, cls = "") => g && g.no ? `<span class="gno ${cls}">#${g.no}</span>` : "";
const gigLabel = g => g.no ? "Gig #" + g.no : g.title;
function status(g) {
  if (g.status === "paid") return { c: "ink", w: "Paid" };
  if (g.status === "invoiced") return isLate(g) ? { c: "red", w: "Late · " + diff(today(), dueDate(g)) + "d" } : { c: "blue", w: g.invoice && (g.invoice.auto || g.invoice.manual) ? "Awaiting payment" : "Invoiced" };
  if (g.status === "booked" && g.date < today()) return { c: "yellow", w: "Not paid yet" };
  return { booked: { c: "green", w: "Booked" }, inquiry: { c: "gray", w: "Inquiry" }, cancelled: { c: "red", w: "Cancelled" } }[g.status] || { c: "gray", w: g.status };
}
const stHTML = s => s.c === "ink" ? `<span class="st ink">${ICON.check}${s.w}</span>` : `<span class="st"><span class="dot d-${s.c}"></span>${esc(s.w)}</span>`;
// Each month has its own color (Dec ≠ Jan, Jun ≠ Jul), so you can see a new month start while scrolling. All dark enough for white text.
// Elementary-school-calendar rules (Christopher's): Sep is yellow, Jun orange, Jul 4th-of-July red, Oct orange…
// [color, text on it, text on the light page]. Yellow and orange months get dark text so they stay readable.
const MPAL = [["#2F5D8A", "#fff", "#2F5D8A"], ["#A63A68", "#fff", "#A63A68"], ["#2E7D4F", "#fff", "#2E7D4F"], ["#6A4FB0", "#fff", "#6A4FB0"], ["#E8B321", "#17171C", "#7A5A00"], ["#F5891F", "#17171C", "#A24F00"],
  ["#D21F2C", "#fff", "#D21F2C"], ["#17767E", "#fff", "#17767E"], ["#F6CB2C", "#17171C", "#7D6200"], ["#B9520F", "#fff", "#B9520F"], ["#7A3E2E", "#fff", "#7A3E2E"], ["#1E6B45", "#fff", "#1E6B45"]];
const MCOL = MPAL.map(m => m[0]), MTXT = MPAL.map(m => m[2]);
const cal = s => { const d = pd(s), m = MPAL[d.getMonth()]; return `<span class="cal" aria-hidden="true"><b style="--mc:${m[0]};color:${m[1]}">${MON[d.getMonth()]}</b><i class="num">${d.getDate()}</i><u>${d.getFullYear()}</u></span>`; };
const ring = (name, t, size) => `<span class="ring r-${t || "none"}"${size ? ` style="width:${size}px;height:${size}px"` : ""}><span${size ? ` style="font-size:${Math.round(size / 3)}px"` : ""}>${esc(initials(name))}</span></span>`;
const pill = (amt, t) => `<span class="pill num p-${t || "none"}">${money(amt)}</span>`;
// c = whose color the heading wears (a tab key); without it, the tab you're in.
// id = so something can point at it (Picky: "#id+*" is the card under it).
const sec = (l, r = "", c = "", id = "") => `<div class="sec"${id ? ` id="${id}"` : ""}${c ? ` data-c="${c}"` : ""}>${l}<span>${r}</span></div>`;
const tgroup = (t, inner) => `<div class="tg r-${t}"><div>${inner}</div></div>`;
// The dark top of every page: the title row, or the way back.
const night = html => `<header class="nh">${html}</header>`;
const backBtn = (label, right = "") => night(`<div class="backrow"><button class="back" onclick="back()">${ICON.back} ${esc(label)}</button>${originPill()}${right ? `<span class="bkr">${right}</span>` : ""}</div>`);
const empty = t => `<div class="empty">${t}</div>`;
const medal = t => ""; // v0.12: badges dropped; client names are tinted bronze / silver / gold / icy blue instead
const cname = (c, bold = true) => c ? `<span class="c-${tierOf(c.id) || "none"}" style="${bold ? "font-weight:600;" : ""}white-space:nowrap">${esc(c.name)}</span>` : "";
// Lists inside a page are fixed previews: no window that scrolls on its own (they were too hard to scroll past on a phone).
// The first few rows show; after that either a "Go to …" row (opts.more: the list's real home is another tab) or
// "Show all N", which opens the list in the page itself (ui.open). opts.n = how many rows to show (default 4).
function capList(key, rows, emptyHtml = "", opts = {}) {
  if (!rows.length) return emptyHtml;
  const n = opts.n || 4;
  if (opts.more) return rows.length <= n ? rows.join("") : rows.slice(0, n).join("") + opts.more(rows.length - n);
  if (rows.length <= n + 1) return rows.join("");
  const k = esc(key).replace(/'/g, "&#39;");
  const on = ui.open[key] || 0, left = rows.length - on;   // opened: 15 at a time
  if (!on) return rows.slice(0, n).join("") + `<button class="row more" onclick="ui.open['${k}']=${STEP};render()">${rows.length > STEP ? "Show more" : "Show all"} ${rows.length > STEP ? "· " + (rows.length - n) : rows.length}</button>`;
  return rows.slice(0, on).join("") + (left > 0 ? `<button class="row more" onclick="ui.open['${k}']=${on + STEP};render()">Show more · ${left}</button>` : "") + `<button class="row more" onclick="delete ui.open['${k}'];render()">Show less</button>`;
}
// No endless scrolls: a page's own long list (clients, musicians…) shows 15, then "Show more" adds 15.
// const cap = capper("clients"); cap.take(rows) for each group, in order, then cap.more() at the end. Reset by tab().
const STEP = 15;
function capper(key) {
  let left = ui.lim[key] || STEP, hid = 0;
  return { take(rs) { const r = rs.slice(0, left); left -= r.length; hid += rs.length - r.length; return r; },
    more: () => hid ? `<button class="btn2 gomore" onclick="ui.lim['${key}']=${(ui.lim[key] || STEP) + STEP};render()">Show more · ${hid}</button>` : "" };
}
// The "there's more" row at the end of a preview: says how many more and where they live.
const moreRow = (label, fn) => left => `<button class="row more" onclick="${fn}">${left} more · ${label} ›</button>`;
// Bands go by their initials on gig rows (Lupine Friday = LF) so the client still fits. Editable on the band.
const bandShort = b => b.short || initials(b.name, 4).replace(/[^A-Z0-9]/g, "") || b.name;
const whoPlayed = g => { const b = band(g.act); return b ? bandShort(b) : actName(g); };
function gigRow(g, opts = {}) {
  const c = client(g.clientId);
  // Second line: who played, then the client (the venue only when there's no client).
  const who = `<span style="color:var(--ink);font-weight:600">${esc(whoPlayed(g))}</span>`;
  const sub = opts.history ? `<div class="t2 ell">${who}</div>` : `<div class="t2 ell">${who}${c ? " · " + cname(c) : venueLabel(g) ? " · " + esc(venueLabel(g)) : ""}</div>`;
  const th = takeHome(g), split = payoutTotal(g) > 0;
  const inner = `${cal(g.date)}<div class="grow"><div class="t1 ell">${gno(g)}${lockI(g)}${esc(g.title)}</div>${sub}</div>
  <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px">${opts.owed ? `<b class="num" style="font-size:16px">${money(owed(g))}</b>` : pill(th, gigTier(th))}${split && !opts.owed ? `<span class="t2 num" style="margin:-3px 2px 0">of ${money(g.pay)}</span>` : ""}${stHTML(status(g))}</div>`;
  // Picking gigs for a batch change: the whole card is a checkbox.
  if (opts.sel) return `<label class="row" style="cursor:pointer"><input type="checkbox" class="gsel" value="${g.id}" ${SEL.ids.has(g.id) ? "checked" : ""} onchange="selTog(this.value,this.checked)" style="width:22px;height:22px;flex:none;accent-color:var(--ink)" aria-label="Pick ${esc(g.title)}, ${fdate(g.date)}">${inner}</label>`;
  return `<button class="row" onclick="openGig('${g.id}'${opts.ctx ? `,'${opts.ctx[0]}','${opts.ctx[1]}'` : ""})">${inner}</button>`;
}
// A handful of gig cards, fixed in the page (no window, nothing to scroll inside). For more, the button under them goes
// to the Gigs tab: gigs always live in Gigs. opts.n = how many cards, opts.more = [label, onclick].
function gigCards(gs, opts = {}) {
  const n = opts.n || 5, show = gs.slice(0, n);
  return `<div class="gcards">${show.map(g => `<div data-id="${g.id}" data-d="${g.date}" class="card tl-i">${gigRow(g, opts)}</div>`).join("")}</div>` +
    (opts.more ? `<button class="btn2 gomore" onclick="${opts.more[1]}">${opts.more[0]}</button>` : "");
}
function toast(msg) { document.querySelectorAll(".toast").forEach(x => x.remove()); const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
// "Saved 3:42 PM" on anything with its own Save button. saveStamp(k) when it's saved; tap the mark for the exact time.
function saveStamp(k) { (D.saved = D.saved || {})[k] = Date.now(); }
const stampDay = d => iso(d) === today() ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : `${MON[d.getMonth()]} ${d.getDate()}`;
const savedAt = ms => +ms ? `<button type="button" class="svd" data-at="${+ms}" onclick="savedPop(this)">${ICON.check} Saved ${stampDay(new Date(+ms))}</button>` : "";
const savedMark = k => `<span data-mark="${k}" style="display:contents">${savedAt((D.saved || {})[k])}</span>`;
// The end of a page's save function. quiet = you only left a box: keep it and update the mark, without redrawing the page.
function kept(k, quiet, msg = "Saved") { saveStamp(k); if (quiet) { keepData(); document.querySelectorAll(`[data-mark="${k}"]`).forEach(e => e.innerHTML = savedAt(D.saved[k])); } else save(); toast(msg); }
function savedPop(b) {
  const had = b.querySelector(".svp"); document.querySelectorAll(".svp").forEach(x => x.remove()); if (had) return;
  const d = new Date(+b.dataset.at); b.insertAdjacentHTML("beforeend", `<span class="svp" role="status">Last saved ${d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>`);
}
addEventListener("click", e => { if (!e.target.closest(".svd")) document.querySelectorAll(".svp").forEach(x => x.remove()); });
const shead = (title, right = "") => `<div class="shead"><h2>${title}</h2>${right || `<button class="back" onclick="closeTop()">Close</button>`}</div>`;
// Proper Case: every word starts with a capital ("christopher hall" → "Christopher Hall", "jess Moreno" → "Jess Moreno").
// Never lowercases anything you typed (McDonald, DJ stay as they are). Small joining words stay small mid-name ("Bar of the Lake").
const SMALLW = new Set(["of", "the", "and", "at", "on", "in", "for", "a", "an", "to", "by", "or", "de", "la", "del", "da", "van", "von", "der"]);
const nameCase = v => !v || /@|:\/\/|www\./.test(v) ? v : v.replace(/(^|[\s\-/&(])([a-z])([^\s\-/&(]*)/g, (m, a, b, rest, at) => at > 0 && a === " " && SMALLW.has(b + rest) ? m : a + b.toUpperCase() + rest);
const val = id => { const e = document.getElementById(id); if (!e) return ""; const v = e.value.trim(); return e.dataset && "name" in e.dataset ? nameCase(v) : v; };
// Put the cursor at the end of a typing box (only when you asked to type: the rename pencil). Called straight from the tap.
function focusEnd(id) {
  const e = typeof id === "string" ? document.getElementById(id) : id; if (!e) return;
  e.focus({ preventScroll: true });
  try { const n = e.value.length; e.setSelectionRange(n, n); } catch (x) { /* some boxes (email, number) have no cursor to place */ }
  setTimeout(() => { if (document.activeElement === e && !document.documentElement.classList.contains("kb")) centerOn(e); }, 320);   // with the keyboard up, centerTyping does it
}
// Bring a box to the middle of what's visible (the sheet already shrinks to sit above the keyboard when it's up).
// No cursor, no keyboard: a box that opens with a suggested name in it is usually right as it is.
function centerOn(id) { const e = typeof id === "string" ? document.getElementById(id) : id; if (e) requestAnimationFrame(() => e.scrollIntoView({ block: "center", behavior: "smooth" })); }
// "+ New client…" and friends: show (or hide) the new-name box and center it. It never grabs the cursor or the keyboard.
function showNew(boxId, on, inId) { const b = document.getElementById(boxId); if (!b) return; b.style.display = on ? "block" : "none"; if (on) centerOn(inId); }
const field = (label, inner) => `<label class="f"><span>${label}</span>${inner}</label>`;
// Names get Proper Case: the keyboard capitalizes each word, and an all-lowercase name is fixed when you leave the box.
// Proper Case is the rule for every typing box made with input(): names, places, titles, roles, addresses. A new box gets it
// without doing anything. The only ones left as typed are in PLAIN (sentences, codes, links, word lists, payment handles).
const PLAIN = /(^|_)(code|short|gwords|words|new|note|paNote|loadIn|power|stage|venmo|zelle|match|q|top)$/;
const NAMEY = { test: id => !PLAIN.test(id) };
const input = (id, v, attrs = "") => `<input id="${id}" value="${esc(v)}" ${NAMEY.test(id) && !/type=/.test(attrs) ? 'autocapitalize="words" data-name ' : ""}${attrs}>`;
// A money box: "$" inside, number keypad, big numbers.
const moneyIn = (id, v, attrs = "") => `<span class="mi"><b>$</b><input id="${id}" value="${esc(v === 0 ? "" : v ?? "")}" inputmode="decimal" autocomplete="off" ${attrs}></span>`;
// $ / % switch for amounts (the number keypad has no % key).
const unitT = (id, pct) => `<div class="unit" id="${id}" role="group" aria-label="Dollars or percent"><button type="button" class="${pct ? "" : "on"}" aria-pressed="${!pct}" onclick="unitSet(this)">$</button><button type="button" class="${pct ? "on" : ""}" aria-pressed="${!!pct}" onclick="unitSet(this)">%</button></div>`;
// A percent box: the number on the right, up against its own %, with room between them. Rule: text never crowds a fixed symbol in a box.
const pctIn = (id, v, attrs = "") => `<span class="mi pc"><b>%</b><input ${id ? `id="${id}" ` : ""}value="${esc(v ?? "")}" inputmode="decimal" autocomplete="off" placeholder="0" ${attrs}></span>`;
// The box next to a $ / % switch: the symbol changes sides with it ($ in front, % behind).
function symSet(m, pct) { if (!m) return; m.classList.toggle("pc", pct); m.querySelector("b").textContent = pct ? "%" : "$"; }
function unitSet(b) { symSet(b.parentNode.parentNode.querySelector(".mi"), b.textContent === "%"); [...b.parentNode.children].forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); if (PO && $("#po_lines")) poRead(); }
const isPct = id => { const e = $("#" + id + " .on"); return !!e && e.textContent === "%"; };
const num = v => +String(v || "").replace(/[$,\s]/g, "") || 0;
const select = (id, opts, cur, attrs = "") => `<select id="${id}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(cur) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
// Tap-to-edit detail rows for People pages (venue, musician, band), same look as the gig page.
const prow = (label, valueHTML, onclick) => `<div class="drow"><button class="dl" onclick="${onclick}"><span class="k">${label}</span><span class="v">${valueHTML}</span></button></div>`;
const ph = t => `<span class="add">+ ${t}</span>`;
const PENCIL = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="M14.5 5.5l3 3"/></svg>`;
const pencil = (fn, what) => `<button class="pencil" onclick="${fn}" aria-label="Edit ${esc(what)}">${PENCIL}</button>`;
// Short stat labels you can tap to see what they mean.
const HELPGO = `<button class="lnk" style="padding:0" onclick="goSpot('profile','#s_loadInMin')">Change them ›</button>`;
const HELP = {
  c30: "Gig pay for the gigs you played for them in the last 30 days, paid or not.",
  cytd: "Gig pay for the gigs you've played for them since January 1.",
  cowe: "What they still owe you: played gigs not paid in full yet.",
  cavg: "Your average take-home per gig with them over the last 12 months (gig pay minus what you paid others, plus tips).",
  cpm: "Your take-home from them over the last 12 months, divided by 12.",
  cp12: "How many gigs you've played for them in the last 12 months.",
  chr: "Your take-home from their gigs in the last 12 months, divided by all the hours they took: playing, load-in (or call time), pack-out and the drive there and back when it's known. Usual load-in and pack-out are in your Profile. " + HELPGO,
  chrs: "All the hours their gigs took in the last 12 months, door to door.",
  ghr: "Your take-home from this gig divided by the hours it took, door to door.",
  ghrs: "Playing, plus load-in (or call time), pack-out and the drive there and back. Usual load-in and pack-out are in your Profile; a load-in or call time on this gig is used instead. " + HELPGO,
};
const statBtn = (key, k, v, style = "", light) => `<button class="stat${light ? " lite" : ""}" style="text-align:left${ui.help === key ? ";box-shadow:inset 0 0 0 2px var(--blue)" : ""}" onclick="ui.help=ui.help==='${key}'?'':'${key}';render()" aria-expanded="${ui.help === key}"><div class="k">${k} <span style="opacity:.6" aria-hidden="true">ⓘ</span></div><div class="v num" style="${style}">${v}</div></button>`;
const statHelp = keys => keys.includes(ui.help) ? `<p class="hint" style="margin:8px 4px 0;color:var(--ink)">${HELP[ui.help]}</p>` : "";
const lockI = g => isLocked(g) ? `<span class="lk" title="Has its own settings, locked to this gig" aria-label="Locked">${ICON.lock}</span>` : "";
// A friendly nudge, never a blocker. Each tip can be closed for good (✕). Tips that wait for you to get stuck use
// a timer: if a screen that should take ~2 minutes has been open much longer, the helper offers the shortcut.
const TIPS_KEY = ownKey("gig-app-tips");
const tipsOff = () => { try { return JSON.parse(localStorage.getItem(TIPS_KEY)) || {}; } catch { return {}; } };
function tipOff(k, el) { const o = tipsOff(); o[k] = 1; localStorage.setItem(TIPS_KEY, JSON.stringify(o)); const t = el && el.closest(".tip"); if (t) t.remove(); }
const tip = (k, html, pop) => pickyMode() !== "tour" || tipsOff()[k] ? "" : `<div class="tip${pop ? " pop" : ""}" data-tip="${k}"><span class="who" aria-hidden="true">${picky("hi", 30)}</span><div class="grow">${html}</div><button class="x" aria-label="Don't show this tip again" onclick="tipOff('${k}',this)">×</button></div>`;
let TIMER = null;
function slowTip(ms, k, html, where) {
  clearTimeout(TIMER);
  TIMER = setTimeout(() => { const box = document.getElementById(where); if (box && box.isConnected && pickyMode() === "tour" && !box.querySelector(".tip")) box.insertAdjacentHTML("afterbegin", tip(k, html, true)); }, ms);
}
