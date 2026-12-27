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
  assert.equal(primary(create(good)), undefined);
  assert.equal(primary(normal).gen, 0);
  assert.equal(
    primary(change(normal, "create", 1000, 1, "Other")).name,
    "NOVA Ánh",
  );
  assert.equal(primary(change(normal, "evolve", 1000)).gen, 0);
  assert.equal(primary(change(normal, "select", 1000, 2)).program, 0);
  assert.equal(primary(normal).rate, 125);
  assert.equal(settle(normal, 2000).cash, 1501.25);
  let split = normal;
  for (let t = 1000; t < 41500; t += 17) split = settle(split, t);
  assert.deepEqual(settle(split, 41500), settle(normal, 41500));
  const earned = settle(normal, 41500);
  assert.ok(canEvolve(primary(earned)));
  assert.equal(earned.cash, 1500 + primary(earned).earned / 100);
  const paused = change(earned, "pause", 41500);
  assert.equal(settle(paused, 999999).cash, paused.cash);
  assert.equal(settle({ ...normal, pc: power(base) }, 60000).cash, 1500);
  assert.equal(settle(normal, 60000, true).cash, 1500);
  const fastCpu = boot({ ...good.mounted, cpu: "r7" });
  const fastGPU = boot({ ...good.mounted, gpu: "g4070" });
  for (const machine of [fastCpu, fastGPU, fast]) {
    const next = settle(run(machine), 11000);
    assert.ok(next.cash > settle(normal, 11000).cash);
    assert.ok(primary(next).stats[0] > primary(settle(normal, 11000)).stats[0]);
  }
  let d = run(fast);
  for (let i = 1; i <= 4; i++) {
    const before = settle(d, i * 240000);
    assert.ok(canEvolve(primary(before)));
    d = change(before, "evolve", i * 240000);
    const a = primary(d);
    assert.equal(a.gen, i);
    assert.deepEqual(a.stats, primary(before).stats);
    assert.equal(a.name, "NOVA Ánh");
    assert.equal(a.earned, primary(before).earned);
    assert.equal(a.history.length, i + 1);
  }
  const low = settle({ ...d, pc: base }, 970000);
  assert.equal(primary(low).rate, 0);
  assert.equal(low.cash, d.cash);
  const hot = settle(d, 1100000);
  const cool = settle(
    { ...d, pc: boot({ ...fast.mounted, fan: "fan" }) },
    1100000,
  );
  assert.ok(
    primary(hot).temperature > 80 &&
      primary(cool).temperature < primary(hot).temperature,
  );
  assert.ok(cool.cash > hot.cash);
  assert.ok(primary(hot).stats.every((x, i) => x > primary(d).stats[i]));
  const away = settle(normal, 999999999);
  assert.equal(primary(away).seconds, balance.offlineSeconds);
  const bought = checkout(earned, { s1: 1 });
  assert.equal(bought.cash, (Math.round(earned.cash * 100) - 7500) / 100);
  let json;
  globalThis.localStorage = {
    getItem: () => json,
    setItem: (_, s) => (json = s),
  };
  save(bought);
  const restored = settle(load(), 41500);
  assert.deepEqual(primary(restored), primary(bought));
  assert.equal(restored.cash, bought.cash);
  assert.deepEqual(restored.pc.mounted, bought.pc.mounted);
  const { ai, ...legacy } = bought;
  save(legacy);
  assert.equal(primary(load()), undefined);
  assert.equal(load().cash, bought.cash);
  console.log(
    "Gen 0–4, upgrade scaling, cooling, exact cents, purchase, pause, offline cap, restore and legacy data passed",
  );
} finally {
  await v.close();
}
