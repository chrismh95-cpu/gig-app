// Money › Expenses: what gigging costs you. The rules (gas, miles, what counts when) are in logic/expenses.ts.
// Most of it fills itself in: say how you get to gigs (More › Profile) and what you drive (Vehicle), and every gig with an
// address gets its miles and gas. Pages: a gig's expenses (gigexp), a kind of expense (expcat), gear, car.
const catName = k => (ECATS.find(x => x[0] === k) || ["", "Expense"])[1];
const costSub = x => (x.cat === "gear" ? GEAR : MKT).find(s => s[0] === x.sub);
function costRow(x) {
  const g = x.gigId && gig(x.gigId), go = x.kind === "gear" ? `gearForm('${x.id}')` : x.kind === "trip" ? `openMoney('gigexp','${x.gigId}')` : `expForm('${x.id}')`, s = costSub(x);
  return `<button class="row" onclick="${go}"><div class="grow"><div class="t1 ell">${esc(x.name)}</div><div class="t2 ell">${esc([fshort(x.date), g ? g.title : s ? s[1] : catName(x.cat)].filter(Boolean).join(" · "))}</div></div><b class="num">${money(x.amount)}${x.est ? ` <span class="t2">est.</span>` : ""}</b></button>`;
}
const kindRow = (t, sub, n, fn, id = "") => `<button class="row"${id ? ` id="${id}"` : ""} onclick="${fn}"><div class="grow"><div class="t1">${t}</div>${sub ? `<div class="t2">${sub}</div>` : ""}</div>${n ? `<b class="num">${n}</b>` : ""}${ICON.chev}</button>`;

function expensesView() {
  const y = today().slice(0, 4), t = today(), rows = costRows(y + "-01-01", y + "-12-31"), spent = costSum(rows), by = k => costSum(rows.filter(x => x.cat === k)), ml = mileage(y);
  const kept = VG().filter(g => counts(g) && g.date <= t && g.date.slice(0, 4) === y).reduce((a, g) => a + takeHome(g), 0) - spent;
  let h = night(`<div class="top">${topTitle("Money")}</div>`) + moneySide();
  h += `<div class="tiles" style="margin-top:16px"><div class="tile gl-gray"><div class="k">Spent in ${y}</div><div class="v num">${money(Math.round(spent))}</div><div class="s">${rows.length} expense${rows.length === 1 ? "" : "s"}</div></div><div class="tile ${kept >= 0 ? "gl-green" : "gl-red"}"><div class="k">Left over</div><div class="v num">${kept < 0 ? "−" : ""}${money(Math.abs(Math.round(kept)))}</div><div class="s">your take-home, minus this</div></div></div>`;
  h += `<button class="btn" id="x_add" style="width:100%;margin-top:14px" onclick="expForm()">+ Add an expense</button>`;
  h += `<div id="x_where">${sec("Where it goes", y)}</div><div class="card">` +
    kindRow("Gear", "Instruments, sound equipment, the rest", money(by("gear")), "go('gear')") +
    kindRow("Vehicle and travel", ml.miles ? `${ml.miles.toLocaleString("en-US")} miles this year` : "Gas, miles, parking, rides", money(by("travel")), "go('car')", "x_car") +
    kindRow("Marketing", "Ads, website, cards and banners", money(by("mkt")), "go('expcat','mkt')") +
    kindRow("Everything else", "Food, hotels, strings, fees", money(by("other")), "go('expcat','other')") + `</div>`;
  const done = VG().filter(g => counts(g) && g.date <= t).sort((a, b) => b.date.localeCompare(a.date));
  h += sec("By gig", "", "gigs", "x_gigs") + `<div class="card">${capList("xg", done.slice(0, 60).map(g => { const c = gigCost(g); return `<button class="row" onclick="go('gigexp','${g.id}')">${cal(g.date)}<div class="grow"><div class="t1 ell">${esc(g.title)}</div><div class="t2">${money(takeHome(g))} take-home</div></div><span class="num" style="font-weight:600;color:var(--mute)">${c ? "−" + money(c) : "+ Add"}</span>${ICON.chev}</button>`; }), empty("Gigs show up here once you've played them."))}</div>`;
  h += sec("Latest") + `<div class="card">${capList("xl", rows.slice(0, 60).map(costRow), empty("Nothing yet this year."))}</div>`;
  return h + `<div class="btns" style="margin-top:16px"><button class="btn2" id="x_tax" onclick="expCSV()">${ICON.doc} Expenses for taxes (CSV)</button></div><p class="hint" style="margin:8px 6px">Everything you spent in a year, this one or last, plus your miles, for whoever does your taxes. Records, not tax advice.</p>`;
}

// ---- One gig ----
const QUICK = [["Parking", "travel"], ["Food", "other"], ["Hotel", "other"], ["Tolls", "travel"], ["Something else", "other"]];
VIEWS.gigexp = id => {
  const g = gig(id); if (!g) return backBtn("Money") + empty("This gig was deleted.");
  const s = D.settings, t = tripOf(g), car = s.car || {}, ex = gigExpenses(g), cost = gigCost(g), to = addressOf(g), th = takeHome(g);
  if (t.drove && t.miles == null && to && s.home) driveFor(to);   // looked up now; the page fills in when it's back
  let h = backBtn("Money") + `<div class="chead"><h1>Expenses</h1><p class="t2" style="font-size:15px">${gno(g)}${esc(g.title)}, ${fdate(g.date)}</p></div>`;
  h += sec("Getting there", "", "", "ge_go") + `<div class="card pad">`;
  // Never told us how you usually travel: ask here, once.
  if (!s.travel) h += `${pickySays("Tell me once and I'll fill this in on every gig.", "wink")}${field("How do you normally get to gigs?", select("x_travel", [["", "Pick one"], ...TRAVEL], "", `onchange="if(this.value){D.settings.travel=this.value;save()}"`))}<div style="height:12px"></div>`;
  h += `<label class="check" style="padding:0;min-height:44px;cursor:pointer"><span class="switch"><input type="checkbox" role="switch" id="x_drove" ${t.drove ? "checked" : ""} onchange="tripSet('${id}',{drove:this.checked})"><i></i></span><div class="grow"><div class="t1">I drove to this gig</div><div class="t2">${(g.trip || {}).drove != null || !s.travel || s.travel === "mix" ? "Just for this gig" : "From your profile"}</div></div></label>`;
  if (t.drove) {
    h += field("Miles, there and back", input("x_miles", t.miles ?? "", `type="number" inputmode="numeric" min="0" placeholder="0" onchange="tripSet('${id}',{miles:this.value})"`));
    h += `<p class="hint" style="margin:6px 4px 0">${t.own ? `Your number.${mapMiles(g) != null ? ` <button class="lnk" style="padding:0" onclick="tripSet('${id}',{miles:''})">Use the map's ${mapMiles(g)}</button>` : ""}` : t.miles != null ? "From the map: your address to the venue, and home again." : !s.home ? `Add your home address and this fills itself in. <button class="lnk" style="padding:0" onclick="goSpot('profile','#s_home')">Add it ›</button>` : !to ? `The venue has no address yet.${g.venueId ? ` <button class="lnk" style="padding:0" onclick="venueEdit('${g.venueId}','address')">Add it ›</button>` : ""}` : (driveFor(to) || {}).err ? "The map couldn't find that address. Type the miles in." : "Looking it up…"}</p>`;
    h += `<div class="ng-s" style="margin:14px 0 0"><div class="stat"><div class="k">Gas</div><div class="v num">${t.gas ? money(t.gas) : "–"}</div></div><div class="stat"><div class="k">Worth at tax time</div><div class="v num">${t.tax ? money(t.tax) : "–"}</div></div></div>`;
    if (!+car.mpg) h += `<button class="lnk" onclick="go('car')">Add your car's mileage to work out the gas ›</button>`;
  } else if (t.drove === false) h += field("What the ride cost", moneyIn("x_fare", (g.trip || {}).fare || "", `placeholder="0" onchange="tripSet('${id}',{fare:num(this.value)||0})"`));
  h += `</div>`;
  h += sec("Also spent", "", "", "ge_also") + `<div class="card">${ex.map(x => costRow({ ...x, kind: "item", amount: +x.amount || 0, gigId: "" })).join("") || empty("Nothing else on this gig.")}</div><div class="ichips" style="margin-top:10px">${QUICK.map(([n, c], i) => `<button class="chip" onclick="expForm(null,{gigId:'${id}',quick:${i}})">+ ${n}</button>`).join("")}</div>`;
  h += sec("What you're left with", "", "", "ge_left") + `<div class="card"><div class="row"><div class="grow t1">Your take-home</div><b class="num">${money(th)}</b></div><div class="row"><div class="grow t1">Expenses</div><b class="num">−${money(cost)}</b></div><div class="row"><div class="grow t1" style="font-weight:800">Left over</div><b class="num" style="font-size:18px">${th - cost < 0 ? "−" : ""}${money(Math.abs(Math.round((th - cost) * 100) / 100))}</b></div></div>`;
  return h + `<button class="btn2 gomore" onclick="openGig('${id}')">Go to the gig ›</button>`;
};
// What's different on one gig. Going back to what your profile says isn't an exception any more.
function tripSet(id, x) {
  const g = gig(id), usual = { drive: true, carpool: false, ride: false }[D.settings.travel]; g.trip = { ...(g.trip || {}), ...x };
  if (g.trip.drove === usual) delete g.trip.drove; if (g.trip.miles === "") delete g.trip.miles; else if (g.trip.miles != null) g.trip.miles = Math.max(0, +g.trip.miles || 0);
  if (!g.trip.fare) delete g.trip.fare; if (!Object.keys(g.trip).length) delete g.trip; save();
}

// ---- Add or change an expense ----
let XF = null;   // { id, gigId }
function expForm(id, o = {}) {
  const x = id ? D.expenses.find(e => e.id === id) : null, q = o.quick != null ? QUICK[o.quick] : null, g = gig(x ? x.gigId : o.gigId);
  const cat = x ? x.cat : q ? q[1] : o.cat || "other"; XF = { id, gigId: g ? g.id : "" };
  pushSheet(shead(id ? "Expense" : "Add an expense") + reqNote() + (g ? `<p class="hint" style="margin:6px 4px 0">For ${gno(g)}${esc(g.title)}, ${fdate(g.date)}</p>` : "") +
    rfield("What", input("x_name", x ? x.name : q && q[0] !== "Something else" ? q[0] : "", 'placeholder="Banner, parking, strings"'), "Say what it was, so you know at tax time") +
    `<div class="f2">${rfield("Cost", moneyIn("x_amt", x ? x.amount : "", 'placeholder="0"'), "How much was it?")}${rfield("Date", input("x_date", x ? x.date : g && g.date <= today() ? g.date : today(), 'type="date"'), "When was it?")}</div>` +
    field("Kind", select("x_cat", [...ECATS.filter(c => c[0] !== "gear"), ...(id || g ? [] : [["gear", "Gear (goes on your gear list)"]])], cat, 'onchange="expCat()"')) +
    `<div id="x_sub">${field("What sort of marketing", select("x_mkt", MKT, x && x.sub || o.sub || "ads"))}</div>` +
    field("Note", input("x_note", x ? x.note : "", 'placeholder="Optional"')) +
    `<button class="btn sbtn" onclick="expSave()">${id ? "Save" : "Add it"}</button>` + (id ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="expDel('${id}')">Delete</button>` : ""));
  expCat();
}
function expCat() {
  if (val("x_cat") === "gear") { const o = { name: val("x_name"), price: num(val("x_amt")), date: val("x_date") }; closeTop(); return gearForm(null, o); }
  $("#x_sub").style.display = val("x_cat") === "mkt" ? "" : "none";
}
function expSave() {
  if (!checkReq()) return; const amount = num(val("x_amt")), cat = val("x_cat"); if (!(amount > 0)) return reqSay("x_amt", "That needs to be a number, like 12.50");
  const x = XF.id ? D.expenses.find(e => e.id === XF.id) : { id: "x_" + uid(), gigId: XF.gigId };
  Object.assign(x, { name: val("x_name"), amount, date: val("x_date"), cat, sub: cat === "mkt" ? val("x_mkt") : "", note: val("x_note") }); if (!XF.id) D.expenses.push(x);
  closeSheet(); save(); toast(XF.id ? "Saved" : "Added");
}
async function expDel(id) { if (!await ask("Delete this expense?", "", { yes: "Delete", danger: true })) return; D.expenses = D.expenses.filter(x => x.id !== id); closeSheet(); save(); }

// ---- Marketing, everything else ----
VIEWS.expcat = k => {
  const y = today().slice(0, 4), rows = costRows(y + "-01-01", y + "-12-31").filter(x => x.cat === k), old = costRows("0000", y).filter(x => x.cat === k && x.date < y);
  let h = backBtn("Money") + `<div class="chead"><h1>${catName(k)}</h1><p class="t2" style="font-size:15px">${money(costSum(rows))} in ${y}</p></div><button class="btn" id="x_cadd" style="width:100%" onclick="expForm(null,{cat:'${k}'})">+ Add an expense</button>`;
  if (k === "mkt") MKT.forEach(([s, l]) => { const r = rows.filter(x => (x.sub || "mkt") === s); h += sec(l, r.length ? money(costSum(r)) : "") + `<div class="card">${capList("xm" + s, r.map(costRow), `<button class="row" onclick="expForm(null,{cat:'mkt',sub:'${s}'})"><span class="grow t2">${{ ads: "Paid posts, listings, radio", web: "Website, domain, SEO, email list", print: "Anything you hand out or hang up", mkt: "Merch, photos, a video shoot" }[s]}</span><span class="lnk" style="padding:0">+ Add</span></button>`)}</div>`; });
  else h += sec("This year") + `<div class="card">${capList("xo", rows.map(costRow), empty("Nothing yet this year."))}</div>`;
  if (old.length) h += sec("Before " + y) + `<div class="card">${capList("xold", old.map(costRow))}</div>`;
  return h;
};

// ---- Gear: a list, by kind or by bag ----
VIEWS.gear = () => {
  const l = D.gear.slice().sort((a, b) => a.name.localeCompare(b.name)), byBag = ui.gearBy === "bag", worth = l.reduce((a, x) => a + (+x.price || 0), 0);
  const row = x => `<button class="row" onclick="gearForm('${x.id}')"><div class="grow"><div class="t1 ell">${esc(x.name)}</div><div class="t2 ell">${esc([byBag ? (GEAR.find(k => k[0] === x.kind) || [])[1] : x.bag, x.date ? fshort(x.date) + ", " + x.date.slice(0, 4) : ""].filter(Boolean).join(" · ") || "No bag")}</div></div>${+x.price ? `<b class="num">${money(x.price)}</b>` : ""}${ICON.chev}</button>`;
  let h = backBtn("Money") + `<div class="chead"><h1>Gear</h1><p class="t2" style="font-size:15px">${l.length ? `${l.length} thing${l.length === 1 ? "" : "s"}, ${money(worth)} new` : "What you own, what it cost, and which bag it's in"}</p></div>`;
  h += `<button class="btn" id="gr_add" style="width:100%" onclick="gearForm()">+ Add gear</button>`;
  if (!l.length) return h + `<div style="margin-top:16px">${pickySays("Start with what you'd cry about losing. Handy for taxes, handier for insurance.", "think")}</div>`;
  h += `<div style="margin-top:12px">${segBar("w-gear", [["kind", "By type"], ["bag", "By bag"]], ui.gearBy, k => `ui.gearBy='${k}';render()`)}</div>`;
  const groups = byBag ? [...bagsOf().map(b => [b, l.filter(x => x.bag === b)]), ["Not in a bag", l.filter(x => !x.bag)]] : GEAR.map(([k, n]) => [n, l.filter(x => x.kind === k)]);
  groups.forEach(([n, r], i) => { if (r.length) h += sec(esc(n), byBag ? r.length : money(r.reduce((a, x) => a + (+x.price || 0), 0))) + `<div class="card">${capList("gr" + ui.gearBy + i, r.map(row), "", { n: 8 })}</div>`; });
  return h + `<p class="hint" style="margin:10px 6px 0">Gear counts as an expense in the year you bought it. No date means you've had it a while, so it isn't counted.</p>`;
};
function gearForm(id, o = {}) {
  const x = id ? D.gear.find(e => e.id === id) : { name: o.name || "", price: o.price || "", date: o.date ?? today(), kind: "inst", bag: "", note: "" };
  pushSheet(shead(id ? "Gear" : "Add gear") + reqNote() + rfield("What", input("gr_name", x.name, 'placeholder="Vocal mic"'), "What is it?") +
    field("Type", select("gr_kind", GEAR, x.kind)) + `<div class="f2">${field("Paid", moneyIn("gr_price", x.price, 'placeholder="0"'))}${field("Bought", input("gr_date", x.date || "", 'type="date"'))}</div><p class="hint" style="margin:6px 4px 0">Had it for years? Clear the date and it won't count as something you bought this year.</p>` +
    field("Bag", select("gr_bag", [["", "Not in a bag"], ["__new", "+ New bag…"], ...bagsOf().map(b => [b, b])], x.bag || "", `onchange="showNew('gr_nb',this.value==='__new','gr_bagname')"`)) + `<div id="gr_nb" style="display:none">${field("Name the bag", input("gr_bagname", "", 'placeholder="Cable bucket"'))}</div>` +
    field("Note", input("gr_note", x.note || "", 'placeholder="Serial number, who borrowed it"')) +
    `<button class="btn sbtn" onclick="gearSave(${id ? `'${id}'` : "null"})">${id ? "Save" : "Add it"}</button>` + (id ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="gearDel('${id}')">Delete</button>` : ""));
}
function gearSave(id) {
  if (!checkReq()) return; let bag = val("gr_bag"); if (bag === "__new") bag = val("gr_bagname");
  const x = id ? D.gear.find(e => e.id === id) : { id: "k_" + uid() };
  Object.assign(x, { name: val("gr_name"), kind: val("gr_kind"), price: num(val("gr_price")) || 0, date: val("gr_date"), bag, note: val("gr_note") }); if (!id) D.gear.push(x);
  closeSheet(); save(); toast(id ? "Saved" : "Added to your gear");
}
async function gearDel(id) { if (!await ask("Delete this gear?", "Its cost goes from your expenses too.", { yes: "Delete", danger: true })) return; D.gear = D.gear.filter(x => x.id !== id); closeSheet(); save(); }

// ---- Vehicle and travel ----
VIEWS.car = () => {
  const s = D.settings, c = s.car || {}, y = today().slice(0, 4), ml = mileage(y), rows = costRows(y + "-01-01", y + "-12-31").filter(x => x.cat === "travel" && !x.est), gas = costSum(costRows(y + "-01-01", y + "-12-31").filter(x => x.est));
  if (ml.waiting.length && s.home) milesFill(ml.waiting);
  let h = backBtn("Money") + `<div class="chead"><h1>Vehicle and travel</h1></div>${pickySays("Miles per gallon is how far you go on one gallon. I use it to work out the gas for each gig. The miles are what count at tax time.", "hi")}`;
  h += sec("What you drive", savedMark("car")) + `<div class="card pad"><div class="f2"><div style="flex:0 0 30%">${field("Year", input("v_year", c.year || "", 'type="number" inputmode="numeric" placeholder="2016"'))}</div>${field("Make", input("v_make", c.make || "", 'placeholder="Toyota"'))}</div>${field("Model", input("v_model", c.model || "", 'placeholder="Sienna"'))}
    <button class="btn2" id="v_find" style="width:100%;margin-top:12px" onclick="mpgFind()">Look up the miles per gallon</button><div id="v_hits"></div>
    <div class="f2">${field("Miles per gallon", input("v_mpg", c.mpg || "", 'type="number" inputmode="decimal" placeholder="24"'))}${field("Gas, a gallon", moneyIn("v_gas", c.gas || USUAL_GAS))}</div>${signedIn() && !PREVIEW ? `<button class="lnk" id="v_gasnow" onclick="gasNow(this)">Fill in today's US average</button>` : ""}<p class="hint" id="v_gasnote" role="status" style="margin:4px 4px 0">Close is good enough. Gas only guesses what each trip cost.</p>
    <button class="btn" style="width:100%;margin-top:14px" data-save="car" data-scope="v_" onclick="carSave()">Save</button></div>`;
  h += sec("Your miles", y, "", "v_miles") + `<div class="tiles"><div class="tile gl-gray"><div class="k">Driven to gigs</div><div class="v num">${ml.miles.toLocaleString("en-US")}</div><div class="s">${ml.rows.length} gig${ml.rows.length === 1 ? "" : "s"}${gas ? ", " + money(Math.round(gas)) + " in gas" : ""}</div></div><div class="tile gl-green"><div class="k">Worth at tax time</div><div class="v num">${money(Math.round(ml.tax))}</div><div class="s">at the IRS mileage rate</div></div></div>`;
  const no = [];
  if (!s.travel) no.push(`<button class="row" onclick="goSpot('profile','#s_travel')"><div class="grow"><div class="t1">How do you normally get to gigs?</div><div class="t2">Say “I drive” and your gigs count on their own</div></div>${ICON.chev}</button>`);
  if (!s.home) no.push(`<button class="row" onclick="goSpot('profile','#s_home')"><div class="grow"><div class="t1">Add your home address</div><div class="t2">That's where the miles start</div></div>${ICON.chev}</button>`);
  if (ml.waiting.length && s.home) no.push(`<div class="row"><div class="grow"><div class="t1">Looking up ${ml.waiting.length} gig${ml.waiting.length === 1 ? "" : "s"}</div><div class="t2">Give it a minute. Any the map can't find, you can type in</div></div></div>`);
  const vs = [...new Set(ml.noAddress.map(g => g.venueId).filter(Boolean))]; vs.forEach(v => no.push(`<button class="row" onclick="venueEdit('${v}','address')"><div class="grow"><div class="t1">${esc((venue(v) || {}).name || "")} needs an address</div><div class="t2">${plural(ml.noAddress.filter(g => g.venueId === v).length, "gig")} with no miles</div></div>${ICON.chev}</button>`));
  if (no.length) h += sec("To count them all") + `<div class="card">${capList("vno", no)}</div>`;
  if (ml.rows.length) h += sec("Trips", "", "gigs") + `<div class="card">${capList("vtr", ml.rows.map(({ g, t }) => `<button class="row" onclick="go('gigexp','${g.id}')"><div class="grow"><div class="t1 ell">${esc(g.title)}</div><div class="t2">${fshort(g.date)}${t.gas ? ", " + money(t.gas) + " in gas" : ""}</div></div><b class="num">${t.miles} mi</b>${ICON.chev}</button>`))}</div>`;
  h += sec("Parking, rides, repairs", rows.length ? money(costSum(rows)) : "") + `<div class="card">${capList("vtx", rows.map(costRow), empty("Nothing yet this year."))}</div><button class="btn2 gomore" onclick="expForm(null,{cat:'travel'})">+ Add a travel expense</button>`;
  return h + `<p class="hint" style="margin:12px 6px 0">At tax time you count either the miles or the real cost of the car (gas, repairs), not both. Parking and tolls count either way. Your tax person picks; you'll have both.</p>`;
};
function carRead() { return { year: val("v_year"), make: val("v_make"), model: val("v_model"), mpg: num(val("v_mpg")) || "", gas: num(val("v_gas")) || USUAL_GAS }; }
function carSave(quiet) { D.settings.car = carRead(); kept("car", quiet); }
// Looks up year, make and model in the government's fuel economy list, through our server. You can always type the number instead.
let MPGH = [];
async function mpgFind() {
  const c = carRead(), b = $("#v_find"), out = $("#v_hits"), say = t => out.innerHTML = `<p class="hint" role="status" style="margin:8px 4px 0">${t}</p>`;
  if (!c.year || !c.make || !c.model) return say("Fill in the year, make and model first.");
  if (PREVIEW) return say("The preview can't look cars up. Type the number below; fueleconomy.gov has it.");
  if (!signedIn()) return say(`Looking it up needs an account. <button class="lnk" style="padding:0" onclick="goSpot('settings','#s_online')">Sign in ›</button> Or find it at fueleconomy.gov and type it below.`);
  b.disabled = true; b.textContent = "Looking…";
  try { const r = await api(`/api/mpg?year=${encodeURIComponent(c.year)}&make=${encodeURIComponent(c.make)}&model=${encodeURIComponent(c.model)}`); MPGH = r.cars || [];
    if (!out.isConnected) return; if (!MPGH.length) say("No match. Check the spelling, or type the number below.");
    else out.innerHTML = `<p class="hint" style="margin:10px 4px 6px">Which one is yours?</p><div class="card" style="box-shadow:inset 0 0 0 1px var(--line)">${MPGH.map((x, i) => `<button class="row" onclick="mpgPick(${i})"><div class="grow"><div class="t1">${esc(x.name)}</div></div><b class="num">${+x.mpg} mpg</b></button>`).join("")}</div>`;
  } catch (e) { if (out.isConnected) say(esc(e.message) + ". You can type the number below."); }
  finally { if (b.isConnected) { b.disabled = false; b.textContent = "Look up the miles per gallon"; } }
}
// One tap, one number: the whole country's average for regular. Nobody gives prices by ZIP code away for free.
async function gasNow(b) {
  b.disabled = true; const say = t => { const e = $("#v_gasnote"); if (e) e.textContent = t; };
  try { const r = await api("/api/gas"), e = $("#v_gas"); if (!e) return; e.value = (+r.regular).toFixed(2); carSave(true); say("That's the whole country, regular. Yours may run higher, so change it if it looks off."); }
  catch (e) { say(e.message + ". Type what you paid last."); } finally { b.disabled = false; }
}
function mpgPick(i) { $("#v_mpg").value = MPGH[i].mpg; $("#v_hits").innerHTML = ""; carSave(); }

// The year's expenses as a spreadsheet, with the miles in their own columns.
// Asks which year first when last year has anything in it (taxes get done in the new year); otherwise it's this year's.
function expCSV(y) {
  const [now, last] = taxYears(), any = z => costRows(z + "-01-01", z + "-12-31").length || mileage(z).rows.length;
  if (!y && any(last)) return openSheet(shead("Expenses for taxes") + `<p class="hint" style="margin:0 4px 12px">Everything you spent in a year, plus your miles, as a spreadsheet. Which year?</p>` + [last, now].map(z => `<button class="${z === taxYear() ? "btn" : "btn2"}" style="width:100%;margin-top:10px" onclick="closeSheet();expCSV('${z}')">${z}</button>`).join(""));
  y = y || now; const rows = [["Date", "Type", "What", "Amount", "Gig", "Miles", "Miles at the IRS rate", "Note"]];
  costRows(y + "-01-01", y + "-12-31").forEach(x => { const g = x.gigId && gig(x.gigId), s = costSub(x); rows.push([x.date, catName(x.cat) + (s ? ": " + s[1] : ""), x.name + (x.est ? " (estimate)" : ""), x.amount, g ? g.title : "", "", "", x.note || ""]); });
  mileage(y).rows.forEach(({ g, t }) => rows.push([g.date, "Miles", "Drove to the gig and back", "", g.title, t.miles, t.tax, ""]));
  const file = new File([csvText(rows)], `gig-app-expenses-${y}.csv`, { type: "text/csv" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {}); else download(file);
}
