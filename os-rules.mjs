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
  const g = {
    os: new Session(),
    supply: new PowerController(),
    view: {},
    data: { ...initial, pc: good },
    refresh() {},
  };
  g.os.install(g);
  assert.deepEqual(g.data.os.volumes, {});
  const firmware = post(power(switchPSU(good)));
  g.data.pc = firmware;
  g.os.install(g);
  assert.deepEqual(g.data.os.volumes, {});
  g.data.pc = prepare(firmware, "m2");
  g.os.install(g);
  g.os.tick(g, 0.4);
  assert.equal(g.data.os.volumes.s1.percent, 5);
  g.data.pc = power(g.data.pc);
  g.os.tick(g, 0.4);
  assert.equal(g.data.os.volumes.s1.percent, 5);
  let json;
  globalThis.localStorage = {
    getItem: () => json,
    setItem: (_, s) => (json = s),
  };
  save(g.data);
  g.data = load();
  g.data.pc = power(g.data.pc);
  for (let i = 0; i < 40; i++) g.supply.tick(g, 0.5);
  assert.equal(g.data.pc.boot.stage, "ready");
  assert.equal(g.os.volume(g).percent, 100);
  assert.equal(
    bootSystem(post(power(switchPSU(ready({ ...build, m2: "s2" })))), g.data.os)
      .boot.stage,
    "bios",
  );
  assert.equal(
    bootSystem(post(power(switchPSU(ready(build)))), g.data.os).boot.stage,
    "fault",
  );
  assert.deepEqual(
    restoreSystem({
      preferred: "s1",
      volumes: { s1: { percent: 105 }, r5: { percent: 100 } },
    }),
    restoreSystem(),
  );
  const calc = new Calculator();
  for (const [keys, answer] of [
    ["7+8=", "15"],
    ["C2×4=", "8"],
    ["C8÷0=", "Lỗi"],
    ["C0.1+0.2=", "0.3"],
  ]) {
    for (const k of keys) calc.press(k);
    assert.equal(calc.value, answer);
  }
  console.log(
    "POST gating, interrupted installation, auto boot, swapped disk, validation and calculator passed",
  );
} finally {
  await v.close();
}
