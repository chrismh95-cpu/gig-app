// Which version this build runs by default: "0" = today's app, "a" / "b" / "c" = a rival, "f" = the Frankenstein.
VMAIN.code = "b";
// The whole versions the Dev page offers (group 0), the main one first.
VWHOLE.push(
  { code: "b", label: "Your call", note: "The winner of the first round. You decide what the app keeps track of, and it leaves the rest out." },
  { code: "a", label: "Tonight", note: "Second place, and the fewest taps. Opens on tonight's gig; add a gig by typing what they texted you." },
  { code: "c", label: "One thing at a time", note: "Third place. Whatever needs you comes as one question at a time." },
  { code: "0", label: "Today's app", note: "The live app, to compare against." },
  { code: "f", label: "The Frankenstein", note: "The best page of each, sewn onto Your call." },
);
// What each page's A · B bar offers while "b" is the main version, in order (another main version needs its own list). Only mixes that were walked through page by page (tests/touch/mix.test.ts).
if (VMAIN.code === "b") Object.assign(VLINEUP, {
  nav: ["b"], setup: ["b"], needs: ["b"], money: ["b"], more: ["b"],
  home: ["b", "a", "c"], gigs: ["b", "a"], gig: ["b", "a"], add: ["b", "a", "c"], people: ["b", "a", "c"],
  import: ["0", "a"],
});
