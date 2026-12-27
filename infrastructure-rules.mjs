import { createServer } from "vite";
import assert from "node:assert/strict";
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
try {
  const { initial, load, save } = await v.ssrLoadModule("/src/Data/game.ts");
  const { emptyPC, install, remove, progress } = await v.ssrLoadModule(
    "/src/Assembly/system.ts",
  );
  const { available } = await v.ssrLoadModule("/src/Power/ports.ts");
  const {
    switchPSU,
    power,
    post,
    check,
    prepare,
    connect,
    restoreBoot,
    hardware,
  } = await v.ssrLoadModule("/src/Power/diagnostic.ts");
  const build = {
    frame: "case",
    board: "b650",
    cpu: "r5",
    cooler: "cool",
    ram1: "d16",
    power: "p650",
    gpu: "g4060",
  };
  function ready(mounted) {
    let pc = { ...emptyPC(), mounted, open: true };
    pc.complete = progress(pc).every(Boolean);
    for (const k of available(pc)) pc = connect(pc, k, k);
    return pc;
  }
  const good = ready({ ...build, m2: "s1" });

  const { Calculator, Session, bootSystem, restoreSystem } =
    await v.ssrLoadModule("/src/OS/session.ts");
  const { PowerController } = await v.ssrLoadModule("/src/Power/controller.ts");

  const { emptyLab, train, capacity, restoreLab, start } =
    await v.ssrLoadModule("/src/AI/training.ts");
  const boot = (mounted) =>
    prepare(post(power(switchPSU(ready(mounted)))), "m2");
  const base = boot(good.mounted),
    fast = boot({ ...good.mounted, ram1: "d32", cpu: "r7", gpu: "g4070" });

  const { primary, change, settle } = await v.ssrLoadModule(
    "/src/Companion/manager.ts",
  );
  const { ready: canEvolve } = await v.ssrLoadModule(
    "/src/Companion/generation.ts",
  );
  const { compute, efficiency } = await v.ssrLoadModule(
    "/src/Companion/compute.ts",
  );
  const { balance } = await v.ssrLoadModule("/src/Companion/config.ts");
  const { checkout } = await v.ssrLoadModule("/src/Shop/orders.ts");
  const os = { preferred: "s1", volumes: { s1: { percent: 100, theme: 2 } } };
  const create = (pc) =>
    change({ ...initial, pc, os }, "create", 1000, 1, "NOVA Ánh");
  const run = (pc) => change(create(pc), "run", 1000);
  const normal = run(base);
  const {
    link,
    network,
    draw,
    meter,
    blocked,
    climate,
    thermalFactor,
    limits,
  } = await v.ssrLoadModule("/src/Infrastructure/room.ts");
  const { manage } = await v.ssrLoadModule("/src/Infrastructure/actions.ts");
  const edit = (d, patch) => ({
    ...d,
    rooms: { garage: { ...d.rooms.garage, ...patch } },
  });
  const r = normal.rooms.garage;
  const full = draw(base, 1);
  assert.equal(full.max, 650);
  assert(full.dc > 180 && full.wall > full.dc && full.wall < 650);
  assert(draw(base, 0).wall < full.wall && draw(fast, 1).dc > full.dc);
  assert.equal(draw(power(base), 1).wall, 3);
  const m = meter(normal, true);
  assert.equal(m.total, full.wall + m.cooling + m.devices);
  assert.equal(m.total + m.spare, m.limit);
  const near = edit(run(fast), { router: 2, hub: 2 });
  const nearLamp = { ...near, lamp: true };
  assert(meter(nearLamp, true).warning);
  assert.equal(settle(nearLamp, 5000).pc.boot.stage, "ready");
  const ac = manage(normal, "cooling", 1000);
  assert.equal(ac.cash, 1340);
  const cut = manage(ac, 1, 1000);
  assert(cut.rooms.garage.trip > 500 && !cut.rooms.garage.breaker);
  assert.equal(cut.pc.boot.stage, "off");
  assert.equal(settle(cut, 999999).cash, cut.cash);
  const reset = manage(manage(cut, "grid", 2000), "breaker", 2000);
  assert(!blocked(reset.rooms.garage));
  assert.deepEqual(reset.pc.boot.wires, base.boot.wires);
  const reboot = {
    ...reset,
    pc: bootSystem(post(power(switchPSU(reset.pc))), os),
  };
  assert(settle(reboot, 3000).cash > reset.cash);
  assert.equal(
    manage({ ...normal, cash: 0 }, "grid", 1000).rooms.garage.grid,
    0,
  );
  assert.equal(link(r, "other"), null);
  assert.equal(link({ ...r, hub: 1 }, "other").cables.length, 2);
  assert(network(r, 4).factor < network({ ...r, plan: 1 }, 4).factor);
  assert.equal(network({ ...r, plan: 2, router: 2 }, 4).capacity, 100);
  for (const action of ["wan", "cable", "socket", "breaker"]) {
    const no = manage(normal, action, 1200),
      later = settle(no, 95000);
    assert.equal(later.cash, normal.cash);
    assert.equal(primary(later).seconds, 0);
    assert.equal(primary(later).rate, 0);
    if (action === "wan" || action === "cable") {
      assert.equal(later.pc.boot.stage, "ready");
      const back = manage(later, action, 96000);
      assert.equal(settle(back, 97000).cash, 1501.25);
    }
  }
  const slow = run(fast);
  primary(slow).gen = 4;
  primary(slow).program = 4;
  const better = edit(slow, { plan: 2, router: 2, hub: 2 });
  assert(settle(better, 9000).cash > settle(slow, 9000).cash);
  assert.deepEqual([24, 25, 30, 35, 40, 41].map(climate), [0, 1, 2, 3, 3, 4]);
  const passive = manage(normal, -1, 1000);
  const hot = settle(passive, 61000);
  assert(hot.rooms.garage.temperature > 30);
  assert(hot.cash < settle(normal, 61000).cash);
  const safe = manage(manage(ac, "grid", 1000), 1, 1000);
  assert(settle(safe, 61000).rooms.garage.temperature < r.temperature);
  assert(thermalFactor(36) < thermalFactor(31));
  const danger = edit(passive, { temperature: 41 });
  const stop = settle(danger, 16000);
  assert.equal(primary(stop).seconds, limits.delay);
  assert(stop.rooms.garage.thermal && blocked(stop.rooms.garage));
  assert.equal(stop.pc.boot.stage, "off");
  const away = settle(danger, 800000);
  assert.equal(away.cash, stop.cash);
  assert.deepEqual(away, settle(stop, 800000));
  const recovered = settle(manage(stop, 0, 16000), 90000);
  assert(!blocked(recovered.rooms.garage));
  assert.equal(
    settle(passive, 900000, true).rooms.garage.temperature,
    r.temperature,
  );
  let raw;
  globalThis.localStorage = {
    getItem: () => raw,
    setItem: (_, s) => (raw = s),
  };
  for (const state of [stop, cut, safe, manage(normal, "cable", 1000)]) {
    save(state);
    assert.deepEqual(load().rooms, state.rooms);
    assert.equal(load().cash, state.cash);
  }
  const legacy = { ...normal };
  delete legacy.rooms;
  save(legacy);
  assert.deepEqual(load().rooms, initial.rooms);
  assert.deepEqual(load().pc, legacy.pc);
  assert.equal(settle(load(), 2000).cash, 1501.25);
  console.log(
    "Room power, breaker, network, heat, shutdown, recovery, pause, offline cash, upgrades, restore and v13 migration passed",
  );
} finally {
  await v.close();
}
