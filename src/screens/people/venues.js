// A venue's page, its editors, rooms.
VIEWS.venue = id => {
  const v = venue(id); if (!v) return backBtn("Back") + empty("This venue was deleted.");
  const gs = VG().filter(g => g.venueId === id).sort((a, b) => b.date.localeCompare(a.date));
  const cls = [...new Set(gs.map(g => g.clientId).filter(Boolean))].map(client).filter(Boolean);
  const mark = x => x === "yes" ? `<span style="color:var(--green)">${ICON.check}</span>` : x === "no" ? `<b class="danger" aria-hidden="true">✕</b>` : `<b class="hint" aria-hidden="true">?</b>`;
  const info = [["House PA", v.pa, v.paNote], ["Power", v.power ? "yes" : "", v.power], ["Stage", v.stage ? "yes" : "", v.stage], ["Load-in + parking", v.loadIn ? "yes" : "", v.loadIn]];
  let h = backBtn("Back");
  // The venue page is its own source of truth: tap any detail to edit just that.
  const addr = [v.address, v.city].filter(Boolean).join(", ");
  h += `<div class="card pad" style="margin-top:8px"><button style="display:block;text-align:left;width:100%" onclick="venueEdit('${id}','name')"><h1 style="font-size:28px;margin:0 0 6px">${esc(v.name)}</h1></button>
   ${prow("Address", addr ? esc(addr) : ph("Add the address (for directions)"), `venueEdit('${id}','address')`)}
   ${addr ? `<div class="btns" style="margin-top:12px"><a class="btn2" href="https://maps.apple.com/?q=${encodeURIComponent(addr)}" target="_blank" rel="noopener">${ICON.pin} Directions</a></div>` : ""}</div>`;
  const yn = (x, note) => `${mark(x)} ${YN[x || ""]}${note ? `<br><span class="t2">${esc(note)}</span>` : ""}`;
  h += sec("What's there", "", "", "v_there");
  h += `<div class="card pad dcard">
   ${prow("House PA", yn(v.pa, v.paNote), `venueEdit('${id}','pa')`)}
   ${prow("Power", v.power ? esc(v.power) : ph("Outlets, where"), `venueEdit('${id}','power')`)}
   ${prow("Stage", v.stage ? esc(v.stage) : ph("Where you set up"), `venueEdit('${id}','stage')`)}
   ${prow("Load-in", v.loadIn ? esc(v.loadIn) : ph("Doors, parking"), `venueEdit('${id}','loadIn')`)}
   ${prow("Notes", v.notes ? esc(v.notes) : ph("Green room, food, Wi-Fi…"), `venueEdit('${id}','notes')`)}</div>`;
  h += sec("Rooms", `<button class="back" style="padding:0" onclick="roomForm('${id}')">+ Add</button>`, "", "v_rm");
  h += `<div class="card">${capList("vr:" + id, v.rooms.map(r => `<button class="row" onclick="roomForm('${id}','${r.id}')"><div class="grow"><div class="t1">${esc(r.name)}</div>${r.notes ? `<div class="t2">${esc(r.notes)}</div>` : ""}</div>${ICON.chev}</button>`)) || empty("One room. Add rooms if this place has more than one (a hotel's bar and restaurant).")}</div>`;
  h += sec("Contacts", `<button class="back" style="padding:0" onclick="contactForm('${id}',null,'v')">+ Add</button>`, "", "v_ct");
  h += `<div class="card">${capList("vc:" + id, v.contacts.map(k => contactRow(id, k, "v")), empty("No contacts yet."))}</div>`;
  if (cls.length) h += sec("Clients who book here", "", "", "v_cl") + `<div class="card">${capList("vk:" + id, cls.map(c => `<button class="row" onclick="go('client','${c.id}')">${ring(c.name, tierOf(c.id))}<div class="grow t1">${cname(c, false)}</div>${ICON.chev}</button>`))}</div>`;
  h += sec("Gigs here", gs.length || "", "", "v_gigs");
  h += gs.length ? gigCards(gs, { ctx: ["venue", id], n: 4, more: [gs.length > 4 ? `${gs.length - 4} more · Go to Gigs ›` : "Go to Gigs ›", `seeGigs('venue','${id}')`] }) : `<div class="card">${empty("No gigs here yet.")}</div>`;
  h += `<button class="btn2 danger" style="width:100%;margin-top:20px" onclick="delVenue('${id}')">Delete venue</button>`;
  return h;
};
function venueEdit(id, part) {
  const v = venue(id);
  const P = {
    name: ["Venue name", () => field("Name", input("v_name", v.name))],
    address: ["Address", () => field("Address", input("v_address", [v.address, v.city].filter(Boolean).join(", "), 'placeholder="123 Main St, Your Town"')) + `<p class="hint" style="margin:6px 4px 0">Used for Directions and drive time.</p>`],
    pa: ["House PA", () => field("House PA?", select("v_pa", [["", "Not sure"], ["yes", "Yes"], ["no", "No, bring one"]], v.pa)) + field("PA details", input("v_paNote", v.paNote, 'placeholder="2 mains, 8-ch"'))],
    power: ["Power", () => field("Power", input("v_power", v.power, 'placeholder="2 outlets stage left"'))],
    stage: ["Stage", () => field("Stage", input("v_stage", v.stage, 'placeholder="Corner, fits a duo"'))],
    loadIn: ["Load-in + parking", () => field("Load-in + parking", input("v_loadIn", v.loadIn, 'placeholder="Back door, park in the lot"'))],
    notes: ["Notes", () => field("Notes", `<textarea id="v_notes" rows="5" placeholder="Green room, food, Wi-Fi, quiet hours…">${esc(v.notes)}</textarea>`)],
  }[part];
  partSheet(P[0], P[1](), `venueSavePart('${id}')`);
}
function venueSavePart(id) {
  const v = venue(id);
  if (has("v_name")) { const n = val("v_name"); if (!n) return toast("Add a name"); v.name = n; }
  if (has("v_address")) { v.address = val("v_address"); v.city = ""; } // town now lives in the address line
  ["pa", "paNote", "power", "stage", "loadIn", "notes"].forEach(k => { if (has("v_" + k)) v[k] = val("v_" + k); });
  closeSheet(); save(); toast("Saved");
}
function venueForm(id) {
  const v = id ? venue(id) : newVenue({});
  openSheet(shead(id ? "Edit venue" : "New venue") + field("Name", input("v_name", v.name, 'placeholder="Lakeside Inn"')) + field("Address", input("v_address", v.address)) + field("Town", input("v_city", v.city)) +
    `<div class="f2">${field("House PA?", select("v_pa", [["", "Not sure"], ["yes", "Yes"], ["no", "No, bring one"]], v.pa))}${field("PA details", input("v_paNote", v.paNote, 'placeholder="2 mains, 8-ch"'))}</div>` +
    field("Power", input("v_power", v.power, 'placeholder="2 outlets stage left"')) + field("Stage", input("v_stage", v.stage, 'placeholder="Corner, fits a duo"')) +
    field("Load-in + parking", input("v_loadIn", v.loadIn, 'placeholder="Back door, park in the lot"')) + field("Other notes", `<textarea id="v_notes" rows="3" placeholder="Green room, food, Wi-Fi, quiet hours…">${esc(v.notes)}</textarea>`) +
    `<button class="btn sbtn" onclick="saveVenue(${id ? `'${id}'` : "null"})">${id ? "Save" : "Add venue"}</button>` +
    (id ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delVenue('${id}')">Delete venue</button>` : ""));
}
function saveVenue(id) {
  const name = val("v_name"); if (!name) return toast("Add a name");
  const v = id ? venue(id) : newVenue({});
  Object.assign(v, { name, address: val("v_address"), city: val("v_city"), pa: val("v_pa"), paNote: val("v_paNote"), power: val("v_power"), stage: val("v_stage"), loadIn: val("v_loadIn"), notes: val("v_notes") });
  if (!id) D.venues.push(v);
  closeSheet(); save(); if (!id) go("venue", v.id);
}
async function delVenue(id) {
  const n = D.gigs.filter(g => g.venueId === id).length;
  if (!await ask("Delete this venue?", n ? `Its ${n} gig${n === 1 ? " stays" : "s stay"}, with no venue.` : "", { yes: "Delete", danger: true })) return;
  D.venues = D.venues.filter(v => v.id !== id); D.gigs.forEach(g => { if (g.venueId === id) { g.venueId = ""; g.roomId = ""; } }); closeSheet(); save(); back();
}
function roomForm(vid, rid) {
  const v = venue(vid), r = rid ? v.rooms.find(x => x.id === rid) : { name: "", notes: "" };
  openSheet(shead(rid ? "Edit room" : "New room") + field("Room name", input("r_name", r.name, 'placeholder="Lobby bar"')) + field("Notes", `<textarea id="r_notes" rows="3" placeholder="Acoustic only, patio in summer…">${esc(r.notes)}</textarea>`) +
    `<button class="btn sbtn" onclick="saveRoom('${vid}',${rid ? `'${rid}'` : "null"})">Save room</button>` +
    (rid ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delRoom('${vid}','${rid}')">Delete room</button>` : ""));
}
function saveRoom(vid, rid) {
  const v = venue(vid), name = val("r_name"); if (!name) return toast("Name the room");
  if (rid) Object.assign(v.rooms.find(x => x.id === rid), { name, notes: val("r_notes") }); else v.rooms.push({ id: "r_" + uid(), name, notes: val("r_notes") });
  closeSheet(); save();
}
async function delRoom(vid, rid) { if (!await ask("Delete this room?", "Gigs in it stay at the venue.", { yes: "Delete", danger: true })) return; const v = venue(vid); v.rooms = v.rooms.filter(x => x.id !== rid); D.gigs.forEach(g => { if (g.roomId === rid) g.roomId = ""; }); closeSheet(); save(); }
