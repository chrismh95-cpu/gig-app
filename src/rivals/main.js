// Which version this build runs by default: "0" = today's app, "a" / "b" / "c" = a rival, "f" = the Frankenstein.
VMAIN.code = "f";
// The whole versions the Dev page offers (group 0), the main one first.
VWHOLE.push(
  { code: "f", label: "The Frankenstein", note: "The main version. The best page of each rival, sewn together, then tested against the first round's winner: same jobs done, about half the taps." },
  { code: "b", label: "Your call", note: "Won the first round, lost the run-off by a little. You decide what the app keeps track of, and it leaves the rest out." },
  { code: "a", label: "Tonight", note: "Second in the first round. Opens on tonight's gig; add a gig by typing what they texted you." },
  { code: "c", label: "One thing at a time", note: "Third in the first round. Whatever needs you comes as one question at a time." },
  { code: "0", label: "Today's app", note: "The live app, to compare against." },
);
// What each page's A · B bar offers, in order, for each main version (another main version needs its own list). Only mixes that were
// walked through page by page (tests/touch/mix.test.ts). With the Frankenstein as A: B is Your call's page wherever it differs (it lost
// the run-off, so it's first in line), then today's page where the change isn't a sure thing. Where Your call's page is the same,
// the next best from the first round.
if (VMAIN.code === "f") Object.assign(VLINEUP, {
  nav: ["f"], more: ["f"],
  setup: ["f", "b", "0"], gigs: ["f", "b", "0"], gig: ["f", "b", "0"], add: ["f", "b", "0"],
  home: ["b", "f", "0"],   /* his pick (Dec 23, v0.58): Your call's Home for now. The top card is still an open decision */
  import: ["f", "0"], needs: ["f", "b"], money: ["f", "b", "0"], people: ["f", "b", "a"],   /* people: B's is the full-length client page; A's is the next best list */
});
if (VMAIN.code === "b") Object.assign(VLINEUP, {
  nav: ["b"], setup: ["b"], needs: ["b"], money: ["b"], more: ["b"],
  home: ["b", "a", "c"], gigs: ["b", "a"], gig: ["b", "a"], add: ["b", "a", "c"], people: ["b", "a", "c"],
  import: ["0", "a"],
});
