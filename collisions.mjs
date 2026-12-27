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
  const { plaza } = await server.ssrLoadModule("/src/Online/space.ts");
  const { depth, rackCollisions } = await server.ssrLoadModule("/src/Fleet/layout.ts");
  const { bounds } = await server.ssrLoadModule("/src/Workshop/geometry.ts");
  const pc = { x: 0.48, y: 1.47, z: 1.5, yaw: 0.2, state: "placed", support: 0 };
  for (const bays of [0, 1, 14]) {
    const data = bays ? { ...initial, fleet: { ...initial.fleet, bays }, workshop: { places: { pc } } } : undefined;
    const solids = bays ? [...obstacles, ...rackCollisions(bays), bounds(pc)] : plaza;
    const view = new FirstPerson(), p = new Vector3(), eye = new Vector3();
    const frame = () => {
      view.update(camera, p, 0, 1 / 60);
      eye.copy(camera.position);
      view.follow.update(camera, 1 / 60, data);
    };
    view.scroll({ deltaY: 100, ctrlKey: true });
    assert.equal(view.follow.enabled, false);
    view.scroll({ deltaY: 100 });
    for (let i = 0; i < 60; i++) frame();
    assert.equal(view.follow.visible, true);
    for (let i = 0; i < 900; i++) {
      view.yaw = i * 0.038;
      view.pitch = 1.5 * Math.sin(i / 33);
      frame();
      const c = camera.position;
      assert.ok(Math.abs(c.x) < (bays ? 3.58 : 8));
      assert.ok(c.z > (bays ? -3.58 : -8.5) && c.z < (bays ? 3.58 + depth(bays) : 8.5));
      assert.ok(c.y > 0 && c.y < (bays ? 2.77 : 5.25));
      for (const b of solids) assert.ok(b.distanceToPoint(c) > 0.16);
    }
    view.pitch = view.yaw = 0;
    p.z = bays ? 3.56 + depth(bays) : 6.72;
    frame();
    assert.equal(view.follow.visible, false);
    p.z = bays > 1 ? 4.25 : 0;
    for (let i = 0; i < 60; i++) frame();
    assert.equal(view.follow.visible, true);
    view.scroll({ deltaY: -100 });
    for (let i = 0; i < 60; i++) frame();
    assert.equal(view.follow.visible, false);
    assert.deepEqual(camera.position, eye);
  }
  const atDoor = new FirstPerson(), spawn = new Vector3(0, 0, 2.32);
  atDoor.scroll({ deltaY: 100 });
  for (let i = 0; i < 90; i++) {
    atDoor.update(camera, spawn, 0, 1 / 60);
    atDoor.follow.update(camera, 1 / 60, initial);
    assert.ok(camera.position.z <= 3.58, "stay clear of the roller shutter");
  }
  assert.ok(atDoor.follow.visible);
  atDoor.setFocus("desk");
  atDoor.update(camera, spawn, 0, 0.1);
  assert.ok(!atDoor.follow.visible);
  atDoor.setFocus(null);
  for (let i = 0; i < 60; i++) {
    atDoor.update(camera, spawn, 0, 1 / 60);
    if (!atDoor.movingToStation) atDoor.follow.update(camera, 1 / 60, initial);
  }
  assert.ok(atDoor.follow.visible);
  console.log("Follow camera, station clearance, tight walls, annex and return to first person passed");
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
