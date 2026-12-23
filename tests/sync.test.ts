import { beforeEach, describe, expect, test, vi } from "vitest";
import { gigOf, setup } from "./fixture";

// The sync code reads the page address and localStorage when it loads, so fake those first.
const mem = new Map<string, string>();
vi.stubGlobal("location", { search: "" });
vi.stubGlobal("localStorage", { getItem: (k: string) => mem.has(k) ? mem.get(k) : null, setItem: (k: string, v: string) => void mem.set(k, String(v)), removeItem: (k: string) => void mem.delete(k) });
const { getSync, pull, push, schedulePush, setSync, signedIn, signOutLocal, syncHooks, TOKEN_KEY, API, apiFor, DEFAULT_API } = await import("../src/sync");
const { getData } = await import("../src/logic");

let calls: any[], answers: any[], asked: string[], confirmAnswer: boolean;
const reply = (status: number, body: any) => answers.push({ status, ok: status < 400, json: async () => body });
beforeEach(() => {
  mem.clear(); calls = []; answers = []; asked = []; confirmAnswer = true;
  setup({ gigs: [gigOf({ id: "mine", pay: 100 })] });
  vi.stubGlobal("fetch", async (url: string, o: any) => { calls.push({ url, method: o.method, body: o.body && JSON.parse(o.body) }); return answers.shift() ?? { status: 500, ok: false, json: async () => ({}) }; });
  mem.set(TOKEN_KEY, "tok"); setSync({ email: "a@example.com", version: 5, dirty: false }); syncHooks({ render() {}, afterPush() {}, signedOut() {}, conflict: async () => { asked.push("which copy?"); return confirmAnswer; } });
});
const online = (pay: number) => ({ gigs: [gigOf({ id: "theirs", pay })], clients: [], venues: [], musicians: [], bands: [], settings: { terms: 14, cut: { silver: 225, gold: 500, diamondGig: 750, v: 3 }, lockV: 1 } });

describe("saving online", () => {
  test("signed out: nothing is sent", async () => { mem.delete(TOKEN_KEY); schedulePush(); await push(true); expect(calls).toEqual([]); expect(signedIn()).toBe(false); });
  test("nothing changed: nothing is sent", async () => { await push(); expect(calls).toEqual([]); });
  test("a change is sent with the version it was based on", async () => {
    getSync().dirty = true; reply(200, { version: 6 }); await push();
    expect(calls[0]).toMatchObject({ method: "PUT", body: { base: 5, force: false } }); expect(calls[0].body.data.gigs[0].id).toBe("mine");
    expect(getSync()).toMatchObject({ version: 6, dirty: false, err: "" });
  });
  test("no connection: the change stays marked as not saved, with the reason", async () => {
    getSync().dirty = true; vi.stubGlobal("fetch", async () => { throw new Error("offline"); }); await push();
    expect(getSync()).toMatchObject({ dirty: true, err: "No connection to the server", version: 5 });
  });
});

describe("the online copy changed too", () => {
  test("nothing unsaved here: take the online copy without asking", async () => {
    reply(200, { version: 9, data: online(900) }); await pull();
    expect(asked).toEqual([]); expect(getData().gigs[0].id).toBe("theirs"); expect(getSync()).toMatchObject({ version: 9, dirty: false });
  });
  test("same version online: nothing to do", async () => { reply(200, { version: 5, data: online(900) }); await pull(); expect(getData().gigs[0].id).toBe("mine"); expect(calls.length).toBe(1); });
  test("unsaved changes here: it asks; Keep online copy takes it", async () => {
    getSync().dirty = true; reply(409, {}); reply(200, { version: 9, data: online(900) }); await push();
    expect(asked.length).toBe(1); expect(getData().gigs[0].id).toBe("theirs"); expect(getSync()).toMatchObject({ version: 9, dirty: false });
  });
  test("while the question is on screen, another check doesn't ask it again", async () => {
    let answer: any; syncHooks({ conflict: () => { asked.push("which copy?"); return new Promise(r => answer = r); } });
    getSync().dirty = true; reply(200, { version: 9, data: online(900) }); const first = pull(); for (let i = 0; i < 20; i++) await Promise.resolve();
    await pull(); expect(asked.length).toBe(1); expect(calls.length).toBe(1);
    answer(true); await first; expect(getData().gigs[0].id).toBe("theirs");
  });
  test("\"Keep this phone's\" keeps this phone's copy and replaces the online one", async () => {
    getSync().dirty = true; confirmAnswer = false; reply(409, {}); reply(200, { version: 9, data: online(900) }); reply(200, { version: 10 }); await push();
    expect(getData().gigs[0].id).toBe("mine"); expect(calls[2]).toMatchObject({ method: "PUT", body: { base: 9, force: true } }); expect(getSync()).toMatchObject({ version: 10, dirty: false });
  });
  test("an empty account gets this phone's copy", async () => {
    reply(200, { version: 0, data: null }); reply(200, { version: 1 }); await pull();
    expect(calls[1]).toMatchObject({ method: "PUT" }); expect(getSync().version).toBe(1);
  });
});

describe("the question is only for changes you made", () => {
  const take = async () => { await pull(); return { asked: asked.length, gig: getData().gigs[0].id }; };
  test("only the app tidied up: takes the online copy, no question", async () => { schedulePush(true); reply(200, { version: 9, data: online(900) }); expect(await take()).toEqual({ asked: 0, gig: "theirs" }); expect(getSync()).toMatchObject({ version: 9, dirty: false }); });
  test("you changed something, before or after the app tidied: it asks", async () => {
    for (const order of [[false, true], [true, false]]) { setup({ gigs: [gigOf({ id: "mine" })] }); asked = []; setSync({ version: 5, dirty: false }); order.forEach(auto => schedulePush(auto)); reply(200, { version: 9, data: online(900) }); expect((await take()).asked).toBe(1); }
  });
  test("our own save landed but the answer got lost: nothing to choose, and what came after is still sent", async () => {
    const server: any[] = []; vi.stubGlobal("fetch", async (_: string, o: any) => { server.push(JSON.parse(o.body).data); throw new Error("app closed"); });
    schedulePush(); await push(); getData().gigs[0].pay = 555;   // edited after the lost save
    const puts: any[] = []; vi.stubGlobal("fetch", async (_: string, o: any) => { if (o.method === "PUT") { puts.push(JSON.parse(o.body)); return { status: 200, ok: true, json: async () => ({ version: 7 }) }; } return { status: 200, ok: true, json: async () => ({ version: 6, data: server[0] }) }; });
    await pull(); for (let i = 0; i < 30; i++) await Promise.resolve(); expect(asked).toEqual([]); expect(puts[0].base).toBe(6); expect(puts[0].data.gigs[0].pay).toBe(555); expect(getSync()).toMatchObject({ version: 7, dirty: false });
  });
  test("both copies are the same: no question", async () => { schedulePush(); reply(200, { version: 9, data: JSON.parse(JSON.stringify(getData())) }); expect((await take()).asked).toBe(0); expect(getSync()).toMatchObject({ version: 9, dirty: false }); });
  test("a change made while a save is on its way still counts as unsaved", async () => {
    schedulePush(); let done: any; vi.stubGlobal("fetch", () => new Promise(r => done = r)); const p = push(); schedulePush(); done({ status: 200, ok: true, json: async () => ({ version: 6 }) }); await p;
    expect(getSync()).toMatchObject({ version: 6, dirty: true, mine: true });
  });
});

describe("signing out", () => {
  test("a rejected session signs this phone out; the data stays", async () => {
    let told = 0; syncHooks({ signedOut() { told++; } }); reply(401, {}); await pull();
    expect(signedIn()).toBe(false); expect(told).toBe(1); expect(getData().gigs[0].id).toBe("mine");
  });
  test("sign out clears the session", () => { signOutLocal(); expect(signedIn()).toBe(false); expect(getSync()).toEqual({}); });
});

describe("which server the app talks to", () => {
  const at = (hostname: string, api: string) => apiFor({ hostname, search: "?api=" + encodeURIComponent(api) });
  test("only a local copy can name another one", () => {
    for (const h of ["chrismh95-cpu.github.io", "localhost.example.com", "127.0.0.1.example.com", "", "192.168.1.5"]) expect(at(h, "http://localhost:8787")).toBe(DEFAULT_API);
    expect(at("localhost", "http://localhost:8787/")).toBe("http://localhost:8787"); expect(at("127.0.0.1", "http://localhost:8787")).toBe("http://localhost:8787");
    expect(apiFor({ hostname: "localhost", search: "" })).toBe(DEFAULT_API); expect(API).toBe(DEFAULT_API);
  });
  test("signed in or out, requests from the published address go to the usual server", async () => {
    vi.resetModules(); vi.stubGlobal("location", { hostname: "chrismh95-cpu.github.io", search: "?api=https://other.test" }); const m = await import("../src/sync");
    for (const tok of ["tok", null]) { mem.clear(); if (tok) mem.set(TOKEN_KEY, tok); calls = []; reply(200, {}); await m.api("/api/login", { method: "POST", body: {} }); expect(calls[0].url).toBe(DEFAULT_API + "/api/login"); }
  });
});
