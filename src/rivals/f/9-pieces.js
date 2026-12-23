// The Frankenstein's pieces. B is the skeleton: where a page is B's as it stands, the piece is B's own.
const fk_b = a => ({ ...VPIECES[a].b, like: "b" });   // like: this piece stands in for B's (what needs B's is happy with it)
piece("f", "nav", { ...fk_b("nav") });
piece("f", "more", { ...fk_b("more") });
piece("f", "people", { ...fk_b("people") });
piece("f", "home", { label: "Tonight, then yours", note: "The next gig in big type on the dark. Under it only what's yours: just played, who owes you, what needs you, what's coming up.", views: { home: fk_home }, needs: ["nav", "needs"] });
piece("f", "gigs", { label: "When and where", note: "Each row starts with the day, the start time and the place. No number, no \"Solo\", no $0.", views: { gigs: fk_gigs }, fns: { gigRow: fk_gigRow }, needs: ["nav"] });
piece("f", "gig", { label: "One card, one money part", note: "The dark card with its one question, a line per detail, and money in one place. The split, the players and the stats open when you want them.", views: { gig: fk_gig }, fns: { gigHero: fk_gigHero, gigEdit: fk_gigEdit, statusBar: rb_statusBar, setStatus: rb_setStatus, markPaid: rb_paid, textReminder: rb_nudge }, needs: ["nav"] });
piece("f", "add", { label: "Say it", note: "One box: type or paste the text you got. It finds the day, the times, the pay, the place, who booked it and which lineup.", fns: { gigForm: fk_gigForm } });
piece("f", "import", { label: "One screen, then quiet", note: "Every kind of imported gig on one screen with one box for the pay. What you leave blank isn't asked about again.", fns: { batchFill: fk_batchFill } });
piece("f", "needs", { ...fk_b("needs"), label: "Asks less, in plain questions", note: "Only about what you track, worded as a question, and no linking chores.", views: { ...fk_b("needs").views, admin: fk_admin }, fns: { ...fk_b("needs").fns, needsYou: fk_needsYou } });
piece("f", "money", { ...fk_b("money"), label: "The month, honestly", note: "This month against last by what you've played, with what's booked shown as still to come. Then who owes you.", views: { ...fk_b("money").views, money: fk_money } });
piece("f", "setup", { label: "Three questions", note: "What you do, your name, where your gigs are. Return moves on, and a sideman is asked who calls them.", fns: { setupOpen: fk_setupOpen, firstGig: rb_firstGig }, needs: ["nav"] });
