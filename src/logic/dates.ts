// Dates are plain "2026-12-22" text everywhere in the app. These helpers read, shift and print them.
export const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export const pd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const today = () => iso(new Date());
export const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a, b) => Math.round((+pd(a) - +pd(b)) / 864e5);
export const fdate = s => { const d = pd(s); return DOW[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate(); };
export const fshort = s => { const d = pd(s); return MON[d.getMonth()] + " " + d.getDate(); };
export function ftime(t) { if (!t) return ""; let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return h + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap; }
export const money = n => { n = +n || 0; return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
export const initials = (n, max = 2) => String(n || "?").replace(/^the\s+/i, "").replace(/&/g, " ").split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w[0] || "")).slice(0, max).map(w => w[0].toUpperCase()).join("") || "?";
export const relDays = s => { const n = diff(s, today()); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : n > 0 ? "In " + n + " days" : -n + " days ago"; };
