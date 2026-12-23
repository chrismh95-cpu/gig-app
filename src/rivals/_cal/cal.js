// The made-up calendar's screens (locked previews only; the events and the canned answers are in src/data/madecal.ts).
// It stands in for a linked calendar: checkCalendars() and calResume() ask mc_answer() instead of the server, and everything
// after that (the queue, gig or not, Later, Resume, step 2, the details) is the app's own code. No server, no AI.
const mc_on = () => !!PREVIEW && !!(D.cal && D.cal.made);
// The answer the server gives for a linked calendar, in the same shape.
const mc_answer = () => ({ calendars: [{ ok: true, text: mcText(mcDay(D)) }] });
// Only for the made-up people, or a copy with no gigs of its own in it: it never mixes with gigs somebody put in themselves.
const mc_may = () => !!PREVIEW && (!!SLOT || D.gigs.every(g => g.demo || g.calSrc === MC_SRC));
function mc_use() {
  if (!mc_may()) return;
  if (!mc_on()) { mcLink(D); store(JSON.stringify(D)); schedulePush(); }
  return checkCalendars(true);
}
// The button, next to picking a file, and in Settings.
const mc_btn = () => !PREVIEW ? "" : mc_may()
  ? `<button class="btn" id="mc_use" style="width:100%;margin-top:14px" onclick="mc_use()">Use the made-up calendar</button><p class="hint" style="margin:8px 4px 14px">60 made-up events: gigs, not gigs, and a few nobody could tell. It works the way your own calendar would, with the AI's answers already filled in.</p>`
  : `<p class="hint" style="margin:14px 4px">There's a made-up calendar to play with too, but only for the made-up people. It never mixes with your own gigs.</p>`;
const mc_card = () => mc_on() ? `<div class="card pad" style="margin-top:12px"><div class="t1">The made-up calendar</div><p class="hint" style="margin:4px 0 0">It's in. Reopen the list to add an event you skipped.</p><button class="btn2" id="mc_resume" style="width:100%;margin-top:10px" onclick="calResume()">Resume sorting</button></div>` : mc_btn();
// Opening the app: a linked calendar is read again, so what's still waiting on you ("Resume sorting") is back.
if (mc_on()) Promise.resolve().then(() => checkCalendars(false));
