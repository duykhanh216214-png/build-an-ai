import { createServer } from "vite";
import { Vector3, Ray } from "three";
import assert from "node:assert/strict";
import { engine, demo } from "./fleet-fixture.mjs";
const E = await engine(),
  v = await createServer({
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
const G = await v.ssrLoadModule("/src/Workshop/geometry.ts"),
  S = await v.ssrLoadModule("/src/Workshop/system.ts"),
  O = await v.ssrLoadModule("/src/Shop/orders.ts"),
  { pickPC } = await v.ssrLoadModule("/src/Workshop/editor.ts");
const B = await v.ssrLoadModule("/src/Business/contracts.ts");
await v.close();
let raw;
global.localStorage = { getItem: () => raw, setItem: (_, s) => (raw = s) };
for (const n of [1, 4, 13, 40]) {
  const old = E.choose(demo(E, n), "main");
  const d = S.restoreWorkshop(old);
  assert.equal(d.workshop.wires.length, 2 * n);
  assert.equal(new Set(d.workshop.wires.map((w) => w.id)).size, 2 * n);
  assert.deepEqual(d.fleet, old.fleet);
  for (const [id, p] of Object.entries(d.workshop.places))
    assert.equal(G.locationError(d, id, p), "");
  for (const w of d.workshop.wires) assert.equal(S.inspect(d, w).error, "");
  assert(E.save(d));
  assert.deepEqual(E.load().workshop, d.workshop);
}
console.log("v19 → 1, 4, 13, 40 PCs, physical paths and save restore passed");
let d = S.restoreWorkshop(E.choose(demo(E, 3), "main"));
const home = d.workshop.places.main,
  original = d.pc.mounted,
  other = E.stateOf(d, "pc-2").pc;
d = E.settle(S.lift(d, "main"), 1000);
assert.equal(d.pc.boot.stage, "off");
assert(!E.network(d.rooms.garage, 0, "main").internet);
assert(!E.profile(d).rate);
assert.deepEqual(d.pc.mounted, original);
assert.deepEqual(E.stateOf(d, "pc-2").pc, other);
assert.equal(d.stock.ac2, 1);
assert.equal(d.stock.lan2, 1);
assert.deepEqual(S.place(d, "main").workshop.places.main, home);
assert.deepEqual(S.restoreWorkshop(d).workshop.places.main, home);
for (const p of [
  G.home(1),
  G.site(d, 4, 0, 0, -1),
  G.site(d, -0.86, -2.17, 0, -1),
  G.site(d, 1.3, -3, 0, -1),
  G.site(d, -1.34, -3.7, 0, 0),
  G.site(d, 0, 0, 0, 0),
])
  assert.equal(S.place(d, "main", p), d);
const dest = G.site(d, -1.6, -1.18, Math.PI, -1);
assert.equal(S.place(d, "main", dest, new Vector3(-1.6, 0, -1.18)), d);
d = S.place(d, "main", dest);
assert.deepEqual(d.workshop.places.main, dest);
assert.equal(
  pickPC(d, new Ray(new Vector3(-1.6, 2, -1.18), new Vector3(0, -1, 0))),
  0,
);
assert(E.save(d));
d = E.load();
assert.deepEqual(d.workshop.places.main, dest);
let expanded = E.operate(d, { type: "bay" }, 1000).data;
expanded = S.lift(expanded, "main");
assert.equal(
  S.place(expanded, "main", G.home(3)).workshop.places.main.support,
  3,
);
assert.equal(
  S.place(expanded, "main", G.site(expanded, -1.54, -3.13, 0, 0)).workshop
    .places.main.support,
  0,
);
console.log(
  "unplug, isolation, held recovery, first-person ray, collision, floor, desk, shelf, rotation, cancel passed",
);
for (const kind of ["power", "lan"]) {
  const power = kind === "power",
    sku = power ? "ac2" : "lan2",
    x = power ? -1.51 : -1.62;
  const w = {
    ...d.workshop.wires.find((a) => a.sku === sku && !a.connected),
    pc: "main",
    port: 0,
    via: [[x, 0.018, -1.72]],
  };
  assert.equal(S.connect(d, w, power ? "lan" : "power"), d);
  assert.equal(S.inspect(d, w).error, "");
  assert.equal(S.connect(d, { ...w, port: 1 }, kind), d);
  assert.equal(S.connect(d, { ...w, via: [[2, 0.02, 3]] }, kind), d);
  const path = G.route(dest, kind, w.via, G.outlet(0, kind));
  assert(G.lengthOf(path) > path[0].distanceTo(path.at(-1)));
  d = S.connect(d, w, kind);
  assert(S.live(d, "main", kind));
  assert(!d.stock[sku]);
  assert.equal(S.connect(d, { ...w, id: 9000 }, kind), d);
  assert.equal(S.connect(d, { ...w, via: [[x, -1, 0]] }, kind), d);
  const edited = { ...w, via: [[x, 0.05, -1.81]] };
  d = S.connect(d, edited, kind);
  assert.deepEqual(S.live(d, "main", kind).via, edited.via);
  assert(E.save(d));
  assert.deepEqual(E.load().workshop, d.workshop);
}
const before = d.cash;
d = O.checkout(d, { lan12: 1, ac12: 1 });
assert.equal(d.cash, before - 33);
for (let i = 0; i < O.transit; i++) d = O.tick(d, false);
d = O.collect(d);
assert.equal(d.stock.lan12, 1);
assert.equal(O.collect(d), d);
let isolated = S.restoreWorkshop(E.choose(demo(E, 1), "main"));
isolated = E.settle(
  S.disconnect(isolated, S.live(isolated, "main", "lan").id),
  1000,
);
assert.equal(E.income(isolated), 0);
isolated = E.settle(
  S.connect(
    isolated,
    {
      ...isolated.workshop.wires.find((x) => x.sku === "lan2"),
      pc: "main",
      port: 0,
    },
    "lan",
  ),
  1000,
);
assert(E.income(isolated) > 0);
d = S.lift(d, "main");
d = S.place(d, "main", G.site(d, 1, 1, 0, -1));
for (const k of ["power", "lan"]) {
  const item = (sku) => ({
    ...d.workshop.wires.find((w) => !w.connected && w.sku === sku),
    pc: "main",
    port: k === "power" ? -2 : -3,
    via: [
      [1.2, 0.018, 1.6],
      [2.9, 0.018, 2.6],
      [3, 1.55, 2.62],
    ],
  });
  const sku = k === "power" ? "ac" : "lan";
  assert.equal(S.inspect(d, item(sku + "2")).error, "Dây quá ngắn");
  const w = item(sku + "12");
  assert.equal(S.inspect(d, w).error, "");
  assert.equal(
    S.inspect(d, { ...w, via: [[-0.86, 0.02, -2.17]] }).error,
    "Vướng vật cản · thêm điểm rẽ",
  );
  if (k === "lan") {
    const restricted = structuredClone(d);
    restricted.rooms.garage.hub = 0;
    restricted.rooms.garage.extensions.hub = 0;
    assert.match(S.inspect(restricted, w).error, /Hết cổng/);
  }
  d = S.connect(d, w, k);
  assert.equal(S.live(d, "main", k).id, w.id);
}
assert(G.locationError(d, "pc-2", G.site(d, 2.2, 2.2, 0, -1)));
const invalid = structuredClone(d);
invalid.workshop.places.main.x = 999;
invalid.workshop.wires[0].via = null;
invalid.workshop.wires.push(invalid.workshop.wires[0]);
const repaired = S.restoreWorkshop(invalid);
assert.deepEqual(repaired.workshop.places.main, home);
assert.equal(
  new Set(repaired.workshop.wires.map((w) => w.id)).size,
  repaired.workshop.wires.length,
);
const heavy = S.restoreWorkshop(demo(E, 6));
heavy.rooms.garage.grid = 0;
heavy.rooms.garage.extensions.grid = 0;
assert(!E.settle(heavy, 1000).rooms.garage.breaker);
console.log(
  "four cable types, blocked routes, wall gear, capacity, edit, purchase, delivery, disconnect and income, overload, corrupt data passed",
);
let jobs = B.reconcile(S.restoreWorkshop(E.choose(demo(E, 2), "main")));
const mail = jobs.business.mail[0].deal;
jobs = B.act(B.act(jobs, mail, "accept"), mail, "train", "main", 1);
const getTask = () =>
  B.task(
    jobs,
    jobs.business.deals.find((c) => c.id === mail),
  );
const terms = new E.Terminals();
let now = performance.now();
function step() {
  for (let i = 0; i < 7; i++)
    jobs = B.reconcile(terms.background(jobs, true, (now += 1000)));
}
step();
const scores = getTask().scores.slice();
assert(scores.length > 0);
jobs = E.settle(S.toggle(jobs, "main", "lan"), 1000);
step();
assert.deepEqual(getTask().scores, scores);
jobs = E.settle(S.toggle(jobs, "main", "lan"), 1000);
step();
assert(getTask().scores.length > scores.length);
const checkpoint = getTask().scores.slice();
jobs = S.place(E.settle(S.lift(jobs, "main"), 1000), "main", dest);
step();
assert(E.save(jobs));
jobs = E.load();
assert.equal(getTask().contract, mail);
assert.deepEqual(getTask().scores, checkpoint);
jobs.workshop.places["pc-2"].y = 999;
assert.deepEqual(S.restoreWorkshop(jobs).workshop.places.main, dest);
console.log(
  "active AI contract paused on network loss, resumed after rewiring, retained progress after moving, power loss and reload, isolated pose repair passed",
);
for (let i = 0; i < 24; i++) {
  const p = G.site(d, 0, 0, (i * Math.PI) / 12, -1);
  const r = S.place(S.lift(d, "main"), "main", p);
  for (const k of ["power", "lan"]) {
    const end = G.inlet(p, k).add(
      new Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(0.25),
    );
    assert.equal(G.obstruction(r, G.route(p, k, [], end)), "");
    assert(G.obstruction(r, G.route(p, k, [], new Vector3(0, 0.25, 0))));
  }
}
console.log("24 orientations, outward plugs and blocked case crossings passed");
