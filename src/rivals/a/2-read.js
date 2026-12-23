// Reading a gig out of plain words: "Blue Heron this Saturday 7 to 10, $250". Rules only, no AI, nothing leaves the phone.
// Gives back only what it found: { date, start, end, loadIn, call, pay, venueId, clientId, act, place, title, said }.
const RA_MN = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec", RA_TM = "(\\d{1,2})(?::(\\d{2}))?\\s*([ap])?\\.?(?:m\\b\\.?)?";
const RA_EVENT = /\b(wedding|party|birthday|gala|reception|ceremony|festival|fest|banquet|fundraiser|concert|jam|brunch|corporate|retirement|anniversary|funeral|session|rehearsal|recital|service)\b/i;
const RA_FILL = new Set("hey hi hello yo man dude bro pal so ok okay thanks please pls just also and or but a an the i im ive we were us you u ur your youre my our can could would will do does did want wanna need needs needed looking got get have has theres there is are it its this that at on in of to for from with w by up free available around open interested play playing played cover covering sub subbing fill filling gig gigs show set sets drums drum drummer bass bassist guitar guitarist keys vocals singer sing singing band night evening afternoon morning pays pay paying paid cash money each plus tips dinner meal starts start starting downbeat doors time call load loadin about maybe probably let me know if what up whats".split(" "));
function ra_24(h, m, ap, am) { h = +h; if (h > 23 || +m > 59) return ""; if (h > 12) return String(h).padStart(2, "0") + ":" + (m || "00"); if (ap ? /p/i.test(ap) : !(am && h >= 7 && h < 12)) h = h % 12 + 12; else h = h % 12; return String(h).padStart(2, "0") + ":" + (m || "00"); }
function ra_read(text, t = today()) {
  const r = {}; let s = " " + String(text || "").replace(/[\r\n]+/g, " , ").replace(/\s+/g, " ").replace(/\bnoon\b/gi, "12pm").replace(/\bmidnight\b/gi, "12am") + " ";
  const cut = (re, fn) => { s = s.replace(re, (...m) => fn(m) === false ? m[0] : " | "); };
  const once = (k, v) => { if (r[k] == null && v) { r[k] = v; return true; } return false; }, early = /\b(brunch|lunch|breakfast|morning)\b/i.test(s);
  // The pay: "$250", "$1.5k", "250 bucks", "pays 250", "for 250".
  cut(/\$\s?(\d[\d,]*(?:\.\d{1,2})?)\s?(k\b)?/gi, m => once("pay", +m[1].replace(/,/g, "") * (m[2] ? 1000 : 1)));
  cut(/\b(\d{2,5})\s?(?:bucks|dollars|cash)\b/gi, m => once("pay", +m[1]));
  cut(/\b(?:pays?|paying|for|pay is)\s+(\d{2,5})(?![\d:]|\s*(?:am|pm|people|guests|min|hours|-|to\b))\b/gi, m => +m[1] >= 20 && once("pay", +m[1]));
  // The day.
  const day = (y, m, d) => { const x = new Date(y, m, d, 12); return x.getMonth() === m && x.getDate() === d ? iso(x) : ""; };
  const near = (m, d, y) => { if (y) return day(+y < 100 ? 2000 + +y : +y, m, d); const v = day(+t.slice(0, 4), m, d); return v && diff(v, t) < -60 ? day(+t.slice(0, 4) + 1, m, d) : v; };
  const mi = w => RA_MN.split("|").indexOf(w.slice(0, 3).toLowerCase());
  cut(new RegExp(`\\b(${RA_MN})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)(?:,?\\s+(20\\d\\d))?`, "gi"), m => once("date", near(mi(m[1]), +m[2], m[3])));
  cut(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${RA_MN})[a-z]*\\b\\.?`, "gi"), m => once("date", near(mi(m[2]), +m[1])));
  cut(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g, m => once("date", near(+m[1] - 1, +m[2], m[3])));
  cut(/\bnew year'?s eve\b|\bnye\b/gi, () => once("date", near(11, 31)));
  cut(/\b(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/gi, m => { const y = +t.slice(0, 4), mo = +t.slice(5, 7) - 1; let v = day(y, mo, +m[1]); if (!v || v < t) { const x = new Date(y, mo + 1, 1, 12); v = day(x.getFullYear(), x.getMonth(), +m[1]); } return once("date", v); });
  cut(/\b(tonight|today|tomorrow|tmrw|tomorow|yesterday|last night)\b(?:\s+(?:night|evening))?/gi, m => { const k = m[1].toLowerCase(); return once("date", addD(t, /^ton|^tod/.test(k) ? 0 : /^t/.test(k) ? 1 : -1)); });
  cut(/\b(?:on\s+)?(?:(this|next|last|coming)\s+)?(mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?\b(?!['’])\.?(?:\s+(?:night|evening|afternoon|morning))?/gi, m => {
    if (r.date) return true; const w = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"].indexOf(m[2].slice(0, 3).toLowerCase()), now = pd(t).getDay(), how = (m[1] || "").toLowerCase(); let d = (w - now + 7) % 7;
    if (how === "next" && d <= (7 - now) % 7) d += 7; if (how === "last") d -= 7; return once("date", addD(t, d));
  });
  // The times. No am or pm = evening, unless it's a brunch.
  const T = RA_TM, tm = (a, i) => ra_24(a[i], a[i + 1], a[i + 2], early);
  cut(new RegExp(`\\bload[\\s-]?in\\s*(?:is|at|@|:)?\\s*${T}(?![\\d\\w])`, "gi"), m => once("loadIn", tm(m, 1)));
  cut(new RegExp(`\\bcall(?:\\s*time)?\\s*(?:is|at|@|:)?\\s*${T}(?![\\d\\w])`, "gi"), m => once("call", tm(m, 1)));
  cut(new RegExp(`\\b(?:from\\s+|at\\s+)?${T}\\s*(?:-|–|—|to|til|till|until|’til)\\s*${T}(?![\\d\\w])`, "gi"), m => {
    if (r.start || +m[1] > 23 || +m[4] > 23) return false; const e0 = m[6] ? ra_24(m[4], m[5], m[6]) : "";
    let a = tm(m, 1); if (!m[3] && e0 && a > e0 && e0 > "05:00") a = ra_24(m[1], m[2], "a");
    let b = e0; if (!b) { const x = ra_24(m[4], m[5], "a"), y = ra_24(m[4], m[5], "p"); b = [x, y].filter(v => v > a).sort()[0] || x; }
    r.start = a; r.end = b; return !!a;
  });
  cut(new RegExp(`(?:\\b(?:at|from|starts?(?:\\s+at)?|downbeat(?:\\s+at)?)|@)\\s*${T}(?![\\d\\w]|\\s+[A-Z][a-z])`, "g"), m => +m[1] >= 1 && +m[1] <= 23 && once("start", tm(m, 1)));
  cut(/\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\b\.?/gi, m => once("start", ra_24(m[1], m[2], m[3])));
  cut(/\b(\d{1,2}):(\d{2})\b/g, m => once("start", ra_24(m[1], m[2], "", early)));
  if (!r.start) cut(/\b(\d{1,2})(?=\s*(?:$|[|,.;!?]))/g, m => +m[1] >= 1 && +m[1] <= 12 && once("start", ra_24(m[1], "", "", early)));   // "Harbor Lights party 7"
  // A round number on its own at the end of a bit is the pay: "Fri 8-11 200".
  cut(/\b(\d{2,4})(?=\s*(?:$|[|,.;!?]))/g, m => +m[1] >= 40 && +m[1] % 5 === 0 && !/^(19|20)\d\d$/.test(m[1]) && once("pay", +m[1]));
  // Who and where: yours first, then a new name.
  const own = guessGig({ title: text }); ["venueId", "clientId", "act"].forEach(k => { if (own[k]) r[k] = own[k]; });
  const words = x => x.split(/\s+/).filter(Boolean), bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  const tidy = x => { const w = words(x.replace(/[|,.;!?()]+/g, " ")); while (w.length && RA_FILL.has(bare(w[w.length - 1]))) w.pop(); while (w.length && RA_FILL.has(bare(w[0])) && !/^the$/i.test(w[0])) w.shift(); return w.length === 1 && /^the$/i.test(w[0]) ? "" : nameCase(w.join(" ")); };
  const at = /(?:\bat|@)\s+([^|,.;!?$]{2,60})/i.exec(s);
  if (at) { const p = tidy(at[1].split(/\s(?:with|w\/|for|on|from|it|we|pays?|and|if|are|can)\s/i)[0]); if (p && words(p).length <= 6) r.place = p; s = s.replace(at[0], " | "); }
  const seg = s.replace(/\b(?:with|w\/)\s[^|,.;!?]*/gi, " | ").split(/[|,.;!?]+/).map(x => x.trim()).filter(x => words(x).length && words(tidy(x)).length <= (words(x).length > 5 ? 4 : 5) && words(x).some(w => !RA_FILL.has(bare(w)) && bare(w).length > 1)).map(tidy).filter(x => x.length > 1);
  const ev = seg.find(x => RA_EVENT.test(x)); if (ev) { r.title = ev; if (!r.place && !r.venueId) { const o = seg.find(x => x !== ev && (matchIn(x, D.venues) || D.venues.some(v => x.length > 4 && plain(v.name).includes(plain(x))))); if (o) r.place = o; } } else if (seg[0] && !r.place && !r.venueId) r.place = seg[0];
  if (r.venueId) delete r.place; else if (r.place) { const like = D.venues.filter(x => r.place.length > 4 && plain(x.name).includes(plain(r.place))), v = matchIn(r.place, D.venues) || (like.length === 1 ? like[0] : null); if (v) { r.venueId = v.id; delete r.place; } }
  if (r.place && r.clientId && plain((client(r.clientId) || {}).name).includes(plain(r.place))) delete r.place;
  // What's left over once the day, the time, the place and the pay are out (often a name). "Tonight" doesn't use it; the Frankenstein does.
  const rest = seg.filter(x => x !== ev && plain(x) !== plain(r.place || "") && !(r.venueId && plain((venue(r.venueId) || {}).name).includes(plain(x)))); if (rest.length) r.other = rest;
  if (words(String(text || "")).length > 11) r.said = String(text).trim();
  return r;
}
