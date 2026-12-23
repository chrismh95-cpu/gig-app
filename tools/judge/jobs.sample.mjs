// Two simple pairs to try the test phone with. The real ones are in jobs.mjs (same shape); server.mjs prefers that file.
// Several sessions run at once: anything start() must remember for check() goes in h.keep (one per phone), never in a variable here.
export const PAIRS = {
  A1: {
    person: "A", job: 1, who: "You sing in bars on weekends. You just heard about this app and know nothing about it. You want to be up and running in two minutes.",
    brief: "Get this app set up so you can start using it.", needsAnswer: false,
    async start(page, h) { await h.fresh(); },
    async check(page, h) { const d = await h.eval(() => ({ done: !!(D.setup && D.setup.done), put: !!(D.setup && D.setup.put), up: !!document.querySelector("#wiz") })); return { finished: d.done && !d.up, exact: null, detail: d.done ? "Setup is done" : d.put ? "Setup was put off with Later" : "Setup is not done" }; },
    criterion: "The setup was gone through to the end and the app itself is showing.",
  },
  D2: {
    person: "D", job: 2, who: "You lead a band and track everything: pay, splits, invoices. You know your way around phone apps.",
    brief: "A bar just texted you: can you play this Saturday, December 26, 8 to 11 pm, for $400? You said yes. Put it in the app.", needsAnswer: false,
    async start(page, h) { await h.persona("D"); h.keep.had = await h.eval(() => D.gigs.map(g => g.id)); },
    async check(page, h) { const g = await h.eval(had => D.gigs.find(g => !had.includes(g.id) && g.date === "2026-12-26"), h.keep.had || []); return { finished: !!g, exact: g ? +g.pay === 400 && g.start === "20:00" && g.end === "23:00" : null, detail: g ? `Added: ${g.title}, ${g.date} ${g.start}-${g.end}, $${g.pay}, ${g.status}` : "No new gig on December 26" }; },
    criterion: "There is a new gig on December 26. Exact: 8:00 to 11:00 pm and $400.",
  },
};
