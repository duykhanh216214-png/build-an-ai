import { engine, demo } from "./fleet-fixture.mjs";
import { createServer } from "vite";
import { PerspectiveCamera, Vector3 } from "three";
import assert from "node:assert/strict";
const E = await engine(),
  v = await createServer({
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
const { Hands } = await v.ssrLoadModule("/src/Workshop/hands.ts"),
  G = await v.ssrLoadModule("/src/Workshop/geometry.ts"),
  S = await v.ssrLoadModule("/src/Workshop/system.ts");
await v.close();
const d = S.restoreWorkshop(E.choose(demo(E, 2), "main"));
const g = {
  data: d,
  os: { revision: 0 },
  view: {},
  refresh() {},
  notify() {},
  position: new Vector3(-1.65, 0, -1.28),
};
const cam = new PerspectiveCamera(),
  h = new Hands();
function aim(pt) {
  cam.position.copy(g.position);
  cam.position.y = 1.7;
  cam.lookAt(pt);
  cam.updateMatrixWorld();
  h.scan(g, cam);
}
const pos = d.workshop.places.main;
const eye = new Vector3(pos.x, pos.y + 0.42, pos.z);
aim(eye);
h.use(g, true);
assert.equal(h.confirm, "main");
aim(eye);
h.use(g);
assert.equal(h.pc, "main");
aim(new Vector3(pos.x, pos.y, pos.z));
assert.equal(h.ghost.support, 0);
assert(!h.error, h.error);
h.use(g);
assert.equal(h.pc, "");
for (const k of ["power", "lan"]) {
  const a = G.inlet(pos, k),
    b = G.outlet(0, k);
  const item = S.live(d, "main", k);
  for (const order of [
    [a, b],
    [b, a],
  ]) {
    h.take(item);
    for (const point of order) {
      aim(point);
      assert(h.jack, h.hint);
      assert(!h.error, h.error);
      h.use(g);
    }
    assert.equal(S.live(g.data, "main", k)?.id, item.id);
    aim(a);
    h.use(g);
    assert(!S.live(g.data, "main", k));
    assert.equal(h.wire.port, 0);
    h.cancel(g);
  }
}
assert.deepEqual(g.data.workshop.places["pc-2"], d.workshop.places["pc-2"]);
assert.equal(g.data.stock.ac2, 1);
assert.equal(g.data.stock.lan2, 1);
console.log(
  "PASS first person lift confirmation, desk placement, both ends first, Ethernet, AC, unplug and stock conservation",
);
