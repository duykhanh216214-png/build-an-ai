import assert from "node:assert/strict";
import { createServer } from "vite";
import { engine, demo, build } from "./fleet-fixture.mjs";
const E = await engine();
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { Terminals } = await vite.ssrLoadModule("/src/Fleet/runtime.ts");
  const { appearance } = await vite.ssrLoadModule("/src/OS/windows.ts");
  const { restoreSystem } = await vite.ssrLoadModule("/src/OS/session.ts");
  const t = new Terminals();
  Object.assign(build, { hdd: "h2", sata: "sata" });
  const legacy = E.choose(demo(E, 2, Date.now()), "main");
  const g = {
    data: legacy,
    get os() {
      return t.at(this.data.fleet.activeId).os;
    },
    refresh() {},
  };
  const original = structuredClone(g.data);
  const w = g.os.windows;
  assert.deepEqual(
    appearance({ mode: 6, accent: -1, blur: 99, opacity: NaN }),
    appearance(),
  );
  for (let id = 0; id < 7; id++) {
    w.open(id);
    w.open(id);
    assert.equal(w.active, id);
  }
  assert.equal(w.stack.length, 7);
  w.hide(6);
  assert.equal(w.active, 5);
  w.open(6);
  w.hide(6, true);
  assert.equal(w.stack.length, 6);
  w.menu = "start";
  for (const key of "cai dat") w.key({ key });
  w.key({ key: "Enter" });
  assert.equal(w.active, 6);
  const prefs = {
    mode: 2,
    accent: 3,
    blur: 0,
    opacity: 1,
    clock12: true,
    motion: false,
  };
  g.os.update(g, { ...g.os.volume(g), glass: prefs, theme: 2 });
  g.os.calc.press("9");
  g.data = E.choose(g.data, "pc-2");
  assert.equal(g.os.calc.value, "0");
  assert.equal(g.os.windows.active, -1);
  assert.equal(g.os.volume(g).glass, undefined);
  g.os.update(g, { ...g.os.volume(g), glass: appearance(), theme: 0 });
  g.data = E.choose(g.data, "main");
  assert.equal(g.os.calc.value, "9");
  assert.equal(w.active, 6);
  const restored = E.restoreFleet({ ...g.data, ...E.cleanState(g.data) });
  assert.deepEqual(restoreSystem(g.data.os).volumes.s1.glass, prefs);
  assert.equal(g.data.cash, original.cash);
  assert.deepEqual(g.data.ai, original.ai);
  assert.deepEqual(g.data.pc, original.pc);
  assert.deepEqual(
    restored.fleet.byId["pc-2"].stored.os.volumes.s1.glass,
    appearance(),
  );
  console.log(
    "PASS session isolation, hardware, AI, balance, migration, restore, search and window state",
  );
} finally {
  await vite.close();
}
