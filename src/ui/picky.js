// Picky, the helper: a matte green .88 guitar pick with opinions. Shows up in the wizards, on empty screens and on tips.
// Never blocks anything, never uses the AI: every line is written ahead of time. Settings › Picky turns the tips off for good.
// The shell is drawn once (a hidden symbol) and reused; the face depends on the mood.
document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="pkg" cx=".4" cy=".25" r=".95"><stop offset="0" stop-color="#3FB56C"/><stop offset=".55" stop-color="#23924F"/><stop offset="1" stop-color="#166B38"/></radialGradient></defs>
<symbol id="pkshell" viewBox="0 0 100 108"><path d="M50 105C41 105 7 54 5 29 4 12 24 4 50 4s46 8 45 25C93 54 59 105 50 105Z" fill="url(#pkg)"/><text x="50" y="92" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="12" font-weight="700" fill="#0B3F20" opacity=".85">.88</text></symbol></svg>`);
const PK_FACE = {
  hi: { p: [0, 1], brow: "M27 24q8-6 16-2M57 22q8-4 16 2", mouth: '<path d="M39 60q11 10 22 0" fill="none" stroke="#0A2E18" stroke-width="4" stroke-linecap="round"/>' },
  think: { p: [3, -4], brow: "M27 21q8-3 16 0M57 17q8-6 16-1", mouth: '<path d="M43 63q8-4 15 0" fill="none" stroke="#0A2E18" stroke-width="4" stroke-linecap="round"/>' },
  yay: { p: [0, 0], brow: "M27 19q8-7 16-2M57 17q8-5 16 2", mouth: '<path d="M37 57h26q-2 17-13 17T37 57Z" fill="#0A2E18"/><path d="M43 69q7-5 14 0-3 4-7 4t-7-4Z" fill="#E5342B"/>' },
  smirk: { p: [4, 0], brow: "M27 25h16M57 18q8-6 16 0", mouth: '<path d="M41 63q12 5 21-6" fill="none" stroke="#0A2E18" stroke-width="4" stroke-linecap="round"/>' },
};
function picky(mood = "hi", size = 64) {
  const f = PK_FACE[mood] || PK_FACE.hi, [x, y] = f.p, eye = cx => `<ellipse cx="${cx}" cy="40" rx="10" ry="12" fill="#fff"/><circle cx="${cx + x}" cy="${41 + y}" r="5.4" fill="#17171C"/><circle cx="${cx + x + 2}" cy="${39 + y}" r="1.8" fill="#fff"/>`;
  return `<svg class="pk" width="${size}" height="${Math.round(size * 1.08)}" viewBox="0 0 100 108" aria-hidden="true"><use href="#pkshell"/>${eye(35)}${eye(65)}<path d="${f.brow}" fill="none" stroke="#0A2E18" stroke-width="4" stroke-linecap="round"/>${f.mouth}</svg>`;
}
// Picky with a speech bubble. html is ours (never typed by the user unless it went through esc()).
const pickySays = (html, mood = "hi", id = "") => `<div class="pks"${id ? ` id="${id}"` : ""}>${picky(mood, 62)}<div class="pkb">${html}</div></div>`;
