// Calendar: reading .ics files (repeats, moved and deleted dates) and matching events to gigs.
import { D, venue } from "./state";
import { addD, diff, iso, pd, today } from "./dates";
import { normTitle } from "./links";

export const icsVal = v => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
export function icsDT(v) {
  const m = String(v).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{0,2}(Z)?)?/); if (!m) return null;
  if (!m[4]) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: "" };
  if (m[6]) { const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])); return { date: iso(d), time: String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") }; }
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}` };
}
export const DAYS2 = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
export function nthWeekday(y, mo, dw, nth) {
  if (nth > 0) { const f = new Date(y, mo, 1, 12), r = new Date(y, mo, 1 + ((dw - f.getDay() + 7) % 7) + (nth - 1) * 7, 12); return r.getMonth() === f.getMonth() ? iso(r) : null; }
  // From the end of the month: -1 = the last one, -2 = the one before it.
  const l = new Date(y, mo + 1, 0, 12), r = new Date(y, mo, l.getDate() - ((l.getDay() - dw + 7) % 7) + ((nth || -1) + 1) * 7, 12); return r.getMonth() === mo ? iso(r) : null;
}
export function expandRule(start, r, to) {
  const out = [], iv = +(r.INTERVAL || 1), until = r.UNTIL ? icsDT(r.UNTIL).date : "9999-12-31", count = r.COUNT ? +r.COUNT : 1e9;
  let n = 0, guard = 0;
  const push = x => { if (x && x >= start && x <= until && n < count) { n++; out.push(x); } };
  if (r.FREQ === "WEEKLY" && r.BYDAY) {
    const days = r.BYDAY.split(",").map(x => DAYS2.indexOf(x.slice(-2))).sort();
    for (let wk = addD(start, -pd(start).getDay()); wk <= to && wk <= until && n < count && guard++ < 1500; wk = addD(wk, 7 * iv)) days.forEach(dw => push(addD(wk, dw)));
    return out;
  }
  if (r.FREQ === "MONTHLY") {
    // Every day the rule names counts: "the 1st and the 15th" (BYMONTHDAY=1,15), "1st and 3rd Friday" (BYDAY=1FR,3FR),
    // "the last weekday" (BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1). A month that doesn't have the day (a 5th Friday, the 31st) is skipped.
    const s0 = pd(start), nums = v => String(v || "").split(",").map(Number).filter(x => x && !isNaN(x)), pos = nums(r.BYSETPOS), mdays = nums(r.BYMONTHDAY);
    for (let k = 0; guard++ < 600; k++) {
      const first = new Date(s0.getFullYear(), s0.getMonth() + k * iv, 1, 12); if (iso(first) > to || iso(first) > until || n >= count) break;
      const y = first.getFullYear(), mo = first.getMonth(), last = new Date(y, mo + 1, 0, 12).getDate(), day = d => d >= 1 && d <= last ? iso(new Date(y, mo, d, 12)) : null;
      let days = [];
      if (mdays.length) days = mdays.map(d => day(d < 0 ? last + 1 + d : d));
      else if (r.BYDAY) String(r.BYDAY).split(",").forEach(tok => {
        const m = tok.trim().match(/^([+-]?\d)?([A-Z]{2})$/), dw = m ? DAYS2.indexOf(m[2]) : -1; if (dw < 0) return;
        if (m[1]) days.push(nthWeekday(y, mo, dw, +m[1]));
        else for (let d = 1; d <= last; d++) if (new Date(y, mo, d, 12).getDay() === dw) days.push(day(d));   // every one in the month (BYSETPOS then picks)
      });
      else days = [day(s0.getDate())];
      days = [...new Set(days.filter(Boolean))].sort();
      if (pos.length) days = [...new Set(pos.map(p => days[p > 0 ? p - 1 : days.length + p]).filter(Boolean))].sort();
      days.forEach(push);
    }
    return out;
  }
  // "Every day, but only Fridays and Saturdays" (FREQ=DAILY;BYDAY=FR,SA).
  const only = r.FREQ === "DAILY" && r.BYDAY ? String(r.BYDAY).split(",").map(x => DAYS2.indexOf(x.trim().slice(-2))) : null;
  for (let d = start; d <= to && d <= until && n < count && guard++ < 1500;) {
    if (!only || only.includes(pd(d).getDay())) push(d);
    if (r.FREQ === "DAILY") d = addD(d, iv); else if (r.FREQ === "WEEKLY") d = addD(d, 7 * iv);
    else if (r.FREQ === "YEARLY") { const x = pd(d); d = iso(new Date(x.getFullYear() + iv, x.getMonth(), x.getDate(), 12)); } else break;
  }
  return out;
}
export function parseICS(text) {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n"), evs = [];
  let cur = null, depth = 0;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { cur = { ex: [] }; depth = 0; continue; }
    if (line === "END:VEVENT") { if (cur && cur.start) evs.push(cur); cur = null; continue; }
    if (!cur) continue;
    if (/^BEGIN:/.test(line)) { depth++; continue; } if (/^END:/.test(line)) { depth--; continue; } if (depth) continue;
    const i = line.indexOf(":"); if (i < 0) continue;
    const name = line.slice(0, i).split(";")[0].toUpperCase(), v = line.slice(i + 1);
    if (name === "UID") cur.uid = v; else if (name === "SUMMARY") cur.title = icsVal(v); else if (name === "LOCATION") cur.location = icsVal(v);
    else if (name === "DESCRIPTION") cur.desc = icsVal(v); else if (name === "DTSTART") cur.start = icsDT(v); else if (name === "DTEND") cur.end = icsDT(v);
    else if (name === "RRULE") cur.rrule = Object.fromEntries(v.split(";").map(x => x.split("=")));
    else if (name === "EXDATE") v.split(",").forEach(x => { const d = icsDT(x); if (d) cur.ex.push(d.date); });
    else if (name === "RECURRENCE-ID") cur.recur = icsDT(v); else if (name === "STATUS") cur.status = v.trim();
  }
  const to = addD(today(), 400), moved = new Set(evs.filter(e => e.recur).map(e => e.uid + "|" + e.recur.date)), out = [];
  for (const e of evs) {
    if (e.status === "CANCELLED") continue;
    if (/@gig-app$/.test(e.uid || "")) continue; // this app's own feed: never import our gigs back
    const dates = e.rrule && !e.recur ? expandRule(e.start.date, e.rrule, to).filter(d => !e.ex.includes(d) && !moved.has(e.uid + "|" + d)) : [e.start.date];
    dates.forEach(d => out.push({ key: (e.uid || e.title) + "|" + d, uid: e.uid || e.title, ...(e.rrule && !e.recur ? { rec: true } : {}), title: (e.title || "Untitled").trim(), date: d, start: e.start.time, end: e.end && e.end.time !== e.start.time ? e.end.time : "", location: (e.location || "").trim(), desc: (e.desc || "").trim() }));
  }
  return out.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}
export const guessPay = e => { const m = (e.title + " " + e.desc).match(/\$\s?(\d[\d,]*(?:\.\d{1,2})?)/); return m ? +m[1].replace(/,/g, "") : 0; };
export function splitLocation(loc) {
  const parts = loc.split("\n").map(x => x.trim()).filter(Boolean);
  if (parts.length > 1) return { name: parts[0], address: parts.slice(1).join(", ") };
  if (/^\d/.test(loc)) return { name: loc.split(",")[0], address: loc };
  return { name: loc.split(",")[0].trim(), address: loc.includes(",") ? loc : "" };
}
export const mins = t => t ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : 0;
export const groupKey = g => (g.venueId || "") + "|" + normTitle(g.title);
// Ties calendar events to gigs already in the app, so nothing is added twice. Returns how many gigs it changed.
export function reconcile(evs) {
  let n = 0;
  const cur = new Set(evs.map(e => e.key)), have = new Set(D.gigs.map(g => g.calKey).filter(Boolean));
  for (const e of evs) {
    if (have.has(e.key)) continue;
    // 1. A gig you typed in yourself, same day and same start time or same place: link it.
    const L = e.location ? splitLocation(e.location).name.toLowerCase() : "";
    let g = D.gigs.find(x => !x.calKey && x.date === e.date && ((e.start && x.start === e.start) || (L && venue(x.venueId) && venue(x.venueId).name.toLowerCase() === L)));
    // 2. An event you moved to another day in your calendar: move the gig instead of adding a second one.
    if (!g) {
      g = D.gigs.filter(x => x.calKey && x.calKey.slice(0, x.calKey.lastIndexOf("|")) === e.uid && !cur.has(x.calKey))
        .sort((a, b) => Math.abs(diff(a.date, e.date)) - Math.abs(diff(b.date, e.date)))[0];
      if (g) { g.date = e.date; if (e.start) { g.start = e.start; g.end = e.end; } }
    }
    if (g) { g.calKey = e.key; if (!g.calSrc || g.calSrc === "file") g.calSrc = e.src || "file"; have.add(e.key); n++; }
  }
  // Your calendar is the boss of dates and times: if you change a time there, the gig follows.
  const byKey = new Map<string, any>(evs.map(e => [e.key, e]));
  D.gigs.forEach(g => { const e = g.calKey && byKey.get(g.calKey); if (e && e.start && (g.start !== e.start || (g.end || "") !== (e.end || ""))) { g.start = e.start; g.end = e.end; n++; } });
  return n;
}
export const srcOf = u => { let h = 0; for (const ch of String(u)) h = (h * 31 + ch.charCodeAt(0)) | 0; return "c" + (h >>> 0).toString(36); };
