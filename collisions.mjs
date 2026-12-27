import { createServer } from "vite";
import assert from "node:assert/strict";
import { Vector3, PerspectiveCamera } from "three";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
try {
  const { Movement } = await server.ssrLoadModule("/src/Player/movement.ts");
  const { FirstPerson } = await server.ssrLoadModule(
    "/src/Camera/firstPerson.ts",
  );
  const { room, obstacles } = await server.ssrLoadModule(
    "/src/Environment/layout.ts",
  );
  const { InteractionManager } = await server.ssrLoadModule(
    "/src/Interaction/manager.ts",
  );
  for (const dt of [1 / 120, 1 / 30, 0.1]) {
    const p = new Vector3(0, 0, 0.34),
      move = new Movement(),
      camera = new PerspectiveCamera(),
      view = new FirstPerson();
    for (let i = 0; i < 1800; i++) {
      const yaw = i < 160 ? 0.096 : i * 0.013;
      if (i % 80 === 0) move.jump();
      move.move(
        p,
        new Set([
          "Key" + "WASD"[Math.floor(i / 160) % 4],
          ...(i % 120 < 60 ? ["ShiftLeft"] : []),
        ]),
        yaw,
        dt,
      );
      view.look(21, Math.sin(i / 10) * 82);
      view.update(camera, p, move.height, dt);
      assert.equal(camera.position.y, 1.7 + move.height);
      assert.ok(move.height >= 0 && move.height < 0.58);
      assert.ok(room.containsPoint(p) && room.containsPoint(camera.position));
      for (const b of obstacles) {
        assert.ok(b.distanceToPoint(p) >= 0.392);
        assert.ok(b.distanceToPoint(camera.position) > 0.1);
      }
    }
  }
  const camera = new PerspectiveCamera(),
    manager = new InteractionManager();
  const { initial } = await server.ssrLoadModule("/src/Data/game.ts");
  for (const [target, x, z, tx, ty, tz] of [
    ["desk", -1.7, -1.2, -1.5, 1.4, -3.5],
    ["crate", 2.3, 0.4, 2.56, 0.5, -1],
    ["shelf", 1.6, -2.4, 3.5, 2, -2.4],
  ]) {
    const p = new Vector3(x, 0, z),
      view = new FirstPerson();
    camera.position.set(x, 1.7, z);
    camera.lookAt(tx, ty, tz);
    assert.equal(manager.scan(camera), target);
    const [data, focus] = manager.interact(initial, null);
    assert.equal(focus, target);
    view.setFocus(focus);
    for (let i = 0; i < 50; i++) {
      if (i === 25) view.setFocus(null);
      view.update(camera, p, 0, 1 / 60);
      assert.ok(
        obstacles.every((b) => b.distanceToPoint(camera.position) > 0.08),
      );
    }
    camera.lookAt(p.x, 1.7, p.z + 1);
    assert.equal(manager.scan(camera), null);
    if (focus === "desk") assert.equal(data.lamp, true);
    else {
      const held = manager.take(data, focus);
      assert.equal(held.taken[target], true);
      assert.deepEqual(manager.take(held, focus), data);
    }
  }
  const run = new Movement(),
    walk = new Movement();
  run.move(new Vector3(), new Set(["KeyW", "ShiftRight"]), 0, 0.1);
  walk.move(new Vector3(), new Set(["KeyW"]), 0, 0.1);
  assert.ok(run.velocity.length() > walk.velocity.length());
  console.log("5400 movement/camera frames passed");
} finally {
  await server.close();
}
