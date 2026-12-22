// Picky, the helper: a tortoiseshell guitar pick with opinions. Shows up in the wizards, on empty screens and on tips.
// Never blocks anything, never uses the AI: every line is written ahead of time. Settings › Picky turns the tips off for good.
// The shell is drawn once (a hidden symbol) and reused; the face depends on the mood.
document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="pkg" cx=".36" cy=".24" r=".95"><stop offset="0" stop-color="#F6B24A"/><stop offset=".45" stop-color="#D5761C"/><stop offset="1" stop-color="#7A3510"/></radialGradient></defs>
<symbol id="pkshell" viewBox="0 0 100 108"><path d="M50 105C41 105 7 54 5 29 4 12 24 4 50 4s46 8 45 25C93 54 59 105 50 105Z" fill="url(#pkg)"/><g fill="#4A1F0A" opacity=".5"><path d="M14 22c5-8 15-11 19-8s-3 9-9 11-13 3-10-3Z"/><path d="M70 12c8 0 17 5 17 11s-9 3-14-1-9-9-3-10Z"/><path d="M19 52c6 0 9 7 13 13s3 11-1 9-15-22-12-22Z"/><path d="M78 53c3 3-5 15-9 19s-7 1-5-5 10-17 14-14Z"/><path d="M46 84c4-2 9 0 9 5s-3 9-5 9-8-12-4-14Z"/></g><path d="M20 15c8-5 20-7 31-7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/></symbol></svg>`);
const PK_FACE = {
  hi: { p: [0, 1], brow: "M27 24q8-6 16-2M57 22q8-4 16 2", mouth: '<path d="M39 60q11 10 22 0" fill="none" stroke="#2A1206" stroke-width="4" stroke-linecap="round"/>' },
  think: { p: [3, -4], brow: "M27 21q8-3 16 0M57 17q8-6 16-1", mouth: '<path d="M43 63q8-4 15 0" fill="none" stroke="#2A1206" stroke-width="4" stroke-linecap="round"/>' },
  yay: { p: [0, 0], brow: "M27 19q8-7 16-2M57 17q8-5 16 2", mouth: '<path d="M37 57h26q-2 17-13 17T37 57Z" fill="#2A1206"/><path d="M43 69q7-5 14 0-3 4-7 4t-7-4Z" fill="#E5342B"/>' },
  smirk: { p: [4, 0], brow: "M27 25h16M57 18q8-6 16 0", mouth: '<path d="M41 63q12 5 21-6" fill="none" stroke="#2A1206" stroke-width="4" stroke-linecap="round"/>' },
};
function picky(mood = "hi", size = 64) {
  const f = PK_FACE[mood] || PK_FACE.hi, [x, y] = f.p, eye = cx => `<ellipse cx="${cx}" cy="40" rx="10" ry="12" fill="#fff"/><circle cx="${cx + x}" cy="${41 + y}" r="5.4" fill="#17171C"/><circle cx="${cx + x + 2}" cy="${39 + y}" r="1.8" fill="#fff"/>`;
  return `<svg class="pk" width="${size}" height="${Math.round(size * 1.08)}" viewBox="0 0 100 108" aria-hidden="true"><use href="#pkshell"/>${eye(35)}${eye(65)}<path d="${f.brow}" fill="none" stroke="#2A1206" stroke-width="4" stroke-linecap="round"/>${f.mouth}</svg>`;
}
// Picky with a speech bubble. html is ours (never typed by the user unless it went through esc()).
const pickySays = (html, mood = "hi", id = "") => `<div class="pks"${id ? ` id="${id}"` : ""}>${picky(mood, 62)}<div class="pkb">${html}</div></div>`;
