import assert from "node:assert/strict";
import { engine, demo, desktop, wired, build } from "./fleet-fixture.mjs";
import { Vector3 } from "three";
import { statSync } from "node:fs";
const E = await engine(),
  {
    initial,
    desks,
    choose,
    selected,
    operate,
    profile,
    settle,
    manage,
    allocate,
    income,
    meter,
    part,
    install,
    remove,
  } = E;
let raw;
globalThis.localStorage = {
  getItem: () => raw,
  setItem: (k, v) => {
    assert.equal(k, "build-an-ai.garage.v2");
    raw = v;
  },
};
const restore = (d) => {
  assert.ok(E.save(d));
  return settle(E.load(), d.rooms?.garage.stamp || 1000);
};
const action = (d, cmd, now = 1000) => {
  const result = operate(d, cmd, now);
  assert.equal(result.error, "", JSON.stringify(cmd) + " " + result.error);
  return result.data;
};
const refuse = (d, cmd) => {
  const result = operate(d, cmd, 1000);
  assert(result.error);
  assert.deepEqual(result.data, d);
};
const active = (d) => desks(d).map((x) => profile(x.stored ?? d));
const copy = { type: "copy", name: "North" };
let v13 = { ...demo(E, 1), cash: 2123.45, stock: { d16: 1, g4060: 1 } };
delete v13.fleet;
delete v13.rooms;
let d = restore(v13);
assert.equal(desks(d).length, 1);
assert.deepEqual(d.pc, v13.pc);
assert.deepEqual(d.ai, v13.ai);
assert.equal(d.cash, v13.cash);
for (let i = 0; i < 4; i++) assert.deepEqual(restore(d), d);
console.log(
  "v13 migration, repeated loads, balances, assembly and AI identity OK",
);
const estimate = E.quote(d, true);
const first = d,
  oldCash = d.cash;
d = action(d, copy);
assert.equal(E.current(d), "pc-2");
assert.equal(d.cash, (Math.round(oldCash * 100) - estimate.cost * 100) / 100);
assert.equal(estimate.cost, 100 + 79 + 159 + 189 + 39 + 69 + 75);
assert.deepEqual(d.stock, {});
assert.notEqual(d.pc.mounted, first.pc.mounted);
assert.deepEqual(d.pc.mounted, first.pc.mounted);
assert.deepEqual(d.pc.boot.wires, first.pc.boot.wires);
assert.equal(d.pc.boot.psu, false);
assert.equal(profile(d), undefined);
assert.deepEqual(d.os.volumes, {});
assert.equal(d.rooms.garage.cables.length, 1);
assert.deepEqual(manage(d, "cable", 1000).rooms.garage.cables, ["main"]);
assert.equal(E.income(d), 125);
refuse(d, { type: "delete", confirm: "main" });
refuse(d, { type: "rename", name: "  " });
refuse(d, { type: "rename", name: "PC 01" });
refuse({ ...d, cash: 1 }, { type: "create", name: "B" });
d = action(d, { type: "rename", name: "Tủ A" });
d = action(d, { type: "move", bay: 0 });
assert.equal(E.at(d, 1).id, "main");
assert.equal(E.at(d, 0).name, "Tủ A");
d = action(d, { type: "bay" });
d = action(d, { type: "move", bay: 2 });
assert.equal(E.at(d, 0), undefined);
assert.deepEqual(restore(d), d);
d = manage(d, "grid", 1000);
d = action(d, { type: "power" });
assert.equal(d.pc.boot.stage, "post");
const runtime = new E.Terminals();
runtime.at("pc-2").stamp = 0;
d = choose(d, "main");
for (let i = 0; i < 3; i++) d = runtime.background(d, false, 1000 * (i + 1));
assert.equal(E.stateOf(d, "pc-2").pc.boot.stage, "bios");
assert.equal(d.pc.boot.stage, "ready");
d = choose(d, "pc-2");
d = {
  ...d,
  pc: E.prepare(d.pc, "m2"),
  os: { preferred: "s1", volumes: { s1: { percent: 0, theme: 0 } } },
};
d = choose(d, "main");
for (let i = 4; i <= 17; i++) {
  d = runtime.background(d, false, 1000 * i);
  if (
    E.stateOf(d, "pc-2").pc.boot.stage === "post" &&
    runtime.at("pc-2").boot !== "post"
  ) {
    runtime.at("pc-2").supply.seconds = 0;
    runtime.at("pc-2").boot = "post";
  }
}
assert.equal(E.stateOf(d, "pc-2").os.volumes.s1.percent, 100);
assert.equal(E.stateOf(d, "pc-2").pc.boot.stage, "ready");
refuse(d, { type: "transfer", id: "pc-2" });
d = action(d, { type: "pause" });
const before = profile(d);
d = action(d, { type: "transfer", id: "pc-2" });
assert(!profile(d));
d = choose(d, "pc-2");
assert.deepEqual(profile(d), before);
refuse(d, { type: "run" });
d = manage(manage(d, "hub", 1000), "cable", 1000);
d = action(d, { type: "run" });
assert.equal(income(d), 125);
d = action(d, { type: "delete", confirm: "pc-2" });
assert.equal(desks(d).length, 1);
assert.equal(d.stock.g4060, 1);
assert.equal(income(d), 0);
d = restore(d);
d = action(d, { type: "assign", id: before.id });
assert.equal(profile(d).earned, before.earned);
assert(!Object.keys(d.fleet.library).length);
d = action(d, { type: "sell", part: "g4060" });
assert(!d.stock.g4060);
refuse(d, { type: "sell", part: "g4060" });
d = action(d, { type: "delete", confirm: "main" });
assert.equal(desks(restore(d)).length, 0);
d = action(d, { type: "create", name: "Rebuild" });
assert.equal(E.current(d), "pc-3");
assert.equal(desks(restore(d)).length, 1);
console.log(
  "Cost, stock, copy, rename, positions, POST, background installation, transfer, delete, resale OK",
);
d = demo(E, 4);
const r = d.rooms.garage;
r.plan = 0;
r.extensions.plan = 0;
let s = settle(d, 1000),
  plan = allocate(s);
assert.equal(plan.used, 50);
assert.deepEqual(
  Object.values(plan.budgets).map((x) => x.allocated),
  [12.5, 12.5, 12.5, 12.5],
);
assert.equal(new Set(active(s).map((a) => a.id)).size, 4);
const m = meter(s);
assert.equal(m.watts, E.draw(d.pc, 1).wall * 4);
assert.equal(m.heat, m.watts + m.devices);
assert.equal(m.total, m.watts + m.devices + m.cooling);
const sec = settle(s, 2000);
assert.equal(Math.round((sec.cash - s.cash) * 100), income(s));
let split = s;
for (let n = 1001; n <= 33000; n += 117)
  split = settle(choose(split, desks(split)[n % 4].id), n);
assert.deepEqual(choose(settle(split, 33000), E.current(s)), settle(s, 33000));
assert.deepEqual(restore(sec), sec);
const later = settle(s, 21000);
assert.equal(
  Math.round((later.cash - s.cash) * 100),
  active(later).reduce((n, a) => n + a.earned, 0),
);
assert.equal(settle(later, 40000, true).cash, later.cash);
const unplug = manage(s, "cable", 1000, "pc-2");
assert.equal(allocate(unplug).used, 48);
assert.equal(
  E.stateOf(settle(unplug, 32000), "pc-2").ai.profiles["ai-2"].seconds,
  0,
);
assert.equal(income(unplug), 375);
const cut = manage(s, "socket", 1000, "main");
assert.equal(E.stateOf(cut, "main").pc.boot.stage, "off");
assert.equal(income(cut), 375);
assert.equal(income(manage(s, "wan", 1000)), 0);
const overloaded = structuredClone(s);
Object.assign(overloaded.rooms.garage, {
  grid: 0,
  extensions: { ...r.extensions, grid: 0 },
});
const tripped = settle(overloaded, 31000);
assert(!tripped.rooms.garage.breaker);
assert(desks(tripped).every((x) => !(x.stored ?? tripped).pc.boot.psu));
assert.equal(tripped.cash, s.cash);
const hot = structuredClone(s);
Object.assign(hot.rooms.garage, { mode: -1, temperature: 41 });
const stopped = settle(hot, 16000);
assert(stopped.rooms.garage.thermal);
assert(active(stopped).every((a) => a.seconds === 15));
assert.equal(income(stopped), 0);
assert.equal(settle(hot, 240001).cash, stopped.cash);
assert.deepEqual(restore(stopped), stopped);
console.log(
  "Shared electrical/thermal budget, fair network, credit split, freeze, breaker, thermal, offline OK",
);
const full = demo(E, 40);
const t = performance.now();
const away = settle(full, 999999999);
console.log("40 AI x 8h", Math.round(performance.now() - t), "ms");
assert(active(away).every((a) => a.seconds === 28800));
assert.equal(
  income(away),
  active(away).reduce((v, a) => v + a.rate, 0),
);
assert.deepEqual(restore(away), away);
const mv = new E.Movement();
const pos = new Vector3(0, 0, 1);
for (let i = 0; i < 90; i++)
  mv.move(pos, new Set(["KeyA"]), 0, 0.02, false, 40);
assert(pos.x > -1.7);
for (let i = 0; i < 30; i++)
  mv.move(pos, new Set(["KeyD"]), 0, 0.02, false, 40);
for (let i = 0; i < 450; i++)
  mv.move(pos, new Set(["KeyS"]), 0, 0.02, false, 40);
assert(pos.z > 4 && pos.z <= 3.57 + E.depth(40));
console.log("40 PCs, bay colliders, extension walk, restore OK");
const catalog = E.catalog;
assert.equal(new Set(catalog.map((p) => p.id)).size, catalog.length);
for (const k of new Set(catalog.map((p) => p.type))) {
  const list = catalog.filter((p) => p.type === k);
  assert.equal(new Set(list.map((v) => v.tier)).size, 6, k);
}
for (const p of catalog) {
  assert(statSync("public/catalog/" + p.id + ".webp").size > 250);
  assert(p.price > 0 && E.salePrice(p.id) < p.price);
  assert(E.details(p).every(Boolean));
}
const stock = Object.fromEntries(catalog.map((p) => [p.id, 4]));
let y = { ...initial, stock };
function put(id, k) {
  const next = install(y, id, k);
  assert.notEqual(next, y, id + " " + (E.issue(y.pc, part(id), k) || ""));
  y = next;
}
function bad(id, k) {
  assert.equal(install(y, id, k), y, id);
}
put("c1", "frame");
y.pc.open = true;
bad("z790", "board");
put("b760", "board");
bad("r5", "cpu");
put("i136", "cpu");
bad("air1", "cooler");
bad("air3", "cooler");
bad("d4", "ram1");
put("r5d", "ram1");
bad("g4090", "gpu");
bad("net4", "nic");
put("net2", "nic");
put("ps350", "power");
bad("rx6600", "gpu");
y = remove(y, "power");
put("ps450", "power");
put("rx6400", "gpu");
put("th3", "pad");
bad("water5", "cooler");
put("water1", "cooler");
put("sa250", "sata");
bad("sa250", "m2");
assert.equal(y.pc.complete, true);
assert.equal(remove(y, "pad"), y);
assert.deepEqual(restore(settle(y, 1000)).pc, y.pc);
const other = action(
  { ...y, cash: 9000 },
  { type: "create", name: "B", frame: "case" },
);
const z = install(
  { ...other, pc: { ...other.pc, open: true } },
  "b650",
  "board",
);
assert.equal(z.pc.mounted.board, "b650");
assert.equal(choose(z, "main").pc.mounted.board, "b760");
assert.equal(choose(z, "main").pc.mounted.nic, "net2");
console.log(
  catalog.length,
  "products, 6 tiers, Intel AMD, PCIe, PSU, thermal, case, DIMM, storage, independent upgrades OK",
);
