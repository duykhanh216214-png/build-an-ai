import assert from "node:assert/strict";
import { engine, demo } from "./fleet-fixture.mjs";
import { createServer } from "vite";
import { PerspectiveCamera, Vector3 } from "three";
const E = await engine(),
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
const { Hands } = await server.ssrLoadModule("/src/Workshop/hands.ts");
const { mounts, install, price } = await server.ssrLoadModule(
  "/src/Workshop/outlets.ts",
);
const { Flex } = await server.ssrLoadModule("/src/Workshop/flex.ts");
const S = await server.ssrLoadModule("/src/Workshop/system.ts");
const G = await server.ssrLoadModule("/src/Workshop/geometry.ts");
await server.close();
let raw;
global.localStorage = { getItem: () => raw, setItem: (_, s) => (raw = s) };
const clock = Date.now();
Date.now = () => clock;
let d = S.restoreWorkshop(E.choose(demo(E, 1, clock), "main"));
assert(E.save(d));
assert.deepEqual(E.load().workshop, d.workshop);
const poor = { ...d, cash: price - 0.01 };
assert.equal(install(poor, -4), poor);
const before = d.cash;
const g = {
  data: d,
  view: {},
  notify() {},
  refresh() {},
  os: { revision: 0 },
  position: new Vector3(),
};
const h = new Hands(),
  camera = new PerspectiveCamera();
for (const [i, m] of mounts.entries()) {
  assert(!G.targets(g.data, "power").includes(m.id));
  camera.position.copy(
    [
      new Vector3(0.25, 1.7, -1.95),
      new Vector3(-2.1, 1.7, -1.6),
      new Vector3(2.3, 1.7, 2.16),
    ][i],
  );
  camera.lookAt(m.at);
  h.fitting = true;
  h.scan(g, camera);
  assert.equal(h.slot, m.id);
  h.press(g);
  h.advance(g, 0.1);
  assert.equal(g.data.cash, before - price * i);
  h.advance(g, 0.11);
  h.advance(g, 0.12);
  assert(G.targets(g.data, "power").includes(m.id));
  assert.equal(install(g.data, m.id), g.data);
  assert.equal(g.data.cash, before - price * (i + 1));
}
d = g.data;
assert.equal(install(d, -7), d);
assert.equal(d.workshop.extra.length, 3);
assert(E.save(d));
d = E.load();
assert.deepEqual(d.workshop.extra, [-4, -5, -6]);
assert.deepEqual(
  S.restoreWorkshop({
    ...d,
    workshop: { ...d.workshop, extra: [-4, -4, -8, -6] },
  }).workshop.extra,
  [-4, -6],
);
d = S.place(S.lift(d, "main"), "main", G.site(d, 1.86, 1.3, 0, -1));
const w = {
  ...d.workshop.wires.find((w) => w.sku === "ac2"),
  pc: "main",
  port: -6,
};
assert.equal(S.inspect(d, w).error, "");
d = S.connect(d, w, "power");
assert(S.live(d, "main", "power"));
assert(E.save(d));
assert.deepEqual(E.load().workshop, d.workshop);
const flex = new Flex(),
  start = new Vector3(0, 1, 0),
  end = new Vector3(1, 1, 0);
const path = G.traceCable(start, [], end);
const points = flex.update(path, start, 2, 0.016);
assert(points[12].y < 0.8);
assert(points[0].equals(start));
assert(points.at(-1).equals(end));
const moved = G.traceCable(start, [], new Vector3(1, 1, 0.35));
const lag = flex.update(moved, start, 2, 0.016)[12].z;
assert(lag < 0.175);
assert(flex.update(moved, start, 2, 1)[12].z > lag);
assert(flex.getAttribute("position").array.every(Number.isFinite));
console.log(
  "PASS old save, three installations with raycasting and deferred charges, invalid purchases, restore, live outlet, sag, inertia and fixed endpoints",
);
