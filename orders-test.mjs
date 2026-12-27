import { createServer } from "vite";
import assert from "node:assert/strict";
import { Vector3, PerspectiveCamera } from "three";
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
try {
  const { initial } = await vite.ssrLoadModule("/src/Data/game.ts");
  const { checkout, tick, collect, transit } = await vite.ssrLoadModule(
    "/src/Shop/orders.ts",
  );
  const { Movement } = await vite.ssrLoadModule("/src/Player/movement.ts");
  const { InteractionManager } = await vite.ssrLoadModule(
    "/src/Interaction/manager.ts",
  );
  for (const cart of [{}, { d16: -1 }, { r5: 1.1 }, { g4070: 3 }])
    assert.equal(checkout(initial, cart), initial);
  let state = checkout(initial, { s1: 2 });
  assert.equal(state.cash, 1350);
  assert.equal(collect(state), state);
  for (let i = 0; i < transit - 1; i++) state = tick(state, false);
  state = tick(state, true);
  assert.equal(collect(state), state);
  state = checkout(state, { s1: 1, d16: 2 });
  state = tick(state, false);
  state = collect(state);
  assert.deepEqual(state.stock, { s1: 2 });
  for (let i = 0; i < transit; i++) state = tick(state, false);
  state = collect(state);
  assert.deepEqual(state.stock, { s1: 3, d16: 2 });
  assert.equal(collect(state), state);
  let all = checkout(initial, { s1: 20 });
  assert.equal(all.cash, 0);
  const m = new Movement(),
    p = new Vector3(1.4, 0, 0),
    keys = new Set(["KeyW", "ShiftLeft"]);
  for (let i = 0; i < 60; i++) m.move(p, keys, 0, 0.05, true);
  assert.ok(p.z >= -2.31 && p.z < -2.2);
  const cam = new PerspectiveCamera(),
    mgr = new InteractionManager();
  cam.position.set(1.4, 1.7, -1.7);
  cam.lookAt(1.4, 0.4, -3.18);
  assert.equal(mgr.scan(cam, true), "delivery");
  assert.equal(mgr.scan(cam, false), null);
  for (let i = 0; i < 60; i++) m.move(p, keys, 0, 0.05, false);
  assert.ok(p.z < -3.5);
  console.log(
    "Orders, multiple shipments, single pickup and parcel collider passed",
  );
} finally {
  await vite.close();
}
