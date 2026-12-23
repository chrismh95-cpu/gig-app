// Road Case (a look): black tolex, aluminum edges, stencil paint, console tape. Always dark. Talks like the load-out crew.
look("roadcase", {
  label: "Road Case", note: "Black tolex, aluminum edges, stencil paint and console tape. Talks like the crew at load-out.",
  top: "#0B0B0D", sw: ["#0B0B0D", "#C9CDD3", "#8B55FF", "#EFEBDF"], dark: "always",
  voice: {
    "Nothing here yet": "Dead quiet in here",
  },
  // Console tape: a heading's words get a wrapper, so the strip is exactly as long as they are. It takes no room and changes no words.
  boot() {
    const tape = s => { const n = s.firstChild; if (!n || n.nodeType !== 3 || !n.nodeValue.trim()) return; const b = document.createElement("b"); b.className = "rc-tape"; s.replaceChild(b, n); b.appendChild(n); };
    const look = r => { if (r.nodeType !== 1) return; if (r.matches(".sec")) tape(r); r.querySelectorAll(".sec").forEach(tape); };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(look))).observe(document.body, { childList: true, subtree: true });
    look(document.body);
  },
});
