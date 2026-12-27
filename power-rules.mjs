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
  assert.equal(available(good).length, 7);
  assert.deepEqual(check(good).errors, []);
  for (const slot of ["ram1", "cpu", "board", "gpu", "power", "cooler"]) {
    let mounted = { ...good.mounted };
    delete mounted[slot];
    const pc = ready(mounted);
    assert.ok(check(pc).errors.length);
    assert.equal(switchPSU(pc), pc);
  }
  for (const k of available(good)) {
    const pc = connect(good, k, k);
    assert.equal(check(pc).errors.length, 1);
    assert.equal(switchPSU(pc), pc);
    assert.equal(connect(pc, k, k === "eps" ? "atx" : "eps"), pc);
  }
  const incompatible = ready({ ...good.mounted, cpu: "r5600", ram1: "d4" });
  assert.match(check(incompatible).errors.join(" "), /DDR4/);
  assert.match(check(incompatible).errors.join(" "), /AM4/);
  assert.equal(switchPSU(incompatible), incompatible);
  let pc = post(power(switchPSU(ready(build))));
  assert.equal(pc.boot.stage, "fault");
  assert.equal(prepare(pc, "m2"), pc);
  assert.equal(switchPSU(pc).boot.stage, "off");
  let state = { ...initial, pc: switchPSU(pc), stock: { s1: 1 } };
  state = install(state, "s1", "m2");
  assert.equal(state.pc.boot.wires.length, 7);
  assert.equal(remove(state, "power"), state);
  pc = post(power(switchPSU(state.pc)));
  assert.equal(pc.boot.stage, "bios");
  assert.equal(connect(pc, "eps", "eps"), pc);
  assert.equal(prepare(pc, "sata"), pc);
  assert.equal(prepare(pc, "m2").boot.stage, "ready");
  assert.equal(restoreBoot(pc, { ...pc.boot, wires: ["atx"] }).boot.psu, false);
  let all = ready({
    ...good.mounted,
    sata: "sata",
    hdd: "h2",
    fan: "fan",
    ram2: "d32",
  });
  assert.equal(hardware(all).tb, 4);
  assert.equal(hardware(all).memory, 48);
  assert.equal(available(all).length, 12);
  let json;
  globalThis.localStorage = {
    getItem: () => json,
    setItem: (_, s) => (json = s),
  };
  save({ ...initial, pc: all });
  assert.deepEqual(load().pc, all);
  const { boot, ...legacy } = all;
  save({ ...initial, pc: legacy });
  assert.deepEqual(load().pc.mounted, all.mounted);
  assert.deepEqual(load().pc.boot.wires, []);
  console.log(
    "Power gating, incompatible parts, SATA vs M.2, repair, saved boot and migration passed",
  );
} finally {
  await v.close();
}
