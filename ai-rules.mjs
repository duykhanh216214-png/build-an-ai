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
  assert.equal(start(good, emptyLab()).job, undefined);
  assert.equal(start(base, { ...emptyLab(), model: 2 }).job, undefined);
  assert.ok(capacity(fast, 1, 1).rate > capacity(base, 1, 1).rate);
  assert.ok(capacity(fast, 0, 1).rate > capacity(fast, 2, 1).rate);
  assert.ok(capacity(fast, 1, 2).seconds > capacity(fast, 1, 1).seconds);
  assert.ok(capacity(boot({ ...fast.mounted, ram1: "d16" }), 2, 1).error);
  for (let model = 0; model < 3; model++)
    for (let set = 0; set < 3; set++) {
      let lab = start(fast, { ...emptyLab(), model, set });
      const before = lab.job.weights.slice();
      for (let i = 0; i < 30; i++) lab = train(lab);
      assert.equal(lab.history.length, 1);
      assert.notDeepEqual(lab.job.weights, before);
      assert.deepEqual(restoreLab(JSON.parse(JSON.stringify(lab))), lab);
      const score = lab.job.scores.at(-1);
      assert.ok(score.accuracy > 0.65 && Number.isFinite(score.loss));
      console.log(model, set, score.accuracy, score.loss.toFixed(3));
    }
  assert.equal(
    restoreLab({ job: { model: 5 }, history: [null] }).job,
    undefined,
  );
  const g = {
    os: new Session(),
    supply: new PowerController(),
    data: {
      ...initial,
      pc: base,
      os: { preferred: "s1", volumes: { s1: { percent: 100, theme: 1 } } },
    },
    refresh() {},
    notify() {},
    view: {},
  };
  g.os.saveLab(g, start(base, emptyLab()));
  const advance = (n) => {
    for (let i = 0; i < n; i++) g.os.tick(g, 0.1);
  };
  advance(30);
  const partial = g.os.volume(g).lab;
  assert.equal(partial.job.scores.length, 4);
  g.data.pc = power(g.data.pc);
  advance(120);
  let json;
  globalThis.localStorage = {
    getItem: () => json,
    setItem: (_, s) => (json = s),
  };
  save(g.data);
  g.data = load();
  g.data.pc = bootSystem(post(power(g.data.pc)), g.data.os);
  assert.deepEqual(g.os.volume(g).lab, partial);
  advance(300);
  assert.equal(g.os.volume(g).lab.history.length, 1);
  assert.equal(g.os.volume(g).theme, 1);
  // Resume after a hardware change, then keep a bounded history per volume.
  g.data.pc = fast;
  g.os.saveLab(g, start(fast, { ...emptyLab(), model: 2, set: 1 }));
  advance(50);
  const checkpoint = g.os.volume(g).lab;
  assert.ok(checkpoint.job.scores.length > 0);
  g.data.pc = base;
  advance(150);
  assert.deepEqual(g.os.volume(g).lab, checkpoint);
  g.data.pc = fast;
  g.os.bios = true;
  advance(50);
  assert.deepEqual(g.os.volume(g).lab, checkpoint);
  g.os.bios = false;
  advance(700);
  let recent = g.os.volume(g).lab;
  assert.equal(recent.history.length, 1);
  for (let i = 0; i < 6; i++) {
    recent = start(fast, {
      ...emptyLab(),
      model: i % 3,
      history: recent.history,
    });
    for (let j = 0; j < 30; j++) recent = train(recent);
  }
  assert.equal(recent.history.length, 5);
  assert.deepEqual(
    recent.history.map((r) => r.model),
    [2, 1, 0, 2, 1],
  );
  assert.equal(train(recent), recent);
  console.log(
    "Training, capacity, save, shutdown, resume and completion passed",
  );
} finally {
  await v.close();
}
