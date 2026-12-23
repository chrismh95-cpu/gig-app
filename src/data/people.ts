// The four made-up people of the effortless run: "Try it as" on the Dev page, and what the blind testers play.
// Never real gigs, money or contacts. Dates are worked out from the day it's opened, so "tonight" is always tonight.
import type { Data } from "../logic/types";
import { blank, sample } from "./sample";

export type Persona = { id: string; name: string; blurb: string; make: () => Data };
// PLACEHOLDER data until the real four are written: A = an empty app, B to D = the sample.
export const PERSONAS: Persona[] = [
  { id: "A", name: "Brand new", blurb: "Knows nothing. Wants to be done in two minutes.", make: () => blank() },
  { id: "B", name: "Hired-gun drummer", blurb: "Only cares when, where and what it pays. Drummer Mode.", make: () => sample() },
  { id: "C", name: "Fresh from a calendar", blurb: "40 gigs brought in from a calendar, no pay or clients filled in.", make: () => sample() },
  { id: "D", name: "Band leader", blurb: "Tracks everything: splits, invoices, expenses, follow-ups. Manager Mode.", make: () => sample() },
];
