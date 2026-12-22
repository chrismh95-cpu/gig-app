// What the app opens with: the saved copy (moved over from the old name once), or sample data the first time.
import type { Data } from "../logic/types";
import { KEY, OLD_KEY, store } from "./storage";
import { migrate } from "./migrate";
import { sample } from "./sample";

export function loadSaved(): Data {
  let D;
  try { if (!store()) { const old = localStorage.getItem(OLD_KEY); if (old) { store(old); localStorage.removeItem(OLD_KEY); } } } catch (e) {}
  try { D = JSON.parse(store()); } catch (e) {}
  if (!D || !D.gigs) D = sample();
  D = migrate(D);
  return D;
}
