// Several clients at once: the boxes, "What's what?", the AI for unclear lines, photos and contact cards. Pretend server.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const tab: any, quickClients: any, gigForm: any, closeSheet: any, impDo: any, batchFill: any; declare let D: any, SYNC: any, IMP: any;
let ph: Phone, asked: any[], reply: any;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(40); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(350); };
const text = (s: string) => ph.run((s: string) => document.querySelector(s)?.textContent ?? "", s), fine = async () => expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
async function open(reads: any = { text: true, files: true }) {
  asked = []; ph = await Phone.open("iPhone SE");
  await ph.page.route("https://gig-app-api.chrismh95.workers.dev/**", r => { const p = new URL(r.request().url()).pathname; if (p === "/api/ai/read") asked.push(r.request().postDataJSON()); r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(p === "/api/ai/read" ? reply : { ok: true, version: 1 }) }); });
  if (reads) await ph.run((r: any) => { localStorage.setItem("gig-app-token", "t"); SYNC.reads = r; }, reads);
}
const bob = { line: 0, name: "Bob's Boats", notes: "", contacts: [{ name: "Bob Jones", role: "Owner", phones: ["555 0101"], emails: [] }], venues: [{ name: "Bob's Boats", address: "12 Pier Rd, Tahoe City" }] };
test("boxes read themselves, What's what fixes one, and Add puts them in; nothing is sent anywhere", async () => {
  await open(null); await ph.run(() => { tab("people"); quickClients(); }); await ph.wait(350); await tapOn("#qb_0"); await ph.page.keyboard.type("Jimmys, bob jones, 555 0101"); await ph.page.keyboard.press("Enter"); await ph.page.keyboard.type("the salty pint, 9 Main St");
  await ph.run(() => (document.activeElement as HTMLElement).blur()); expect(await text("#qbs_0")).toMatch(/^Did I get this right\? Client: Jimmys\. Contact: Bob Jones/); expect(await text("#qb_ai")).toBe(""); expect(await text("#qb_go")).toBe("Add 2 clients"); await fine();
  await tapOn("#qbs_0 button"); await ph.page.selectOption("#qf_0", "both"); await tapOn("#sheet .ov:last-child .shead .back"); expect(await text("#qbs_0")).toMatch(/^Client: Jimmys\. Contact: Bob Jones\. Venue: same/);
  const n = await ph.run(() => D.clients.length); await tapOn("#qb_go"); const c = await ph.run((n: number) => D.clients.slice(n).map((c: any) => [c.name, c.contacts.map((k: any) => [k.name, k.phone]), c.venueIds.map((i: string) => D.venues.find((v: any) => v.id === i).name), c.notes]), n);
  expect(c).toEqual([["Jimmys", [["Bob Jones", "555 0101"]], ["Jimmys"], ""], ["The Salty Pint", [], [], "9 Main St"]]); expect(asked).toEqual([]); await fine();
});
test("the AI only gets the unclear lines, and its answer lands in the right box", async () => {
  await open(); reply = { clients: [{ ...bob, line: 2, name: "Jimmys", venues: [{ name: "Jimmys", address: "" }] }], left: 9 }; await ph.run(() => quickClients()); await ph.wait(350); await tapOn("#qb_0"); await ph.page.keyboard.type("Corner Tap, Ann Lee"); await ph.page.keyboard.press("Enter"); await ph.page.keyboard.type("bob jones, jimmys, 555 0101"); await ph.run(() => (document.activeElement as HTMLElement).blur());
  expect(await text("#qb_ai")).toMatch(/unclear one.*goes to Claude/s); await tapOn("#qb_ai button"); expect(asked[0].lines).toEqual(["", "bob jones, jimmys, 555 0101"].concat(asked[0].lines.slice(2))); expect(asked[0].lines.slice(2).join("")).toBe("");
  expect(await text("#qbs_1")).toMatch(/^Client: Jimmys\. Contact: Bob Jones\. Venue: same/); expect(await text("#qb_ai")).toBe("");
});
test("a photo comes back as boxes to check; a contact card needs no AI", async () => {
  await open(); reply = { clients: [bob], left: 9 }; await ph.run(() => quickClients()); await ph.wait(350); const png = Buffer.from(await ph.page.screenshot());
  await ph.page.setInputFiles("#sheet input[type=file]", { name: "list.png", mimeType: "image/png", buffer: png }); await ph.page.waitForFunction(() => (document.querySelector("#qb_0") as any)?.value); expect(asked[0].files).toHaveLength(1); expect(asked[0].files[0].type).toBe("image/jpeg");
  expect(await text("#qbs_0")).toMatch(/^Client: Bob's Boats\. Contact: Bob Jones\. Venue: same\. Plus 1 phone, address/); await fine();
  await ph.page.setInputFiles("#sheet input[type=file]", { name: "c.vcf", mimeType: "text/vcard", buffer: Buffer.from("BEGIN:VCARD\nFN:Dana Cole\nORG:Harbor Lights\\, Inc;\nitem1.TEL;type=CELL:530-555-0100\nEMAIL:d@x.com\nEND:VCARD\n") }); await ph.wait(300); expect(asked).toHaveLength(1);
  const n = await ph.run(() => D.clients.length); await tapOn("#qb_go"); expect(await ph.run((n: number) => D.clients.slice(n).map((c: any) => [c.name, c.contacts[0].name, c.contacts[0].role, c.contacts[0].phone]), n)).toEqual([["Bob's Boats", "Bob Jones", "Owner", "555 0101"], ["Harbor Lights Inc", "Dana Cole", "", "530-555-0100"]]);
  expect(await ph.run(() => D.venues.find((v: any) => v.name === "Bob's Boats").address)).toBe("12 Pier Rd Tahoe City");
});
test("gigs from a page go through the importer and keep no calendar key; names with code in them stay text", async () => {
  await open(); reply = { gigs: [{ title: "<img src=x onerror=boom()>", date: "2026-12-30", start: "19:00", end: "", place: "Pier", address: "", pay: 300, notes: "" }], unreadable: 0 }; await ph.run(() => gigForm()); await ph.wait(300); await tapOn("#sheet .btn2"); await ph.page.setInputFiles("#sheet input[type=file]", { name: "p.png", mimeType: "image/png", buffer: Buffer.from(await ph.page.screenshot()) });
  await ph.page.waitForFunction(() => document.querySelector("#imp_go")); expect(await text("#imp_go")).toMatch(/import 1 gig/); expect(await ph.run(() => document.querySelectorAll("#sheet img").length)).toBe(0); await tapOn("#imp_go");
  expect(await ph.run(() => { const g = D.gigs.at(-1); return [g.date, g.pay, g.calKey ?? null, !!g.needsInfo]; })).toEqual(["2026-12-30", 300, null, true]);
});
test("switched off, the buttons aren't there", async () => { await open({ text: false, files: false }); await ph.run(() => quickClients()); await ph.wait(300); expect(await ph.run(() => document.querySelectorAll("#sheet input[type=file]").length)).toBe(0); await ph.run(() => { closeSheet(); gigForm(); }); await ph.wait(300); expect(await text("#sheet")).not.toMatch(/photo/); });
