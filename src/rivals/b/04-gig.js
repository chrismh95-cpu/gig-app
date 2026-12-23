// The gig page: today's page, minus what you don't track. Every part has the dots right on it.
function rb_statusBar(g) {
  const L = STATUSES.filter(([k]) => (k !== "invoiced" || rb_on("invoices")) && (!["invoiced", "paid"].includes(k) || rb_on("pay")) || g.status === k);
  return `<div class="stbar" role="radiogroup" aria-label="Status">${L.map(([k, l, col]) => `<button role="radio" aria-checked="${g.status === k}" class="${g.status === k ? "on s-" + col : k === "invoiced" && invDue(g) ? "due" : ""}" onclick="setStatus('${g.id}','${k}')">${k === "paid" && g.status === k ? ICON.check : ""}${l}</button>`).join("")}</div>`;
}
// Paid asks how, so the payment says Cash when it was cash. The rest is today's.
function rb_setStatus(id, s) { const g = gig(id); return s === "paid" && g && g.status !== "paid" && (rb_bal(g) > 0 || !+g.pay) ? rb_paid(id) : rb_was.setStatus(id, s); }
function rb_gigHero(g) {
  return rb_dom(rb_was.gigHero(g), f => {
    const r = k => f.querySelector(`[data-r="${k}"]`), lnk = f.querySelector(".drow:not([data-r])");
    const blank = (e, ks, name) => { if (e && e.querySelector(".add")) { e.classList.add("rb-blank"); e.insertAdjacentHTML("beforeend", rb_dots(ks, "", name)); } };
    if (!rb_on("clients")) r("client").remove(); else blank(r("client"), "clients", "Client");
    if (!rb_on("venues")) { const v = r("venue"), b = v.querySelector(".dl"); b.setAttribute("onclick", `gigEdit('${g.id}','venue')`); v.querySelector(".k").textContent = "Where"; const p = v.querySelector(".dchg"); if (p) p.remove(); const a = v.querySelector(".add"); if (a) a.textContent = "+ Add the place"; else v.querySelector(".v").innerHTML = v.querySelector(".v").innerHTML.replace("&nbsp;›", ""); }
    else blank(r("venue"), "venues", "Venue");
    if (!rb_on("bands")) r("playing").remove();
    if (!rb_on("pay")) r("pay").remove(); else if (!rb_on("invoices")) r("pay").querySelectorAll(".v>br,.v>.t2,.v>.lk").forEach(e => e.remove());
    if (rb_on("pay") && !+g.pay && r("pay") && !(g.skip && g.skip.pay)) r("pay").querySelector(".v").innerHTML = `<span class="add">+ Add the pay</span>`;
    if (lnk && !rb_on("links")) { lnk.remove(); const l = r("linked"); if (l) l.remove(); } else blank(lnk, "links", "Linked gigs");
    if (!rb_on("invoices")) { const n = f.querySelector(".gno.big"); if (n) n.remove(); const top = f.querySelector(".ghero>div>div:first-child"); if (top && !top.textContent.trim()) top.remove(); }
  });
}
function rb_gig(id) {
  const g = gig(id); if (!g) return rb_V.gig(id);
  return rb_dom(rb_V.gig(id), f => {
    const bal = rb_bal(g), past = g.date <= today(), inv = rb_on("invoices"), sent = !!(g.invoice && g.invoice.sentAt);
    if (!rb_on("pay")) { rb_cut(f, "Getting paid"); rb_cut(f, "Pay"); if (!rb_on("expenses")) { const x = f.querySelector("#g_exp"); if (x) x.closest(".card").remove(); } }
    else {
      const head = rb_sec(f, "Getting paid"), L = rb_under(head), card = L.find(e => e.matches(".card")), ext = f.querySelector("#g_ext");
      L.forEach(e => { if (e !== card && !(inv && (e === ext || e.matches("p.hint")))) e.remove(); });
      if (!inv) { const r = card.querySelector(".row"); if (r && r.querySelector(".t1").textContent === "Invoice") r.remove(); const due = [...card.querySelectorAll(".row")].find(e => /^Still to get/.test(e.textContent.trim())); if (due && due.querySelector(".t2")) due.querySelector(".t2").remove(); }
      const B = (fn, l, main) => `<button class="${main ? "btn" : "btn2"}" onclick="${fn}">${l}</button>`, paid = B(`rb_paid('${id}')`, `${ICON.check} Got paid`, past), nud = B(`rb_nudge('${id}')`, `${ICON.msg} Nudge`), qi = B(`quickInvoice('${id}')`, sent ? "Resend invoice" : "Quick invoice", !past);
      if (g.status !== "cancelled" && (bal > 0 || !+g.pay && g.status !== "paid")) card.insertAdjacentHTML(card.children.length ? "afterend" : "beforebegin", bal ? `<div class="btns" style="margin-top:12px">${paid}${past || sent ? nud : inv ? qi : ""}</div>${inv ? `<div class="btns" style="margin-top:10px">${B(`payForm('${id}')`, "Part of it")}${past || sent ? qi : nud}</div>` : `<button class="lnk rb-mid" onclick="payForm('${id}')">Only part of it came in</button>`}` : `<div class="btns" style="margin-top:12px">${paid}</div>`);
      if (!card.children.length) card.remove();
      if (rb_simple() && !past && !(g.payments || []).length) rb_cut(f, "Getting paid"); else rb_dotSec(f, "Getting paid", inv ? "invoices,pay" : "pay", "", "Getting paid");
      const ph = rb_sec(f, "Pay"), pc = ph && rb_under(ph)[0];
      if (!rb_on("tips") && !tipsOf(g)) f.querySelectorAll(`button.row[onclick^="tipsForm"]`).forEach(e => e.remove());
      if (!rb_on("splits")) { const b = ph && ph.querySelector("button[onclick^=payoutForm]"); if (b) b.remove(); if (pc) pc.querySelectorAll(":scope>div.row").forEach(e => { if (e.querySelector(".ring")) e.remove(); }); }
      if (ph && !rb_on("splits") && !rb_on("tips") && !payoutTotal(g) && !tipsOf(g)) { pc.remove(); ph.remove(); }
      else rb_dotSec(f, "Pay", "splits,tips", "", "Pay");
      const x = f.querySelector("#g_exp"); if (x) { const c = x.closest(".card"); if (!rb_on("expenses")) c.remove(); else { c.classList.add("rb-side"); c.insertAdjacentHTML("beforeend", rb_dots("expenses", "", "Expenses")); } }
    }
    if (!rb_on("bands")) rb_cut(f, "Who's playing"); else rb_dotSec(f, "Who's playing", "bands", "", "Who's playing");
    if (!rb_on("stats") || !+g.pay) rb_cut(f, "Fun stats"); else rb_dotSec(f, "Fun stats", "stats", "", "Fun stats");
    const b = f.querySelector(".banner"); if (b && g.needsInfo) b.innerHTML = `From your calendar. <button class="back" style="padding:0;display:inline" onclick="batchFill()">Fill in the details ›</button>`;
  });
}
// A gig's row in any list: who you track decides what the second line says.
function rb_gigRow(g, opts = {}) {
  const c = rb_on("clients") && client(g.clientId), v = venueLabel(g), same = c && plain(c.name) === plain(g.title);
  const bits = [g.start && ftime(g.start), rb_on("bands") && band(g.act) ? esc(whoPlayed(g)) : "", opts.history ? "" : c && !same ? cname(c) : v && plain(v) !== plain(g.title) ? esc(v) : ""].filter(Boolean);
  let h = rb_was.gigRow(g, opts).replace(/<div class="t2 ell">[\s\S]*?<\/div>/, `<div class="t2 ell">${bits.join(" · ") || relDays(g.date)}</div>`);
  if (!rb_on("invoices")) h = h.replace(/<span class="gno[^"]*">[^<]*<\/span>\s*/, "");
  if (!+g.pay && !takeHome(g)) h = h.replace(/<span class="pill[^>]*>[^<]*<\/span>/, "");
  return h;
}
