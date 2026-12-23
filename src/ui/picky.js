// Picky, the helper: a matte green guitar pick (the standard Tortex shape) with opinions. Shows up in the wizards, on empty screens
// and on tips. As Coach he wears a cap and a whistle and carries a clipboard (coach = true).
// Never blocks anything, never uses the AI: every line is written ahead of time. Settings › Picky turns the tips off for good.
// The shell and the outfit are drawn once (hidden symbols) and reused; the face depends on the mood.
document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="pkg" cx=".4" cy=".25" r=".95"><stop offset="0" stop-color="#3FB56C"/><stop offset=".55" stop-color="#23924F"/><stop offset="1" stop-color="#166B38"/></radialGradient></defs>
<symbol id="pkshell" viewBox="0 0 100 108"><path d="M50 3C66 3 79 5 87 9C95 13 97.5 21 95 32C90 54 76 80 62 98C55 107 45 107 38 98C24 80 10 54 5 32C2.5 21 5 13 13 9C21 5 34 3 50 3Z" fill="url(#pkg)"/></symbol>
<symbol id="pkcap" viewBox="-20 -32 140 142"><g transform="translate(0 -4)"><path d="M13 13C12-14 28-25 50-25S88-14 87 13Z" fill="#24365E"/><path d="M50-25C40-16 36-2 36 10M50-25C60-16 64-2 64 10" fill="none" stroke="#16233F" stroke-width="1.6"/><circle cx="50" cy="-25" r="3" fill="#16233F"/><path d="M8 14C22 4 78 4 92 14C94 19 90 21 85 19C64 13 36 13 15 19C10 21 6 19 8 14Z" fill="#16233F"/><path d="M45.5 3V-13H51.500a5 5 0 0 1 0 10H45.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/></g></symbol>
<symbol id="pkgear" viewBox="-20 -32 140 142"><path d="M18 62C26 77 40 82 47 85M82 62C74 77 60 82 53 85" fill="none" stroke="#F4F4F6" stroke-width="2.6" stroke-linecap="round"/><g transform="translate(50 91)"><path d="M-3-6H14V0H8.500A8.5 8.5 0 1 1-3-6Z" fill="#E3E5EA" stroke="#5E6470" stroke-width="1.6" stroke-linejoin="round"/><circle cx="0" cy="2" r="2.7" fill="#5E6470"/></g>
<g transform="rotate(9 98 78)"><rect x="80" y="54" width="36" height="47" rx="4" fill="#8A5A33"/><rect x="83.5" y="60" width="29" height="37" rx="1.5" fill="#fff"/><rect x="90" y="50" width="16" height="8" rx="2.5" fill="#B9BEC8"/><path d="M87 69l2 2 3.5-4M87 78.500l2 2 3.5-4" fill="none" stroke="#23924F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M96 69h12M96 78.500h12M88 88h20" stroke="#AEB3BE" stroke-width="2.2" stroke-linecap="round"/></g><path d="M74 80C78 85 80 85 83 84" fill="none" stroke="#166B38" stroke-width="5" stroke-linecap="round"/><circle cx="84" cy="83" r="5.5" fill="#23924F" stroke="#166B38" stroke-width="1.4"/></symbol></svg>`);
// p = where he's looking, brow, mouth, and eyes when they aren't the usual two: "wink", "shut" (happy), "wide".
const PKM = d => `<path d="${d}" fill="none" stroke="#0A2E18" stroke-width="4" stroke-linecap="round"/>`;
const PK_FACE = {
  hi: { p: [0, 1], brow: "M27 24q8-6 16-2M57 22q8-4 16 2", mouth: PKM("M39 60q11 10 22 0") },
  think: { p: [3, -4], brow: "M27 21q8-3 16 0M57 17q8-6 16-1", mouth: PKM("M43 63q8-4 15 0") },
  yay: { p: [0, 0], brow: "M27 19q8-7 16-2M57 17q8-5 16 2", mouth: '<path d="M37 57h26q-2 17-13 17T37 57Z" fill="#0A2E18"/><path d="M43 69q7-5 14 0-3 4-7 4t-7-4Z" fill="#E5342B"/>' },
  smirk: { p: [4, 0], brow: "M27 25h16M57 18q8-6 16 0", mouth: PKM("M41 63q12 5 21-6") },
  wink: { p: [1, 0], eyes: "wink", brow: "M27 21q8-6 16-1M57 26q8-3 16 0", mouth: PKM("M39 59q12 12 23-1") },
  proud: { p: [0, 0], eyes: "shut", brow: "M27 24q8-6 16-2M57 22q8-4 16 2", mouth: PKM("M37 58q13 15 26 0") },
  wow: { p: [0, 0], eyes: "wide", brow: "M27 18q8-6 16-1M57 17q8-5 16 1", mouth: '<ellipse cx="50" cy="65" rx="5.5" ry="7" fill="#0A2E18"/>' },
  stern: { p: [0, 2], brow: "M27 21l16 6M57 27l16-6", mouth: PKM("M42 63h16") },
};
function picky(mood = "hi", size = 64, coach = false) {
  const f = PK_FACE[mood] || PK_FACE.hi, [x, y] = f.p, wide = f.eyes === "wide";
  const shut = cx => PKM(`M${cx - 8} 43q8-9 16 0`), eye = cx => `<ellipse cx="${cx}" cy="40" rx="${wide ? 11 : 10}" ry="${wide ? 13.5 : 12}" fill="#fff"/><circle cx="${cx + x}" cy="${41 + y}" r="${wide ? 4.2 : 5.4}" fill="#17171C"/><circle cx="${cx + x + 2}" cy="${39 + y}" r="1.8" fill="#fff"/>`;
  const face = `${f.eyes === "shut" ? shut(35) : eye(35)}${f.eyes === "shut" || f.eyes === "wink" ? shut(65) : eye(65)}<path d="${f.brow}" fill="none" stroke="#0A2E18" stroke-width="4" stroke-linecap="round"/>${f.mouth}`, pick = `<use href="#pkshell" width="100" height="108"/>${face}`;
  // The outfit needs room around him, so he's drawn a bit bigger to keep his face the same size.
  if (coach) { const w = Math.round(size * 1.3), all = 'x="-20" y="-32" width="140" height="142"'; return `<svg class="pk" width="${w}" height="${Math.round(w * 142 / 140)}" viewBox="-20 -32 140 142" aria-hidden="true">${pick}<use href="#pkcap" ${all}/><use href="#pkgear" ${all}/></svg>`; }
  return `<svg class="pk" width="${size}" height="${Math.round(size * 1.08)}" viewBox="0 0 100 108" aria-hidden="true">${pick}</svg>`;
}
// Picky with a speech bubble. html is ours (never typed by the user unless it went through esc()).
const pickySays = (html, mood = "hi", id = "", coach = false) => `<div class="pks"${id ? ` id="${id}"` : ""}>${picky(mood, 62, coach)}<div class="pkb">${html}</div></div>`;
