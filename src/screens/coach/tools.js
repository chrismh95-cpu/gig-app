// Coach's tools: small things that do a job right now. No AI: the messages are fill-in-the-blank, the rest is arithmetic.
const CTOOLS = {
  say: { t: "Ask for a gig", s: "A text, email or DM, written for you", b: "Write it with me" },
  songs: { t: "How many songs do I need?", s: "For any length of gig", b: "Work it out" },
  rate: { t: "What's the least I should take?", s: "Counting the drive and the load-in", b: "Work it out" },
  pack: { t: "Packing list", s: "Tick it off on the way out", b: "Open the list" },
};
function coachTool(k) { ({ say: () => { CSAY = { k: "text", who: "", at: "", link: CSAY.link }; saySheet(); }, songs: songSheet, rate: rateSheet, pack: packSheet })[k](); }

let CSAY = { k: "text", who: "", at: "", link: "" };
function sayText() {
  const s = D.settings, me = s.name || "[your name]", b = D.bands[0], act = b && ![0, 1].includes(playTier()) ? b.name : "", inst = ((suMe() || {}).inst || []).map(x => x.toLowerCase()), hi = CSAY.who ? `Hi ${CSAY.who}` : "Hi", at = CSAY.at || "[the venue]", link = CSAY.link || "[link to your video]";
  const am = act ? `I'm ${me} from ${act}` : `I'm ${me}, a local musician`, does = act ? "We play live covers" : inst.length ? `I play ${inst.slice(0, 2).join(" and ")}` : "I play live covers", us = act ? "us" : "me";
  if (CSAY.k === "email") return `${hi},\n\n${am}. ${does}, and I think it would be a good fit for ${at}.\n\nHere's a 60-second video: ${link}\n\nAre you booking music for the next couple of months? I bring my own sound and I'm easy to work with.\n\nThanks,\n${me}${s.phone ? "\n" + s.phone : ""}`;
  if (CSAY.k === "door") return `“${hi}, ${am}. I love what you've got going here. Who books your music?”\n\nIf it's them: “Can I text you a quick video? What nights do you usually have music?”\n\nIf it's not: “What's their name, and what's the best way to reach them?”\n\nThen: “Thanks. I'll be back Friday, on this side of the bar.”`;
  if (CSAY.k === "nudge") return `${hi}, it's ${me}${act ? " from " + act : ""}. Just checking in about playing at ${at}. Here's a newer clip: ${link}. Any open dates next month?`;
  return `${hi}! ${am}. ${does}. Are you booking music at ${at}? Here's a quick video of ${us}: ${link}`;
}
function saySheet() {
  pushSheet(shead("Ask for a gig") + `<div class="seg" id="cs_k">${[["text", "Text"], ["email", "Email"], ["door", "In person"], ["nudge", "Nudge"]].map(([k, l]) => `<button data-k="${k}" class="${CSAY.k === k ? "on" : ""}" onclick="sayKind(this)">${l}</button>`).join("")}</div>
    <div class="f2">${field("Their name", input("sy_who", CSAY.who, 'placeholder="If you know it" oninput="sayFill()"'))}${field("The place", input("sy_at", CSAY.at, 'placeholder="Corner Tap" oninput="sayFill()"'))}</div>
    ${field("Link to your video", input("sy_link", CSAY.link, 'type="url" autocapitalize="off" autocorrect="off" placeholder="Paste it here" oninput="sayFill()"'))}
    <label class="f"><span>Your message (change anything)</span><textarea id="sy_out" rows="8"></textarea></label>
    <div class="btns" style="margin-top:12px"><button class="btn2" onclick="sayCopy()">Copy</button><button class="btn" id="sy_go" onclick="saySend()"></button></div>`);
  sayFill();
}
function sayKind(b) { [...b.parentNode.children].forEach(x => x.classList.toggle("on", x === b)); CSAY.k = b.dataset.k; sayFill(); }
function sayFill() { Object.assign(CSAY, { who: val("sy_who"), at: val("sy_at"), link: val("sy_link") }); $("#sy_out").value = sayText(); const g = $("#sy_go"); g.style.display = CSAY.k === "door" ? "none" : ""; g.textContent = CSAY.k === "email" ? "Open in Mail" : "Open in Messages"; }
function sayCopy() { navigator.clipboard.writeText($("#sy_out").value).then(() => toast("Copied"), () => toast("Couldn't copy. Press and hold the message instead")); }
async function saySend() {
  const t = $("#sy_out").value; if (/\[[^\]]+\]/.test(t) && !await ask("There's a blank left", `Fill in ${t.match(/\[[^\]]+\]/)[0]} first, or send it from there.`, { yes: "Open it anyway", no: "Go back" })) return;
  location.href = CSAY.k === "email" ? `mailto:?subject=${encodeURIComponent("Live music at " + (CSAY.at || "your place"))}&body=${encodeURIComponent(t)}` : smsHref("", t);
}

function songSheet() {
  const c = coach().songs || {};
  pushSheet(shead("How many songs?") + `<div class="f2">${field("Minutes you'll play", input("sg_min", c.min || 90, 'type="number" inputmode="numeric" oninput="songFill()"'))}${field("Songs you have ready", input("sg_have", c.have || "", 'type="number" inputmode="numeric" placeholder="0" oninput="songFill()"'))}</div>
    <label class="f"><span>Your songs run</span></label><div class="seg" id="sg_avg">${[[3, "Short"], [3.5, "Average"], [4.5, "Long"]].map(([v, l]) => `<button data-v="${v}" class="${(c.avg || 3.5) === v ? "on" : ""}" onclick="[...this.parentNode.children].forEach(x=>x.classList.toggle('on',x===this));songFill()">${l}</button>`).join("")}</div><div class="card pad cans" id="sg_out" role="status"></div><p class="hint" style="margin:8px 6px 0">Leaves a little room for talking, plus three spares. Don't count your breaks as playing time.</p>`);
  songFill();
}
function songFill() {
  const min = num(val("sg_min")), have = num(val("sg_have")), avg = +$("#sg_avg .on").dataset.v, need = songsNeeded(min, avg); coach().songs = { min, have, avg }; coachKeep();
  $("#sg_out").innerHTML = need ? `<b class="num">${need} songs</b><p>${!have ? "Count only the ones you can finish." : have >= need ? "You're covered." : `${need - have} to go.`}</p>` : `<p>How long is the gig?</p>`;
}
function rateSheet() {
  const c = coach().rate || {};
  pushSheet(shead("The least to take") + `<div class="f2">${field("Hours you play", input("rt_h", c.h || 3, 'inputmode="decimal" oninput="rateFill()"'))}${field("Drive, one way (min)", input("rt_d", c.d ?? 20, 'inputmode="numeric" oninput="rateFill()"'))}</div><div class="f2">${field("Your time, per hour", moneyIn("rt_p", c.p || 40, 'oninput="rateFill()"'))}${field("Gas, food, parking", moneyIn("rt_c", c.c || "", 'placeholder="0" oninput="rateFill()"'))}</div><div class="card pad cans" id="rt_out" role="status"></div><p class="hint" style="margin:8px 6px 0">This is your share, and it's the floor, not the price. Ask for more. Uses your load-in and pack-out times from Settings.</p>`);
  rateFill();
}
function rateFill() {
  const s = D.settings, c = { h: num(val("rt_h")), d: num(val("rt_d")), p: num(val("rt_p")), c: num(val("rt_c")) }, r = rateFloor(c.h, c.d, c.p, s.loadInMin ?? USUAL_LOADIN, s.packOutMin ?? USUAL_PACKOUT, c.c); coach().rate = c; coachKeep();
  $("#rt_out").innerHTML = c.h && c.p ? `<b class="num">${money(r.floor)}</b><p>It's really ${Math.round(r.hours * 10) / 10} hours of your day, door to door.</p>` : `<p>Fill in the hours and what one is worth to you.</p>`;
}
const PACK = ["Instrument", "Tuner", "Mic and stand", "Speakers and stands", "Mixer", "Cables, plus one spare of each", "Power strip and extension cord", "Strings, picks, batteries", "Set list", "Tip jar and sign", "Tape", "Water"];
function packSheet() {
  const c = coach(), l = [...PACK.filter(x => !(c.packNo || []).includes(x)), ...(c.packX || [])], p = c.pack || {}, left = l.filter(x => !p[x]).length;
  const html = shead("Packing list") + `<p class="hint" id="pk_n" style="margin:0 4px 8px" role="status">${left ? `${left} still to pack` : "All in the car. Go."}</p><div class="card">${l.map((x, i) => `<div class="ci pk"><label><input type="checkbox" data-i="${i}" ${p[x] ? "checked" : ""} onchange="packTick(this)"><span class="grow t1">${esc(x)}</span></label><button class="lnk" style="padding:12px 0 12px 12px;color:var(--mute)" onclick="packDrop(${i})" aria-label="Take ${esc(x)} off the list">✕</button></div>`).join("")}</div>
    <div class="qadd" style="margin-top:12px"><input id="pk_new" data-add="packAdd" class="in" data-name autocapitalize="sentences" placeholder="Something else" aria-label="Add to the list" enterkeyhint="done" onkeydown="if(event.key==='Enter'){event.preventDefault();packAdd()}"><button class="btn" onclick="packAdd()">Add</button></div>
    <button class="btn2" style="width:100%;margin-top:12px" onclick="coach().pack={};coachKeep();packSheet()">Untick everything for the next gig</button>`;
  PKL = l; $("#pk_n") ? openSheet(html) : pushSheet(html);
}
let PKL = [];
function packTick(i) { const c = coach(); c.pack = c.pack || {}; const x = PKL[+i.dataset.i]; if (i.checked) c.pack[x] = 1; else delete c.pack[x]; coachKeep(); const n = PKL.filter(x => !c.pack[x]).length; $("#pk_n").textContent = n ? `${n} still to pack` : "All in the car. Go."; }
function packAdd() { const v = val("pk_new"), c = coach(); if (!v || PKL.includes(v)) return; if (PACK.includes(v)) c.packNo = (c.packNo || []).filter(x => x !== v); else c.packX = [...(c.packX || []), v]; coachKeep(); packSheet(); }
function packDrop(i) { const x = PKL[i], c = coach(); if (PACK.includes(x)) c.packNo = [...(c.packNo || []), x]; else c.packX = c.packX.filter(y => y !== x); if (c.pack) delete c.pack[x]; coachKeep(); packSheet(); }
