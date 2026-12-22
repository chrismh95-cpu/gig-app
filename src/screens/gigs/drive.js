// Drive time to the gig (OpenStreetMap: free, no traffic).
const driveBusy = {};
async function geocode(q) {
  D.geo = D.geo || {};
  if (D.geo[q]) return D.geo[q];
  const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q));
  const j = await r.json(); if (!j[0]) throw new Error("not found");
  return (D.geo[q] = [+j[0].lat, +j[0].lon]);
}
// quiet = keep the answer without redrawing the screen (a gig page can be mid-swipe); it shows the next time the page draws.
function driveFor(to, quiet) {
  const from = D.settings.home; D.drive = D.drive || {};
  const k = from + "|" + to; let hit = D.drive[k];
  if (hit && hit.err && Date.now() - hit.at > 36e5) { delete D.drive[k]; hit = null; }
  if (hit) return hit;
  if (!driveBusy[k]) {
    driveBusy[k] = 1;
    (async () => {
      try {
        const a = await geocode(from), b = await geocode(to);
        const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=false`);
        const j = await r.json(); D.drive[k] = { min: Math.round(j.routes[0].duration / 60) };
      } catch (e) { D.drive[k] = { err: 1, at: Date.now() }; }
      delete driveBusy[k]; if (quiet) { store(JSON.stringify(D)); schedulePush(); } else save();
    })();
  }
  return { busy: 1 };
}
// Drive minutes one way if we already know them (never starts a lookup: fine for adding up many gigs).
const driveKnown = g => { const to = addressOf(g), h = D.settings.home, d = to && h && (D.drive || {})[h + "|" + to]; return d && d.min != null ? d.min : null; };
const fmtMin = m => m < 60 ? m + " min" : Math.floor(m / 60) + " hr" + (m % 60 ? " " + (m % 60) + "m" : "");
const minus = (t, m) => { const [h, mm] = t.split(":").map(Number); let x = h * 60 + mm - m; x = (x + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); };
function driveStat(g) {
  const to = addressOf(g), s = D.settings; if (!to) return "";
  if (!s.home) return `<button class="stat" style="text-align:left" onclick="markOrigin();tab2('profile')"><div class="k">Drive</div><div class="v" style="font-size:15px">Add home</div><div class="s">in Profile</div></button>`;
  const d = driveFor(to), href = `https://maps.apple.com/?saddr=${encodeURIComponent(s.home)}&daddr=${encodeURIComponent(to)}&dirflg=d`;
  const v = d.min != null ? fmtMin(d.min) : d.busy ? "…" : "Maps ›";
  const leave = d.min != null && (g.loadIn || g.start) ? `<div class="s">leave by ${ftime(minus(g.loadIn || g.start, d.min + 10))}</div>` : "";
  return `<a class="stat" style="text-decoration:none;color:inherit" href="${href}" target="_blank" rel="noopener"><div class="k">Drive</div><div class="v num" style="font-size:18px">${v}</div>${leave}</a>`;
}
