// What the app opens with: the saved copy (moved over from the old name once), or an empty app the first time (the startup wizard
// opens on it; sample data is one tap away in there).
import type { Data } from "../logic/types";
import { KEY, OLD_KEY, PREVIEW, store } from "./storage";
import { migrate } from "./migrate";
import { blank } from "./sample";

export function loadSaved(): Data {
  let D;
  try { if (!store() && !PREVIEW) { const old = localStorage.getItem(OLD_KEY); if (old) { store(old); localStorage.removeItem(OLD_KEY); } } } catch (e) {}
  try { D = JSON.parse(store()); } catch (e) {}
  if (!D || !D.gigs) {
    // Something was saved but can't be read: keep it to one side instead of writing over it.
    try { const bad = store(); if (bad) localStorage.setItem(KEY + "-unreadable", bad); } catch (e) {}
    D = blank();
  }
  D = migrate(D);
  return D;
}
