// Miles per gallon for a car, from the government's fuel economy list (fueleconomy.gov, free, no key).
// Year + make + part of the model → the matching cars with their combined city/highway number. Only the car is sent, nothing about you.
const BASE = "https://www.fueleconomy.gov/ws/rest/vehicle/";
const list = j => [].concat((j && j.menuItem) || []);          // one match comes back bare, several as a list, none as null
const plain = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
export async function findCars(q, get = (u) => fetch(u, { headers: { accept: "application/json" }, cf: { cacheTtl: 86400, cacheEverything: true } })) {
  const year = String(q.year || "").trim(), make = String(q.make || "").trim().slice(0, 40), model = plain(q.model).slice(0, 40);
  if (!/^(19[89]\d|20\d\d)$/.test(year) || !make || !model) return { error: "Needs a year from 1984 on, a make and a model" };
  const read = async (path, p) => { const r = await get(BASE + path + (p ? "?" + new URLSearchParams(p) : "")); if (!r.ok) throw new Error("fuel " + r.status); const t = await r.text(); return t && t !== "null" ? JSON.parse(t) : null; };
  // Their list spells makes its own way (Mercedes-Benz, not mercedes).
  const mk = list(await read("menu/make", { year })).map(x => x.value).find(v => plain(v) === plain(make)) || list(await read("menu/make", { year })).map(x => x.value).find(v => plain(v).startsWith(plain(make)));
  if (!mk) return { cars: [] };
  const all = list(await read("menu/model", { year, make: mk })).map(x => x.value), exact = all.filter(m => plain(m) === model), hits = (exact.length ? exact : all.filter(m => plain(m).startsWith(model))).slice(0, 3);
  const cars = [];
  for (const m of hits) for (const o of list(await read("menu/options", { year, make: mk, model: m })).slice(0, 4)) {
    if (cars.length >= 6 || !/^\d+$/.test(o.value)) continue;
    const v = await read(o.value); if (v && +v.comb08 > 0) cars.push({ name: `${year} ${mk} ${m}, ${o.text}`, mpg: +v.comb08 });
  }
  return { cars };
}
// Today's average price of regular across the country, from the same place. There's no free official price by ZIP code.
export async function gasPrice(get = (u) => fetch(u, { headers: { accept: "application/json" }, cf: { cacheTtl: 43200, cacheEverything: true } })) {
  const r = await get("https://www.fueleconomy.gov/ws/rest/fuelprices"); if (!r.ok) throw new Error("gas " + r.status);
  const n = +JSON.parse(await r.text()).regular; if (!(n > 0.5 && n < 20)) throw new Error("gas: no price"); return { regular: Math.round(n * 100) / 100 };
}
