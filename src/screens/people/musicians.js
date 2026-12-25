// A musician's page and its editors.
VIEWS.musician = id => {
  const m = mus(id); if (!m) return backBtn("Back") + empty("Deleted.");
  const bs = D.bands.filter(b => b.lineups.some(l => l.members.includes(id)) || b.backups.some(x => x.ids.includes(id)));
  let h = backBtn("Back");
  const RN = { solo: "Solo", player: "Player", sound: "Sound", other: "Other" };
  h += `<div class="card pad" style="margin-top:8px"><div style="display:flex;align-items:center;gap:14px">${ring(m.name, m.me ? "ink" : null, 64)}<button class="grow" style="text-align:left;min-width:0" onclick="musEdit('${id}','name')"><h2>${esc(m.name)}${m.me ? " (you)" : ""}</h2><div class="t2" style="font-size:14px">${m.roles.length ? m.roles.map(r => RN[r]).join(" · ") : "Tap to rename"}</div></button></div>
   <div style="margin-top:10px">
   ${prow("Plays", m.inst.length ? instList(m.inst) : ph("Add instruments"), `musEdit('${id}','inst')`)}
   ${prow("Role", m.roles.length ? m.roles.map(r => RN[r]).join(", ") : ph("Solo, player, sound…"), `musEdit('${id}','roles')`)}
   ${prow("Phone", m.phone ? esc(m.phone) : ph("Add a phone"), `musEdit('${id}','phone')`)}
   ${prow("Email", m.email ? esc(m.email) : ph("Add an email"), `musEdit('${id}','email')`)}
   ${prow("Notes", m.note ? esc(m.note) : ph("Reads charts, has a van…"), `musEdit('${id}','note')`)}</div>
   ${m.phone || m.email ? `<div class="btns" style="margin-top:12px">${m.phone ? `<a class="btn2" href="tel:${esc(m.phone)}">${ICON.phone} Call</a><a class="btn2" href="${smsHref(m.phone, "")}">${ICON.msg} Text</a>` : ""}${m.email ? `<a class="btn2" href="mailto:${encodeURIComponent(m.email)}">${ICON.mail} Email</a>` : ""}</div>` : ""}</div>`;
  if (bs.length) h += sec("Bands", "", "", "mu_bands") + `<div class="card">${capList("mb:" + id, bs.map(b => `<button class="row" onclick="go('band','${b.id}')"><div class="grow t1">${esc(b.name)}</div><span class="t2">${b.lineups.some(l => l.members.includes(id)) ? "Starting" : "Backup"}</span>${ICON.chev}</button>`))}</div>`;
  if (!m.me) h += `<button class="btn2 danger" style="width:100%;margin-top:20px" onclick="delMusician('${id}')">Delete musician</button>`;
  return h;
};
function musEdit(id, part) {
  const m = mus(id);
  const R = [["solo", "Solo", "can play a whole gig alone"], ["player", "Player", "plays in bands"], ["sound", "Sound", "runs sound"], ["other", "Other", "photo, video, crew…"]];
  const P = {
    name: ["Name", () => field("Name", input("m_name", m.name))],
    inst: ["Plays", () => field("Instruments (tap, or type with commas)", input("m_inst", m.inst.join(", "), 'placeholder="Guitar, Vocals" oninput="instChips()"')) + `<div class="ichips" id="m_ichips"></div>`],
    roles: ["Role", () => `<div class="card" id="m_roles">${R.map(([k, l, d]) => `<label class="check"><input type="checkbox" value="${k}" ${m.roles.includes(k) ? "checked" : ""}><div class="grow"><div class="t1">${l}</div><div class="t2">${d}</div></div></label>`).join("")}</div>`],
    phone: ["Phone", () => field("Phone", input("m_phone", m.phone, 'type="tel" autocomplete="tel"'))],
    email: ["Email", () => field("Email", input("m_email", m.email, 'type="email" autocapitalize="off"'))],
    note: ["Notes", () => field("Notes", `<textarea id="m_note" rows="4" placeholder="Reads charts, has a van…">${esc(m.note)}</textarea>`)],
  }[part];
  partSheet(P[0], P[1](), `musSavePart('${id}')`);
  if (part === "inst") instChips();
}
function musSavePart(id) {
  const m = mus(id);
  if (has("m_name")) { const n = val("m_name"); if (!n) return toast("Add a name"); m.name = n; }
  if (has("m_inst")) m.inst = val("m_inst").split(",").map(x => nameCase(x.trim())).filter(Boolean);
  if (has("m_roles")) m.roles = [...document.querySelectorAll("#m_roles input:checked")].map(i => i.value);
  ["phone", "email", "note"].forEach(k => { if (has("m_" + k)) m[k] = val("m_" + k); });
  closeSheet(); save(); toast("Saved");
}
function musicianForm(id) {
  const m = id ? mus(id) : { name: "", roles: ["player"], inst: [], note: "", phone: "", email: "" };
  const R = [["solo", "Solo", "can play a whole gig alone"], ["player", "Player", "plays in bands"], ["sound", "Sound", "runs sound"], ["other", "Other", "photo, video, crew…"]];
  openSheet(shead(id ? "Edit musician" : "New musician") + field("Name", input("m_name", m.name)) +
    `<label class="f"><span>Role</span></label><div class="card" id="m_roles">${R.map(([k, l, d]) => `<label class="check"><input type="checkbox" value="${k}" ${m.roles.includes(k) ? "checked" : ""}><div class="grow"><div class="t1">${l}</div><div class="t2">${d}</div></div></label>`).join("")}</div>` +
    field("Instruments (tap, or type with commas)", input("m_inst", m.inst.join(", "), 'placeholder="Guitar, Vocals" oninput="instChips()"')) + `<div class="ichips" id="m_ichips"></div>` + field("Note", input("m_note", m.note, 'placeholder="reads charts, has a van"')) +
    `<div class="f2">${field("Phone", input("m_phone", m.phone, 'type="tel"'))}${field("Email", input("m_email", m.email, 'type="email"'))}</div>` +
    `<button class="btn sbtn" onclick="saveMusician(${id ? `'${id}'` : "null"})">${id ? "Save" : "Add musician"}</button>` +
    (id && !m.me ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delMusician('${id}')">Delete musician</button>` : ""));
  instChips();
}
// Tap-to-pick instrument chips for a box (the musician form's by default; the new-person form passes its own).
function instChips(inId = "m_inst", boxId = "m_ichips") {
  const box = $("#" + boxId); if (!box) return;
  const have = $("#" + inId).value.split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  box.innerHTML = INSTRUMENTS.map(i => `<button type="button" class="chip ${have.includes(i.toLowerCase()) ? "on" : ""}" aria-pressed="${have.includes(i.toLowerCase())}" onclick="instTap('${i}','${inId}','${boxId}')">${instIcon(i)}${i}</button>`).join("");
}
function instTap(i, inId = "m_inst", boxId = "m_ichips") {
  const e = $("#" + inId), list = e.value.split(",").map(x => x.trim()).filter(Boolean), at = list.findIndex(x => x.toLowerCase() === i.toLowerCase());
  if (at >= 0) list.splice(at, 1); else list.push(i);
  e.value = list.join(", "); instChips(inId, boxId);
}
function saveMusician(id) {
  const name = val("m_name"); if (!name) return toast("Add a name");
  const m = id ? mus(id) : { id: "m_" + uid() };
  Object.assign(m, { name, roles: [...document.querySelectorAll("#m_roles input:checked")].map(i => i.value), inst: val("m_inst").split(",").map(s => nameCase(s.trim())).filter(Boolean), note: val("m_note"), phone: val("m_phone"), email: val("m_email") });
  if (!id) D.musicians.push(m);
  closeSheet(); save();
}
async function delMusician(id) {
  const m = mus(id), t = today(), cut = b => ({ ...b, lineups: b.lineups.map(l => ({ ...l, members: l.members.filter(x => x !== id) })) });
  // Gigs still to come follow their lineup, so they change (counted, and said). Played gigs they were on keep every row, their name included.
  const up = splitMoves(D.bands.map(cut), id).length, on = g => { const b = band(g.act), lu = b && (b.lineups.find(l => l.id === g.lineupId) || b.lineups[0]); return !!lu && lu.members.includes(id) || (g.payouts || []).some(p => p.rule && p.name === m.name); };
  const pl = D.gigs.filter(g => g.date < t && g.status !== "cancelled" && follows(g) && on(g));
  if (!await ask("Delete this musician?", ["They come out of every lineup and backup list.", up ? `This changes ${plural(up, "upcoming gig")}: ${up === 1 ? "its" : "their"} split follows the lineup without ${m.name}.` : "", keepsLine(pl.length, "what everyone was paid")].filter(Boolean).join("\n"), { yes: "Delete", danger: true })) return;
  pl.forEach(ownSplit);
  D.musicians = D.musicians.filter(m => m.id !== id);
  D.bands.forEach(b => { b.lineups.forEach(l => l.members = l.members.filter(x => x !== id)); b.backups.forEach(x => x.ids = x.ids.filter(y => y !== id)); });
  closeSheet(); save(); back();
}
