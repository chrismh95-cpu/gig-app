// Your account: sign in, sign out, the sync line. (The sync itself is in src/sync.)
// The sync code lives in src/sync; this is what it calls when it has news for the screens.
syncHooks({ render, afterPush() { if (nav.tab === "settings" && !nav.stack.length && !$("#sheet").innerHTML) render(); }, signedOut() { CALQ = null; },
  conflict: () => ask("Two different copies", "This phone has changes that aren't online yet, and the online copy changed too (another phone?).\nThe one you don't keep is replaced.", { yes: "Keep online copy", no: "Keep this phone's", must: true }) });
function accountSheet(mode) {
  const up = mode === "up";
  openSheet(shead(up ? "Create an account" : "Sign in") + `<p class="hint" style="margin:0 4px">${up ? "Your gigs get saved online as well as on this phone, so a lost phone doesn't lose them. Only you can see them." : "Welcome back."}</p>` +
    field("Email", input("a_email", SYNC.email || "", 'type="email" autocomplete="email" autocapitalize="off"')) +
    field("Password", input("a_pw", "", `type="password" autocomplete="${up ? "new-password" : "current-password"}"${up ? ' placeholder="8 characters or more"' : ""}`)) +
    (up ? field("Invite code (only if you were given one)", input("a_code", "", 'autocapitalize="off"')) : "") +
    `<button class="btn" id="a_go" style="width:100%;margin-top:18px" onclick="accountGo('${mode}')">${up ? "Create account" : "Sign in"}</button>
     <button class="back" style="width:100%;justify-content:center;margin-top:10px" onclick="accountSheet('${up ? "in" : "up"}')">${up ? "Already have an account? Sign in" : "New here? Create an account"}</button>`);
}
async function accountGo(mode) {
  const b = $("#a_go"); b.disabled = true; b.textContent = "One moment…";
  try {
    const r = await api(mode === "up" ? "/api/signup" : "/api/login", { method: "POST", body: { email: val("a_email"), password: $("#a_pw").value, code: val("a_code") } });
    ls(TOKEN_KEY, r.token); SYNC = { email: r.email, version: 0, dirty: false }; syncSave();
    const d = await api("/api/data");
    SYNC.version = d.version;
    // Clients, bands and venues typed into the startup wizard count as something to lose, not just gigs.
    const mine = !D.settings.sample && (D.gigs.length || D.clients.length || D.bands.length || D.venues.length);
    if (d.data && (!mine || await ask("Use your online gigs?", `Your account already has ${d.data.gigs.length} gigs online.\nThe copy you don't keep is replaced.`, { yes: "Use online copy", no: "Keep this phone's", must: true }))) { D = migrate(d.data); store(JSON.stringify(D)); }
    else SYNC.dirty = true;
    const back = !!$("#calstart");   // came from "Bring in your calendar": carry on there
    syncSave(); closeSheet(); render(); push(); loadMe().then(() => { if (back && !$("#sheet").innerHTML) calStart(); }); suSignedIn(); toast(mode === "up" ? "Account created" : "Signed in");
  } catch (e) { b.disabled = false; b.textContent = mode === "up" ? "Create account" : "Sign in"; toast(e.message); }
}
async function signOut() {
  if (SYNC.dirty && !await ask("Sign out anyway?", "Some changes aren't online yet. They stay on this phone.", { yes: "Sign out" })) return;
  try { await api("/api/logout", { method: "POST" }); } catch (e) {}
  signOutLocal(); render(); toast("Signed out. Your data is still on this phone.");
}
async function loadMe() {
  if (!signedIn()) return;
  try { const r = await api("/api/me"), c = await api("/api/calendars"); Object.assign(SYNC, { feed: r.feed, calUrls: c.urls, ai: !!r.ai, aiLeft: r.aiLeft }); syncSave(); if (nav.tab === "settings" && !$("#sheet").innerHTML) render(); } catch (e) {}
}
function syncLine() {
  if (!signedIn()) return "";
  if (SYNC.err && SYNC.dirty) return `<span class="st"><span class="dot d-yellow"></span>Not saved online yet: ${esc(SYNC.err)}. It'll retry.</span>`;
  if (SYNC.dirty) return `<span class="st"><span class="dot d-blue"></span>Saving…</span>`;
  return `<span class="st"><span class="dot d-green"></span>Saved online${SYNC.at ? " · " + new Date(SYNC.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : ""}</span>`;
}
function accountHTML() {
  if (!signedIn()) return `<div class="card pad"><div class="t1">Your data is only on this phone</div><p class="hint" style="margin:4px 0 12px">Make an account to keep an online copy: safe if you lose your phone, and needed for linking your calendar.</p><div class="btns"><button class="btn" onclick="accountSheet('up')">Create account</button><button class="btn2" onclick="accountSheet('in')">Sign in</button></div></div>`;
  return `<div class="card"><div class="row"><div class="grow"><div class="t1">${esc(SYNC.email || "Signed in")}</div><div class="t2">${syncLine()}</div></div><button class="btn2 sm" onclick="signOut()">Sign out</button></div></div>`;
}
addEventListener("online", () => push());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && signedIn()) pull(); });
