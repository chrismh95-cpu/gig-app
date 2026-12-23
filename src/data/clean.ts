// Tidies the building-block values of loaded data (a saved copy, a backup file, the online copy): ids are plain
// letters, digits, - and _ ; dates, times and counts hold only the characters those can have. Everything the app makes
// already looks like that, so this changes nothing in real data. Names and notes are never touched.
const OK_ID = /^[\w-]{1,80}$/;
const LISTS = ["gigs", "clients", "venues", "musicians", "bands", "links", "templates", "templatesOld", "expenses", "gear", "campaigns", "flyers"];
// Fields that point at something by its id.
const isRef = (k: string) => /^(id|act|who|lastAct)$/.test(k) || /[a-z]Id$/.test(k);
const isRefs = (k: string) => k === "members" || k === "ids" || /[a-z]Ids$/.test(k);
const plainOnly = (v: any, bad: RegExp) => {
  if (typeof v !== "string" || v.search(bad) < 0) return v;
  const at = v.match(/^(\d{4}-\d\d-\d\d|\d\d?:\d\d)/); return at ? at[1] : v.replace(bad, "");   // a real date or time at the front is kept
};

export function cleanData(d: any) {
  if (!d || typeof d !== "object") return d;
  const map = new Map<string, string>(); let n = 0;
  const fix = (v: any) => { if (v === "" || v == null || typeof v === "number") return v; const s = String(v); if (OK_ID.test(s)) return v; if (!map.has(s)) map.set(s, `x${++n}_` + s.replace(/[^\w-]/g, "").slice(0, 24)); return map.get(s); };
  const walk = (o: any) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(walk);
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (isRefs(k) && Array.isArray(v)) o[k] = v.map(fix);
      else if (isRef(k) && (typeof v !== "object" || v === null)) o[k] = fix(v);
      // A split by percent is { who's id: percent }.
      else if (k === "rest" && v && typeof v === "object") o[k] = Object.fromEntries(Object.entries(v).map(([w, p]) => [fix(w), p]));
      else walk(v);
    }
  };
  LISTS.forEach(k => walk(d[k])); if (d.cal) d.cal.lastAct = fix(d.cal.lastAct); if (d.setup) walk(d.setup.made);
  const when = /[^\d:T.\-Z]/g, count = /[^\d.,\-]/g;
  const tidy = (o: any, ks: string[], bad: RegExp) => { if (o) ks.forEach(k => { if (k in o) o[k] = plainOnly(o[k], bad); }); };
  const times = ["date", "start", "end", "loadIn", "call"];
  (d.gigs || []).forEach((g: any) => {
    tidy(g, times, when); tidy(g, ["no", "terms", "extra", "pool", "poolN", "tips", "pay"], count);
    (g.payments || []).forEach((p: any) => { tidy(p, ["date"], when); tidy(p, ["amount"], count); });
    (g.payouts || []).forEach((p: any) => tidy(p, ["amount", "pct"], count));
    if (g.trip) tidy(g.trip, ["miles", "fare"], count);
    if (g.invoice) { tidy(g.invoice, ["sentAt"], when); tidy(g.invoice, ["number", "terms"], count); }
  });
  (d.expenses || []).forEach((x: any) => { tidy(x, ["date"], when); tidy(x, ["amount"], count); }); (d.gear || []).forEach((x: any) => { tidy(x, ["date"], when); tidy(x, ["price"], count); });
  (d.campaigns || []).forEach((x: any) => { tidy(x, ["at"], when); tidy(x, ["days", "month"], count); }); (d.clients || []).forEach((c: any) => tidy(c, ["reached"], when));
  (d.links || []).forEach((l: any) => { tidy(l.d, times.slice(1), when); tidy(l.d, ["pay", "terms"], count); });
  return d;
}
