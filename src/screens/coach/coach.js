// Coach (More › Coach): from bedroom player to paid gigging musician, as things to do rather than things to read.
// Top: what to work on next (picked from your answers, no AI). Then the path as a set list taped to the floor: three steps in
// order, crossed off as you finish, then the encore in any order. Then everything by topic, and a few small tools.
// The words live in src/data/coach.ts, the rules in src/logic/coach.ts. Ticks are in D.coach.done.
const coachKeep = () => { store(JSON.stringify(D)); schedulePush(); };
const cmLeft = m => { const n = modLeft(m); return n === 0 ? "Done" : skipped(m) ? "Skipped for now" : n === m.items.length ? `${n} things to do` : `${n} left of ${m.items.length}`; };
const cmRow = (m, sub) => `<button class="row" onclick="go('coachmod','${m.id}')"><span class="cm-c${modDone(m) ? " on" : ""}">${modDone(m) ? ICON.check : ""}</span><div class="grow"><div class="t1">${m.t}</div><div class="t2">${sub || CLEVEL[m.lvl] + ", " + cmLeft(m).toLowerCase()}</div></div>${ICON.chev}</button>`;

VIEWS.coach = () => {
  const q = D.coach && D.coach.quiz, old = seasoned(), cur = CSTEPS.find(s => !stepDone(s));
  let h = moreTop("Coach");
  if (!q) h += `<div class="card pad">${pickySays("Tell me where you're at and I'll tell you what to work on. Two minutes, mostly tapping.", "hi", "", true)}<button class="btn" style="width:100%;margin-top:14px" onclick="coachQuiz()">Get my plan</button></div>`;
  else {
    const N = nextUp(3), [a, ...rest] = N;
    if (!a) h += `<div class="card pad">${pickySays("You've done everything in here. Go teach somebody.", "proud", "", true)}</div>`;
    else {
      const it = a.m.items.find(i => !itemDone(i));
      h += `<div class="card cnext"><div class="cnh"><div class="grow"><div class="t2">${a.why}</div><h2>${a.m.t}</h2></div>${picky(["hi", "think", "wink", "smirk"][CMODS.indexOf(a.m) % 4], 54, true)}</div><p><b>Next:</b> ${it.t}</p><button class="btn" onclick="go('coachmod','${a.m.id}')">Work on this</button></div>`;
      if (rest.length) h += sec("Also good to work on") + `<div class="card">${rest.map(x => cmRow(x.m, x.why)).join("")}</div>`;
    }
  }
  // The set list. Steps are numbered because the order matters; the encore isn't, because it doesn't.
  const line = (s, i) => { const d = stepDone(s), n = s.mods.filter(id => modDone(cmod(id))).length;
    return `<button class="sl${d ? " off" : ""}${s === cur ? " now" : ""}" onclick="go('coachstep','${s.id}')">${i != null ? `<b class="n">${i + 1}</b>` : ""}<span class="grow">${s.t}</span>${d ? "" : s === cur ? `<small class="here">${n ? `${n} of ${s.mods.length}` : "You're here"} ›</small>` : `<small>${n ? `${n} of ${s.mods.length}` : ""}</small>`}</button>`; };
  h += `<div class="setl"><h2>${old ? "The set so far" : "Tonight's set"}</h2>${CSTEPS.map(line).join("")}<h3>Encore <span>any order</span></h3>${CTRACKS.map(s => line(s)).join("")}</div>`;
  h += sec("By topic", "", "", "co_top") + `<div class="card">${CTOPICS.map(t => { const ms = topicMods(t.id), n = ms.filter(modDone).length; return `<button class="row" onclick="go('coachtopic','${t.id}')"><div class="grow"><div class="t1">${esc(t.t)}</div><div class="t2">${t.s}</div></div><span class="t2 num">${n ? `${n} of ${ms.length} done` : ms.length}</span>${ICON.chev}</button>`; }).join("")}</div>`;
  h += sec("Tools", "", "", "co_tools") + `<div class="card">${Object.entries(CTOOLS).map(([k, t]) => `<button class="row" onclick="coachTool('${k}')"><div class="grow"><div class="t1">${t.t}</div><div class="t2">${t.s}</div></div>${ICON.chev}</button>`).join("")}</div>`;
  if (q) h += `<button class="btn2 gomore" onclick="coachQuiz()">Change my answers</button>`;
  return h + `<p class="hint" style="text-align:center;margin:16px 12px 0">Draft advice, here to test the layout. The real stuff is on its way.</p>`;
};
// Go at your own pace: every checklist has Later (top right, back to Coach) and Skip for now (bottom, on to another one).
// Ticks are kept either way. A skipped checklist goes to the back of the line until you tick something in it.
const coachBack = later => { const s = nav.stack[nav.stack.length - 2]; return backBtn(!s ? "Coach" : s.view === "coachmod" ? cmod(s.id).t : s.view === "coachtopic" ? topicOf(s.id).t : (([...CSTEPS, ...CTRACKS].find(x => x.id === s.id)) || { t: "Back" }).t, later || nav.stack.length > 1 ? `<button class="back" onclick="tab2('coach')">Later</button>` : ""); };
function coachSkip(id) {
  const c = coach(), s = placeOf(id); c.skip = { ...(c.skip || {}), [id]: today() }; coachKeep();
  const nx = s.mods.map(cmod).find(m => !modDone(m) && !skipped(m)) || (nextUp(1).map(x => x.m).find(m => !skipped(m)));
  if (nx) go("coachmod", nx.id); else { tab2("coach"); toast("That's all of them for now"); }
}
// A step or an encore: its goal and its modules.
VIEWS.coachstep = id => {
  const s = [...CSTEPS, ...CTRACKS].find(x => x.id === id), i = CSTEPS.indexOf(s), ms = s.mods.map(cmod), nx = i >= 0 ? CSTEPS[i + 1] : null, exp = i >= 0 && seasoned() && !ms.every(modDone);
  return coachBack() + `<div class="chead">${i >= 0 ? `<p class="t2">Step ${i + 1} of 3</p>` : ""}<h1>${s.t}</h1><p class="cgoal"><b>Finish line:</b> ${s.goal}</p></div>` +
    (exp ? `<div class="tip"><span class="who" aria-hidden="true">${picky("smirk", 24, true)}</span><div class="grow">You've played gigs, so this one's crossed off. It's here if you want to tighten something up.</div></div>` : "") +
    `<div class="card" style="margin-top:14px">${ms.map(m => cmRow(m)).join("")}</div>` + (stepDone(s) && nx ? `<button class="btn2 gomore" onclick="go('coachstep','${nx.id}')">Next: ${nx.t} ›</button>` : "");
};
VIEWS.coachtopic = id => {
  const t = topicOf(id), ms = topicMods(id), subs = [...new Set(ms.map(m => m.sub).filter(Boolean))];
  let h = coachBack() + `<div class="chead"><h1>${esc(t.t)}</h1><p class="cgoal">${t.s}</p></div>`;
  if (subs.length) subs.forEach(s => h += sec(s) + `<div class="card">${ms.filter(m => m.sub === s).map(m => cmRow(m)).join("")}</div>`);
  else h += `<div class="card" style="margin-top:14px">${ms.map(m => cmRow(m)).join("")}</div>`;
  return h;
};
// A module: a goal and a short checklist. Ticking never redraws the list, so nothing jumps under your finger.
VIEWS.coachmod = id => {
  const m = cmod(id), dn = m.items.length - modLeft(m);
  return coachBack(true) + `<div class="chead"><h1>${m.t}</h1><p class="cgoal"><b>Finish line:</b> ${m.goal}</p><p class="t2">${CLEVEL[m.lvl]}, about ${m.min} minutes to get going</p><progress class="cprog" id="cm_p" max="${m.items.length}" value="${dn}" aria-label="Done so far"></progress></div>
    <div class="card">${m.items.map(i => { const auto = i.auto && AUTO[i.auto](), on = itemDone(i); return `<div class="ci"><label><input type="checkbox" ${on ? "checked" : ""} ${auto ? "disabled" : ""} onchange="coachTick('${m.id}','${i.id}',this.checked)"><span class="grow"><span class="t1">${i.t}</span>${auto ? `<span class="t2">Already done: it's in the app</span>` : i.how ? `<span class="t2">${i.how}</span>` : ""}</span></label>${i.tool ? `<button class="btn2 sm" onclick="coachTool('${i.tool}')">${CTOOLS[i.tool].b} ›</button>` : ""}</div>`; }).join("")}</div>
    <div class="ctake"><b>From the stage</b><p>${m.take || "A short story from a real gig goes here."}</p></div>
    <div id="cm_end">${coachEnd(m)}</div>`;
};
function coachEnd(m) {
  if (!modDone(m)) return `<button class="btn2 cskip" onclick="coachSkip('${m.id}')">Skip for now</button>`;
  const s = placeOf(m.id), nx = s.mods.map(cmod).find(x => !modDone(x)), up = nx ? null : nextUp(1)[0], to = nx || (up && up.m);
  return pickySays(nx ? "That's one down." : `“${s.t}” is done. Cross it off.`, nx ? ["yay", "wink", "proud"][CMODS.indexOf(m) % 3] : "wow", "", true) + (to ? `<button class="btn" style="width:100%;margin-top:12px" onclick="go('coachmod','${to.id}')">Next: ${to.t}</button><button class="btn2 cskip" onclick="tab2('coach')">That's enough for today</button>` : "");
}
function coachTick(mid, iid, on) {
  const c = coach(), m = cmod(mid); c.done = c.done || {}; if (on) { c.done[iid] = today(); if (c.skip) delete c.skip[mid]; } else delete c.done[iid]; coachKeep();
  $("#cm_p").value = m.items.length - modLeft(m); $("#cm_end").innerHTML = coachEnd(m);
}

// ---- Coach's questions (same engine as the startup wizard) ----
let CQA = {};
function coachQuiz() {
  const c = coach(); CQA = { ...(c.quiz || {}) }; const n = playedN();
  if (!CQA.gigs) CQA.gigs = gigsGuess();
  const one = (k, id, title, say, opts, sub, miss) => ({ id, title, sub, say, body: () => wzCards(id, opts, CQA[k]), next() { const v = wzVal(id); if (!v) return miss || "Pick the closest one."; CQA[k] = v; } });
  const many = (k, id, title, say, body, sub, o = {}) => ({ id, title, sub, say, body, next() { CQA[k] = wzVals(id); }, ...o });
  const Q = [
    one("gigs", "q_gigs", "How many gigs have you played?", n ? [`I count ${n} in the app. Is that about right?`, "think"] : ["Paid or not. If people heard you, it counts.", "hi"], CQ.gigs.map(([v, t]) => [v, t, "", { none: ["Everybody's first number is zero.", "wink"], few: ["The hard part's behind you.", "proud"], lots: ["So you know what a bad load-in feels like.", "smirk"], vet: ["Then half of this is for arguing with.", "wow"] }[v]])),
    many("how", "q_how", "How did you play them?", ["Tick everything that's true.", "hi"], () => wzCards("q_how", CQ.how.map(v => [v, v]), CQA.how, true), "", { when: () => CQA.gigs !== "none" }),
    many("kinds", "q_kinds", "What kinds of gigs have you done?", ["Whatever's missing here could be your next raise.", "think"], () => wzChips("q_kinds", CQ.kinds, CQA.kinds), "Tap all that apply.", { when: () => CQA.gigs !== "none" }),
    one("sound", "q_sound", "Can you run your own sound?", ["Be honest. I'm a pick, I can't tell anyone.", "smirk"], CQ.sound.map(([v, t]) => [v, t])),
    many("have", "q_have", "What do you already have a system for?", ["Something you do the same way every time. None is a fine answer.", "think"], () => wzCards("q_have", CQ.have.map(([v, t]) => [v, t]), CQA.have, true), "Tick what's handled. I'll skip it for now."),
    one("goal", "q_goal", "What do you want most right now?", ["Last one.", "hi"], CQ.goal.filter(([v]) => v !== "first" || !["few", "lots", "vet"].includes(CQA.gigs)).map(([v, t]) => [v, t])),
  ];
  // The last question's choices depend on the first answer, so it's worked out when it's shown.
  Q[5].body = () => wzCards("q_goal", CQ.goal.filter(([v]) => v !== "first" || CQA.gigs === "none").map(([v, t]) => [v, t]), CQA.goal || (CQA.gigs === "none" ? "first" : ""));
  Q[5].go = "Show me my plan";
  wizOpen({ id: "coach", coach: true, laterL: "Cancel", steps: Q, at() {}, later() {}, done() {
    if (CQA.gigs === "none") { CQA.how = []; CQA.kinds = []; } else if (CQA.goal === "first") CQA.goal = "more";
    const c = coach(); c.quiz = CQA; c.lvl = levelFrom(CQA.gigs); c.at = today(); save(); tab2("coach"); } });
}
