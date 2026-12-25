// Your account: sign in, sign out, the sync line. (The sync itself is in src/sync.)
// The sync code lives in src/sync; this is what it calls when it has news for the screens.
syncHooks({ render: () => renderSoon(), afterPush() { if (nav.tab === "settings" && !nav.stack.length && !$("#sheet").innerHTML) render(); }, signedOut() { CALQ = null; },
  conflict: () => ask("Two different copies", "This phone has changes that aren't online yet, and the online copy changed too (another phone?).\nThe one you don't keep is replaced.", { yes: "Keep online copy", no: "Keep this phone's", must: true }) });
function accountSheet(mode) {
  const up = mode === "up";
  openSheet(shead(up ? "Create an account" : "Sign in") + `<p class="hint" style="margin:0 4px">${up ? "Your gigs get saved online as well as on this phone, so a lost phone doesn't lose them. Other people using the app can't see your data. The person who runs it technically can, because they look after the database." : "Welcome back."}</p>` +
    field("Email", input("a_email", SYNC.email || "", 'type="email" autocomplete="email" autocapitalize="off"')) +
    field("Password", input("a_pw", "", `type="password" autocomplete="${up ? "new-password" : "current-password"}"${up ? ' placeholder="8 characters or more"' : ""}`)) +
    (up ? field("Invite code (only if you were given one)", input("a_code", "", 'autocapitalize="off"')) : "") +
    `<button class="btn" id="a_go" style="width:100%;margin-top:18px" onclick="accountGo('${mode}')">${up ? "Create account" : "Sign in"}</button>
     <button class="back" style="width:100%;justify-content:center;margin-top:10px" onclick="accountSheet('${up ? "in" : "up"}')">${up ? "Already have an account? Sign in" : "New here? Create an account"}</button>` +
    (up ? "" : `<button class="back" style="width:100%;justify-content:center" onclick="resetSheet()">Forgot your password?</button>`));
}
const pwBox = (id, label, isNew) => field(label, input(id, "", `type="password" autocomplete="${isNew ? "new-password" : "current-password"}"${isNew ? ' placeholder="8 characters or more"' : ""}`));
// Runs one of the forms below: the button waits, a problem is shown and nothing you typed is lost.
async function acctDo(fn) { const b = $("#ac_go"), t = b.textContent; b.disabled = true; b.textContent = "One moment…"; try { await fn(); } catch (e) { toast(e.message); } finally { if (b.isConnected) { b.disabled = false; b.textContent = t; } } }
const raw = id => $("#" + id).value;
// No email service, so a forgotten password goes through the person who runs the app: they hand you a code that works once.
function resetSheet() {
  const email = has("a_email") ? val("a_email") : SYNC.email || "";
  openSheet(shead("Forgot your password") + `<p class="hint" style="margin:0 4px">Ask the person who gave you this app for a reset code. It works once, for an hour.</p>` +
    field("Email", input("a_email", email, 'type="email" autocomplete="email" autocapitalize="off"')) + field("Reset code", input("a_code", "", 'autocapitalize="characters" autocorrect="off" autocomplete="one-time-code" placeholder="XXXXX-XXXXX"')) + pwBox("a_pw", "New password", 1) +
    `<button class="btn" id="a_go" style="width:100%;margin-top:18px" onclick="accountGo('reset')">Save and sign in</button><button class="back" style="width:100%;justify-content:center;margin-top:10px" onclick="accountSheet('in')">Back to sign in</button>`);
}
function passwordSheet() {
  pushSheet(shead("Change password") + pwBox("ac_cur", "Current password") + pwBox("ac_new", "New password", 1) + `<p class="hint" style="margin:10px 4px 0">Any other phone or computer gets signed out. This one stays signed in.</p><button class="btn sbtn" data-nokeep id="ac_go" onclick="passwordGo()">Change password</button>`);
}
const passwordGo = () => acctDo(async () => {
  if (raw("ac_new").length < 8) return toast("Use at least 8 characters for the new password");
  await api("/api/password", { method: "POST", body: { current: raw("ac_cur"), password: raw("ac_new") } }); closeSheet(); toast("Password changed");
});
async function signOutAll() {
  if (!await ask("Sign out everywhere?", `Every phone and computer signed in to this account, this one too.${SYNC.dirty ? "\nSome changes aren't online yet. They stay on this phone." : ""}`, { yes: "Sign out everywhere" })) return;
  try { await api("/api/logout-all", { method: "POST" }); } catch (e) { return toast(e.message); }
  signOutLocal(); render(); toast("Signed out everywhere. Your data is still on this phone.");
}
function deleteSheet() {
  pushSheet(shead("Delete my account") + `<p class="hint" style="margin:0 4px;color:var(--ink)">This deletes your account and the online copy of your gigs, clients and everything else, and unlinks your calendar. It can't be undone.</p><p class="hint" style="margin:8px 4px 0">What's on this phone stays until you decide, in the next step.</p>` + pwBox("ac_cur", "Your password") + `<button class="btn red sbtn" data-nokeep id="ac_go" onclick="deleteGo()">Delete my account</button>`);
}
const deleteGo = () => acctDo(async () => {
  if (!raw("ac_cur")) return toast("Type your password first");
  if (!await ask("Delete your account for good?", `${SYNC.email}\nThe online copy is removed right away, and you can't undo it. The hosting company's automatic backups can hold it for up to 30 more days.`, { yes: "Delete it", danger: true })) return;
  await api("/api/account/delete", { method: "POST", body: { current: raw("ac_cur") } });
  signOutLocal(); closeSheet(); render();
  const keep = await ask("Your account is deleted", "Keep the copy on this phone, or erase that too?", { yes: "Keep it on this phone", no: "Erase it", must: true });
  if (keep || !await ask("Erase this phone's copy?", "Your gigs, clients and everything else in the app. There's no online copy any more.", { yes: "Erase it all", no: "Keep it", danger: true, must: true })) return toast("Account deleted. Your data is still on this phone.");
  wipePhone(false); toast("Account deleted, and this phone's copy erased");
});
// Only for the account that runs the app (the server decides who that is).
function codeSheet() {
  pushSheet(shead("Reset code for a friend") + `<p class="hint" style="margin:0 4px">Only when you're sure it's really them asking: a call, or in person. Whoever has the code can get into that account.</p>` + field("Their email", input("ac_email", "", 'type="email" autocomplete="off" autocapitalize="off"')) + pwBox("ac_cur", "Your own password") + `<div id="ac_out" role="status"></div><button class="btn sbtn" data-nokeep id="ac_go" onclick="codeGo()">Make a code</button>`);
}
const codeGo = () => acctDo(async () => {
  const r = await api("/api/reset-code", { method: "POST", body: { email: val("ac_email"), current: raw("ac_cur") } });
  $("#ac_out").innerHTML = `<div class="card pad cans"><b class="num" style="font-size:28px">${esc(r.code)}</b><p>For ${esc(r.email)}. Works once, for ${+r.minutes} minutes.</p></div><p class="hint" style="margin:8px 4px 0">They tap Sign in, then “Forgot your password?”, and type this in with a new password.</p>`;
});
async function accountGo(mode) {
  const b = $("#a_go"); b.disabled = true; b.textContent = "One moment…";
  try {
    const r = await api({ up: "/api/signup", reset: "/api/reset" }[mode] || "/api/login", { method: "POST", body: { email: val("a_email"), password: $("#a_pw").value, code: val("a_code") } });
    // The made-up gigs never go into an account: only what you added yourself does. (An older sample can't tell the two apart, so you're asked.)
    const real = leaveSample(D), old = !real, EMPTY = ["Start your account empty?", "This phone has the made-up gigs on it, and maybe some of your own.", { yes: "Start empty", no: "Keep everything", must: true }];
    if (real) { if (real !== D) { D = real; store(JSON.stringify(D)); } }
    else if (mode === "up") { if (await ask(...EMPTY)) D = blank(); D.settings.sample = false; store(JSON.stringify(D)); }
    ls(TOKEN_KEY, r.token); SYNC = { email: r.email, version: 0, dirty: false }; syncSave();
    const d = await api("/api/data");
    SYNC.version = d.version;
    // Clients, bands and venues typed into the startup wizard count as something to lose, not just gigs.
    const mine = (D.gigs.length || D.clients.length || D.bands.length || D.venues.length);
    if (d.data && (!mine || await ask("Use your online gigs?", `Your account already has ${d.data.gigs.length} gigs online.\nThe copy you don't keep is replaced.`, { yes: "Use online copy", no: "Keep this phone's", must: true }))) { if (mine) keepBefore(D, "online"); D = migrate(d.data); store(JSON.stringify(D)); }
    else { if (old && !d.data && mode !== "up" && await ask(...EMPTY)) D = blank(); D.settings.sample = false; store(JSON.stringify(D)); SYNC.dirty = true; }
    const back = !!$("#calstart");   // came from "Bring in your calendar": carry on there
    syncSave(); closeSheet(); render(); push(); loadMe().then(() => { if (back && !$("#sheet").innerHTML) calStart(); qbSigned(); }); suSignedIn(); toast({ up: "Account created", reset: "New password saved. You're signed in" }[mode] || "Signed in");
  } catch (e) { b.disabled = false; b.textContent = { up: "Create account", reset: "Save and sign in" }[mode] || "Sign in"; toast(e.message); }
}
async function signOut() {
  if (SYNC.dirty && !await ask("Sign out anyway?", "Some changes aren't online yet. They stay on this phone.", { yes: "Sign out" })) return;
  try { await api("/api/logout", { method: "POST" }); } catch (e) {}
  signOutLocal(); render(); toast("Signed out. Your data is still on this phone.");
}
async function loadMe() {
  if (!signedIn()) return;
  try { const r = await api("/api/me"), c = await api("/api/calendars"); Object.assign(SYNC, { feed: r.feed, calUrls: c.urls, owner: !!r.owner, ai: !!r.ai, reads: r.reads || {}, aiLeft: r.aiLeft }); syncSave(); if (nav.tab === "settings" && !$("#sheet").innerHTML) renderSoon(); } catch (e) {}
}
function syncLine() {
  if (!signedIn()) return "";
  if (SYNC.err && SYNC.dirty) return `<span class="st"><span class="dot d-yellow"></span>Not saved online yet: ${esc(SYNC.err)}. It'll retry.</span>`;
  if (SYNC.dirty) return `<span class="st"><span class="dot d-blue"></span>Saving…</span>`;
  return `<span class="st"><span class="dot d-green"></span>Saved online${SYNC.at ? " · " + new Date(SYNC.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : ""}</span>`;
}
function accountHTML() {
  if (PREVIEW) return `<div class="card pad"><div class="t1">This is a preview (${PREVIEW})</div><p class="hint" style="margin:4px 0 0">It stays on this version, and everything you add stays on this phone. It's for trying things out: don't restore a backup from this preview into the real app.</p></div>`;
  if (!signedIn()) return `<div class="card pad"><div class="t1">Your data is only on this phone</div><p class="hint" style="margin:4px 0 12px">Make an account to keep an online copy: safe if you lose your phone, and needed for linking your calendar.</p><div class="btns"><button class="btn" onclick="accountSheet('up')">Create account</button><button class="btn2" onclick="accountSheet('in')">Sign in</button></div></div>`;
  return `<div class="card"><div class="row"><div class="grow"><div class="t1">${esc(SYNC.email || "Signed in")}</div><div class="t2">${syncLine()}</div></div><button class="btn2 sm" onclick="signOut()">Sign out</button></div>${[["passwordSheet()", "Change password"], ["signOutAll()", "Sign out everywhere"], ...(SYNC.owner ? [["codeSheet()", "Reset code for a friend"]] : []), ["deleteSheet()", "Delete my account", 1]].map(([f, l, red]) => `<button class="row" onclick="${f}"><div class="grow t1${red ? " danger" : ""}">${l}</div>${ICON.chev}</button>`).join("")}</div>`;
}
addEventListener("online", () => push());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && signedIn()) pull(); });
