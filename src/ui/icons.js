// Every icon (inline SVG) and the instrument icon lookup.
const sv = (p, w = 2) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  lock: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`,
  check: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>`,
  chev: `<svg class="chev" width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>`,
  plus: sv('<path d="M12 5v14M5 12h14"/>', 2.4),
  back: `<svg width="10" height="17" viewBox="0 0 10 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M8.5 1.5L2 8.5l6.5 7"/></svg>`,
  star: sv('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', 1.8),
  mic: sv('<circle cx="15.5" cy="8.5" r="5"/><path d="M12.5 5.5l6 6M12.5 11.5l6-6M14.3 4.2l5.5 5.5M11.2 7.3l5.5 5.5" stroke-width="1.1"/><path d="M10.6 11.2l2.2 2.2"/><path d="M11.7 12.3L3.8 20.4a1.4 1.4 0 0 0 2 2l7.9-8.1"/>', 1.8),
  // Acoustic guitar: round body with a sound hole. Bass: long neck, pointed electric body, pickups (so they never look alike).
  guitar: sv('<g transform="rotate(40 12 12)"><path d="M11 12.6c-1.3-1.2-3.6-1.3-4.3.5-.6 1.6.8 2.6.2 3.7-1 1.8-.6 4.5 1.5 5.7 2 1.1 5.2 1.1 7.2 0 2.1-1.2 2.5-3.9 1.5-5.7-.5-.9.6-1.7.4-3.3-.2-1.9-1.7-2.9-2.6-1.8-.5.6-1 .9-1.8.9z"/><path d="M11 12.6V4.2M13.1 12.6V4.2"/><path d="M11 4.2L10.2 1h3.8l-.9 3.2"/><path d="M10.2 15.2h3.8M10.2 18.2h3.8"/></g>', 1.6),
  bass: sv('<g transform="rotate(40 12 12)"><path d="M11.1 13.6c-.9-1.2-2-3.4-3.3-3-1.1.4-.3 2.4-.7 3.6-.6 1.7-2 3-1.5 5.3.6 2.5 3.3 3.6 6.4 3.6s5.6-1.4 5.8-3.8c.2-2.1-1.3-3-1.3-4.6 0-1 .6-1.9-.1-2.3-.8-.4-1.9 1-2.9 1.2z"/><path d="M11.1 13.6V1.5M13 13.6V1.5"/><path d="M13 1.5l2.2-.9.4 4.1-2.6.9"/><path d="M15.6 1.6h1.2M15.8 3.4h1.2"/><path d="M9.8 17h2.2M12.2 18.2h2.2"/></g>', 1.55),
  piano: sv('<path d="M3 20.5V9a6 6 0 0 1 6-6h1.5c3 0 4.2 2.2 5 4 .8 1.6 2.3 2.7 4.5 2.7h1v10.8z"/><path d="M3 15.5h18M6.5 15.5v5M10 15.5v5M13.5 15.5v5M17 15.5v5"/>', 1.7),
  synth: sv('<rect x="1.5" y="6" width="21" height="12.5" rx="2"/><path d="M1.5 11h21M6 11v7.5M10 11v7.5M14 11v7.5M18 11v7.5"/><circle cx="5" cy="8.5" r=".6"/><circle cx="8" cy="8.5" r=".6"/><path d="M13 8.5h6"/>', 1.6),
  sax: sv('<path d="M9 2.5h3.5"/><path d="M11 2.5v2.5l-1.5 1.5v9a4.5 4.5 0 0 0 9 0V12"/><path d="M16.5 12h4l-1.5-3.5h-3.5z"/><circle cx="12" cy="9.5" r=".9"/><circle cx="12" cy="13" r=".9"/><circle cx="14.2" cy="16.6" r=".9"/>', 1.7),
  trumpet: sv('<path d="M2 10.5h2.5M2 8.8v3.4M4.5 10.5h11l5.5-4.5v10l-5.5-4.5H9"/><path d="M8.5 6.5v4M11 6.5v4M13.5 6.5v4"/><path d="M8 12.5v2a2.5 2.5 0 0 0 2.5 2.5H13a2.5 2.5 0 0 0 2.5-2.5v-2.5"/>', 1.7),
  trombone: sv('<path d="M2 8.5h2M2 7v3M4 8.5h12.5L21.5 5v9l-5-3.5H7"/><path d="M5 8.5v8.5h13a1.5 1.5 0 0 0 0-3H7"/>', 1.7),
  violin: sv('<path d="M12 2v5"/><path d="M10.8 2.2h2.4"/><path d="M12 7c-2.4 0-3.6 1.4-3.6 3 0 1 .9 1.6.9 2.4S7 13.8 7 16.5C7 19.5 9.2 22 12 22s5-2.5 5-5.5c0-2.7-2.3-3.3-2.3-4.1s.9-1.4.9-2.4c0-1.6-1.2-3-3.6-3z"/><path d="M10.3 14.5v2.5M13.7 14.5v2.5M12 18.5v3"/>', 1.6),
  banjo: sv('<path d="M13.5 10.5L21 3"/><path d="M19.5 2l2.5 2.5"/><circle cx="9" cy="15" r="6"/><circle cx="9" cy="15" r="3.3"/>', 1.7),
  mandolin: sv('<path d="M13.2 10.8L21 3"/><path d="M19.6 1.8l2.6 2.6"/><path d="M13.2 10.8c-2.4-2.4-6.4-2-8.6.8-1.9 2.5-1.8 6 .3 8.2l-1.4 1.4 1.4-1.4c2.2 2.1 5.7 2.2 8.2.3 2.8-2.2 3.2-6.2.8-8.6z"/><circle cx="9.3" cy="14.7" r="1.3"/>', 1.7),
  harmonica: sv('<rect x="2" y="8" width="20" height="8" rx="2"/><path d="M2 11h20"/><path d="M5.5 13.5h1M9 13.5h1M12.5 13.5h1M16 13.5h1"/>', 1.7),
  perc: sv('<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="9" r="3"/><path d="M8 17h8"/>', 1.7),
  flute: sv('<path d="M3.5 20.5L20.5 3.5"/><path d="M5.5 16.5l2 2M8.5 13.5l.01.01M11 11l.01.01M13.5 8.5l.01.01M16 6l.01.01"/>', 2),
  dj: sv('<rect x="2.5" y="4" width="19" height="16" rx="3"/><circle cx="11" cy="12" r="5"/><circle cx="11" cy="12" r="1"/><path d="M18.5 6.5v6.5l-2.5 2.5"/>', 1.6),
  drums: sv('<circle cx="11" cy="16" r="5.5"/><circle cx="11" cy="16" r="1.5"/><path d="M7.5 7.6h6.5v2.8c0 .8-1.5 1.4-3.25 1.4S7.5 11.2 7.5 10.4z"/><ellipse cx="10.75" cy="7.6" rx="3.25" ry="1.1"/><path d="M15.5 4.2l7-1.6M19 3.4V21.5M17 21.5h4"/><path d="M1.5 12.5h3.5v2.5H1.5zM3.25 15v6"/>', 1.6),
  keys: sv('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M7 6v7M12 6v7M17 6v7"/>'),
  sound: sv('<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="6.5" r="1.5"/>'),
  note: sv('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
  phone: sv('<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>'),
  msg: sv('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>'),
  mail: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
  cog: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.850 1.850M7.350 16.650L5.5 18.5M18.5 18.5l-1.850-1.850M7.350 7.350L5.5 5.5"/><circle cx="12" cy="12" r="6.6"/></svg>`,
  doc: sv('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  search: sv('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>', 2.3),
  calendar: sv('<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7.5 13.5h.01M12 13.5h.01M16.5 13.5h.01M7.5 17h.01M12 17h.01"/>', 2.2),
  tpl: sv('<rect x="7" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/><path d="M10.5 8h6M10.5 11.5h6M10.5 15h3.5"/>', 2),
  pin: sv('<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
};
// Instrument → icon, by keyword, so "Tenor sax", "Electric guitar" or "Upright bass" all find theirs.
const INST_ICONS = [[/vocal|sing|voice|vox/, "mic"], [/upright|double bass|cello|viol|fiddle/, "violin"], [/bass/, "bass"], [/banjo/, "banjo"], [/mandolin/, "mandolin"], [/guitar|uke|ukulele/, "guitar"],
  [/piano/, "piano"], [/key|synth|organ|rhodes/, "synth"], [/drum/, "drums"], [/sax/, "sax"], [/trumpet|cornet|flugel/, "trumpet"], [/trombone|bone/, "trombone"], [/harmonica|harp/, "harmonica"],
  [/perc|cajon|cajón|conga|bongo|shaker|tamb/, "perc"], [/flute|clarinet|piccolo|oboe/, "flute"], [/\bdj\b/, "dj"], [/sound|engineer|audio|mix/, "sound"]];
const instIcon = i => { const x = String(i || "").toLowerCase(), m = INST_ICONS.find(([re]) => re.test(x)); return m ? ICON[m[1]] : ICON.note; };
const instList = arr => (arr || []).map(i => `<span class="inst">${instIcon(i)}${esc(i)}</span>`).join(", ");
// Tap-to-add on the musician form.
const INSTRUMENTS = ["Vocals", "Guitar", "Bass", "Drums", "Keys", "Piano", "Alto sax", "Tenor sax", "Bari sax", "Trumpet", "Trombone", "Violin", "Cello", "Upright bass", "Banjo", "Mandolin", "Ukulele", "Harmonica", "Percussion", "Flute", "DJ"];
