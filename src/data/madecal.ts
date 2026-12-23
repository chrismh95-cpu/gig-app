// The made-up calendar (locked previews only: a preview can't link a real one or use the AI). About 60 events around the day
// it was brought in, written as a real calendar file, plus the answers "the AI" gave about them, in the shape the real sorter
// keeps (D.cal.ai by kind of event, D.cal.aiGroups by group). Nobody in it is real. The screens' side is src/rivals/_cal/.
// D.cal.made = the day it was brought in. The calendar stays put after that, like a real one: opened a week later, it's the same.
import { addD, pd, today } from "../logic/dates";
import { nthWeekday, parseICS, srcOf } from "../logic/calendar";
import { normTitle } from "../logic/links";

// Which calendar a gig came from. It has no link of its own, so this is what the app makes of "no link" (srcOf(undefined)).
export const MC_SRC = srcOf(undefined);
type Ev = { uid: string; title: string; on: string; from?: string; to?: string; at?: string; rule?: string; gig: "yes" | "no" | "maybe"; why?: string; group?: string };

// The events, worked out from one day: always 27 gigs behind it and 13 on it or ahead, whatever weekday or month it is.
export function mcEvents(day: string): Ev[] {
  const A = (n: number) => addD(day, n), dow = (s: string) => pd(s).getDay();
  const before = (w: number) => { let d = A(-1); while (dow(d) !== w) d = addD(d, -1); return d; };   // the last such weekday before the day
  const sat = (n: number) => addD(A(n), 6 - dow(A(n)));                                               // the Saturday of that week
  // The third Saturday of the month, five times before the day.
  const m0 = pd(day), thirdAt = (k: number) => { const d = new Date(m0.getFullYear(), m0.getMonth() + k, 1, 12); return nthWeekday(d.getFullYear(), d.getMonth(), 6, 3) as string; };
  const lastWin = thirdAt(0) < day ? 0 : -1;
  const paddle = "The Soggy Paddle\n14 Dock St, Pine Harbor", barrel = "Crooked Barrel Winery\n900 Vine Hill Rd, Pine Harbor", chapel = "Lantern Chapel\n3 Steeple Ln, Pine Harbor";
  return [
    // 40 gigs: three that repeat (20, 7 and 8 dates) and five one-offs.
    { uid: "mc-paddle", title: "Soggy Paddle", on: addD(before(5), -91), from: "19:00", to: "22:00", at: paddle, rule: "FREQ=WEEKLY;COUNT=20", gig: "yes", why: "Weekly at a bar", group: "Soggy Paddle" },
    { uid: "mc-barrel", title: "Crooked Barrel patio set", on: thirdAt(lastWin - 4), from: "14:00", to: "17:00", at: barrel, rule: "FREQ=MONTHLY;BYDAY=3SA;COUNT=7", gig: "yes", why: "Monthly set at a winery", group: "Crooked Barrel" },
    { uid: "mc-chapel", title: "Sunday service", on: addD(before(0), -56), from: "10:00", to: "11:30", at: chapel, rule: "FREQ=WEEKLY;INTERVAL=2;COUNT=8", gig: "yes", why: "Music at a church service", group: "Lantern Chapel" },
    { uid: "mc-hollis", title: "Hollis wedding", on: sat(-52), from: "16:00", to: "21:00", at: "Stone Meadow Barn\n77 Meadow Ln, Pine Harbor", gig: "yes", why: "A wedding", group: "Hollis wedding" },
    { uid: "mc-birdie", title: "Birdie's 50th, backyard", on: sat(-24), from: "18:00", to: "20:30", gig: "yes", why: "A private party", group: "Birdie's 50th" },
    { uid: "mc-lake", title: "Lake Days Festival, side stage", on: sat(-101), from: "13:00", to: "14:00", at: "Harbor Green\nFront St, Pine Harbor", gig: "yes", why: "A festival slot", group: "Lake Days" },
    { uid: "mc-toy", title: "Toy drive show", on: sat(12), from: "15:00", to: "17:00", at: "Pine Harbor Grange\n8 Mill Rd, Pine Harbor", gig: "yes", why: "A show with a set time", group: "Toy drive" },
    { uid: "mc-fenn", title: "Fenn wedding, ceremony", on: sat(41), from: "15:30", to: "17:00", at: "The Glass Boathouse\n2 Pier Rd, Pine Harbor", gig: "yes", why: "A wedding", group: "Fenn wedding" },
    // Six it couldn't call (five kinds).
    { uid: "mc-inn1", title: "Pinecone Inn", on: A(-40), from: "18:00", to: "20:00", gig: "maybe", why: "Only a place name", group: "Pinecone Inn" },
    { uid: "mc-inn2", title: "Pinecone Inn", on: A(16), from: "18:00", to: "20:00", gig: "maybe", why: "Only a place name", group: "Pinecone Inn" },
    { uid: "mc-hold", title: "Hold: Saturday?", on: sat(19), from: "19:00", to: "22:00", gig: "maybe", why: "A hold, but for what?", group: "Hold" },
    { uid: "mc-jam", title: "Jam night at Leo's", on: A(-12), from: "20:00", to: "23:00", gig: "maybe", why: "Could be paid, could be for fun", group: "Jam night" },
    { uid: "mc-sam", title: "Play for Sam?", on: A(9), from: "17:00", to: "18:00", gig: "maybe", why: "Doesn't say what it is", group: "Sam" },
    { uid: "mc-load", title: "Load in 4pm", on: A(-62), from: "16:00", to: "17:00", gig: "maybe", why: "No gig named next to it", group: "Load in" },
    // Fourteen that aren't gigs.
    { uid: "mc-reh", title: "Rehearsal", on: addD(before(2), -7), from: "18:30", to: "20:30", at: "Leo's garage", rule: "FREQ=WEEKLY;COUNT=4", gig: "no", why: "A rehearsal" },
    { uid: "mc-mom", title: "Dinner with Mom", on: addD(before(4), -28), from: "18:00", to: "19:30", rule: "FREQ=WEEKLY;INTERVAL=2;COUNT=4", gig: "no", why: "A family dinner" },
    { uid: "mc-den1", title: "Dentist", on: A(-33), from: "09:00", to: "10:00", gig: "no", why: "An appointment" },
    { uid: "mc-den2", title: "Dentist", on: A(27), from: "09:00", to: "10:00", gig: "no", why: "An appointment" },
    { uid: "mc-rosa", title: "Rosa's birthday", on: A(13), gig: "no", why: "A birthday, all day" },
    { uid: "mc-oil", title: "Oil change", on: A(-9), from: "11:00", to: "11:45", gig: "no", why: "An errand" },
    { uid: "mc-hair", title: "Haircut", on: A(6), from: "13:00", to: "13:30", gig: "no", why: "An appointment" },
    { uid: "mc-movie", title: "Movie night", on: A(-17), from: "19:30", to: "22:00", gig: "no", why: "Not work" },
  ];
}
// The same as a calendar file, the way a linked calendar arrives.
export function mcText(day: string) {
  const s = (d: string, t: string) => `${d.replace(/-/g, "")}T${t.replace(":", "")}00`, x = (v: string) => v.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", ...mcEvents(day).flatMap(e => ["BEGIN:VEVENT", "UID:" + e.uid, "SUMMARY:" + x(e.title),
    ...(e.from ? ["DTSTART:" + s(e.on, e.from), "DTEND:" + s(e.on, e.to as string)] : ["DTSTART;VALUE=DATE:" + e.on.replace(/-/g, "")]),
    ...(e.at ? ["LOCATION:" + x(e.at)] : []), ...(e.rule ? ["RRULE:" + e.rule] : []), "END:VEVENT"]), "END:VCALENDAR"].join("\r\n");
}
// What the AI would have said, kept the way aiSort() keeps it: one answer per kind of event, and a guess per group of gigs.
export function mcAnswers(day: string) {
  const ai: Record<string, any> = {}, aiGroups: Record<string, any> = {};
  mcEvents(day).forEach(e => {
    ai[normTitle(e.title) + "|" + (e.at || "").split("\n")[0].toLowerCase()] = { gig: e.gig, sure: e.gig !== "maybe", why: e.why || "", group: e.gig === "no" ? "" : e.group || "" };
    if (e.gig !== "no" && e.group) aiGroups[e.group] = { client: "", venue: (e.at || "").split("\n")[0], band: "", pay: 0, note: "" };
  });
  // The three regulars book you themselves, so the place is also the client.
  ["Soggy Paddle", "Crooked Barrel", "Lantern Chapel"].forEach(k => aiGroups[k].client = aiGroups[k].venue);
  return { ai, aiGroups };
}
export const mcDay = (d: any): string => { const m = d && d.cal && d.cal.made; return typeof m === "string" && /^\d{4}-\d\d-\d\d$/.test(m) ? m : today(); };
// Bringing it in: the calendar is "linked" and the answers are there. The app's own calendar code does the rest.
export function mcLink(d: any, day = today()) { const a = mcAnswers(day); d.cal.made = day; d.cal.ai = { ...(d.cal.ai || {}), ...a.ai }; d.cal.aiGroups = { ...(d.cal.aiGroups || {}), ...a.aiGroups }; return d; }
export const mcParsed = (day: string) => { const evs: any[] = parseICS(mcText(day)); evs.forEach(e => e.src = MC_SRC); return evs; };
