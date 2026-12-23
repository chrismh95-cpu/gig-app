// The question-by-question engine: the startup wizard (screens/setup) and Coach's questions (screens/coach) both run on it.
// Full screen, one question at a time, one big button. Each answer is kept the moment you tap Next, so closing the app
// half way loses nothing. No AI anywhere in here.
// A wizard: { id, steps, at(id) (remember the place), later() (closed early), done() }.
// A step: { id, title, sub?, say ([words, mood]), body() → html, when() → false = skipped, has() → anything filled in?,
//   next() → keeps the answers; return a sentence to stay on the step (Picky says it), go? (the button's words), after?() }.
let WZ = null;
const wizSteps = () => WZ.def.steps.filter(s => !s.when || s.when());
const wizStep = () => WZ.def.steps.find(s => s.id === WZ.id);
function wizOpen(def, at) {
  wizClose();
  const el = document.createElement("div"); el.id = "wiz"; el.className = "wiz"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "wz_t");
  document.body.appendChild(el); document.documentElement.classList.add("wizon");
  ["app", "tabs"].forEach(i => document.getElementById(i).inert = true);
  el.addEventListener("touchmove", stayPut, { passive: false });
  el.addEventListener("input", wizFoot); el.addEventListener("change", wizFoot);
  WZ = { def, id: null };
  const l = wizSteps(); wizGo((l.find(s => s.id === at) || l[0]).id);
}
function wizClose() {
  const el = $("#wiz"); if (el) el.remove(); WZ = null; document.documentElement.classList.remove("wizon");
  ["app", "tabs"].forEach(i => document.getElementById(i).inert = false);
}
function wizGo(id, back) {
  const l = wizSteps(), i = l.findIndex(s => s.id === id), s = l[i]; WZ.id = id; WZ.def.at(id);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  $("#wiz").innerHTML = `<div class="wz-top"><button class="back" onclick="wizBack()" style="${i ? "" : "visibility:hidden"}">${ICON.back} Back</button><progress max="${l.length - 1}" value="${i}" aria-label="Question ${i + 1} of ${l.length}"></progress><button class="back" onclick="wizLater()">${WZ.def.laterL || "Later"}</button></div>
    <div class="wz-body${WZ.seen ? (back ? " bk" : " fw") : ""}" id="wz_body">${pickySays(s.say[0], s.say[1], "wz_say")}<h1 id="wz_t" tabindex="-1">${s.title}</h1>${s.sub ? `<p class="wz-sub">${s.sub}</p>` : ""}${s.body()}</div>
    <div class="wz-foot"><button class="btn" id="wz_next" onclick="wizNext()"></button></div>`;
  WZ.seen = true; $("#wz_say").setAttribute("aria-live", "polite"); wizFoot(); if (s.after) s.after(); $("#wz_t").focus({ preventScroll: true });
}
// The one button: "Skip for now" while a step you can skip is empty, "Next" once there's something in it.
function wizFoot() { const b = $("#wz_next"), s = WZ && wizStep(); if (b && s) b.textContent = s.go || (s.has && !s.has() ? "Skip for now" : "Next"); }
function wizNext() {
  const s = wizStep(), no = s.next ? s.next() : ""; if (no) return wizSay(no, "think");
  const l = wizSteps(), i = l.findIndex(x => x.id === s.id); if (i + 1 < l.length) return wizGo(l[i + 1].id);
  const d = WZ.def; wizClose(); d.done();
}
function wizBack() { const s = wizStep(); if (s.next) s.next(); const l = wizSteps(), i = l.findIndex(x => x.id === s.id); if (i > 0) wizGo(l[i - 1].id, true); }
function wizLater() { const s = wizStep(), d = WZ.def; if (s.next) s.next(); wizClose(); d.later(); }
// Picky changes the line in place. The bubble keeps room for three lines, so nothing under your finger moves.
function wizSay(html, mood = "hi") { const e = $("#wz_say"); if (!e) return; e.innerHTML = picky(mood, 62) + `<div class="pkb">${html}</div>`; e.classList.remove("hop"); void e.offsetWidth; e.classList.add("hop"); $("#wz_body").scrollTo({ top: 0, behavior: "smooth" }); }

// Answers as big cards. one = pick one, many = tick all that apply. opts: [value, title, line under it, what Picky says to it].
let WZR = {};
function wzCards(name, opts, cur, many) {
  WZR = Object.fromEntries(opts.filter(o => o[3]).map(o => [name + o[0], o[3]])); const on = many ? cur || [] : [cur];
  return `<fieldset class="opts"><legend class="vh">${many ? "Tick all that apply" : "Pick one"}</legend>${opts.map(([v, t, s]) => `<label class="opt"><input type="${many ? "checkbox" : "radio"}" name="${name}" value="${esc(v)}"${on.includes(v) ? " checked" : ""} onchange="wzReact(this)"><span class="grow"><span class="t1">${t}</span>${s ? `<span class="t2">${s}</span>` : ""}</span></label>`).join("")}</fieldset>`;
}
// Many short answers (gig kinds, instruments): chips that wrap.
const wzChips = (name, opts, cur) => `<fieldset class="opts ochips"><legend class="vh">Tick all that apply</legend>${opts.map(v => `<label class="ochip"><input type="checkbox" name="${name}" value="${esc(v)}"${(cur || []).includes(v) ? " checked" : ""}><span>${esc(v)}</span></label>`).join("")}</fieldset>`;
function wzReact(i) { const r = i.checked && WZR[i.name + i.value]; if (r) wizSay(r[0], r[1]); }
const wzVal = name => (document.querySelector(`#wiz input[name="${name}"]:checked`) || {}).value || "";
const wzVals = name => [...document.querySelectorAll(`#wiz input[name="${name}"]:checked`)].map(i => i.value);

// Quick add: type a name, tap Add (or Return), type the next. "Corner Tap, Harbor Lights" adds both.
// The button under the box says what it adds.
const qBox = (id, ph, fn, label, btn) => `<div class="qadd tall"><input id="${id}" class="in" data-name autocapitalize="words" autocomplete="off" autocorrect="off" enterkeyhint="done" placeholder="${esc(ph)}" aria-label="${esc(label)}" onkeydown="if(event.key==='Enter'&&!event.isComposing){event.preventDefault();${fn}()}"><button type="button" class="btn2" onclick="${fn}()">+ ${btn}</button></div>`;
const qRead = id => { const v = val(id), e = document.getElementById(id); if (e) e.value = ""; return v.split(/[,\n]+/).map(x => nameCase(x.trim())).filter(Boolean); };
const qRow = (title, sub, rm) => `<div class="row"><div class="grow"><div class="t1 ell">${esc(title)}</div>${sub ? `<div class="t2 ell">${sub}</div>` : ""}</div>${rm ? `<button type="button" class="lnk danger" style="padding:12px 0 12px 12px" onclick="${rm}" aria-label="Remove ${esc(title)}">Remove</button>` : ""}</div>`;
