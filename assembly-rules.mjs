import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
try {
  const { initial, load, save } =
    await server.ssrLoadModule("/src/Data/game.ts");
  const { part, install, remove, issue, seats } = await server.ssrLoadModule(
    "/src/Assembly/system.ts",
  );
  const { catalog } = await server.ssrLoadModule("/src/Shop/catalog.ts");
  const { checkout, tick, collect, transit } = await server.ssrLoadModule(
    "/src/Shop/orders.ts",
  );
  const stock = Object.fromEntries(catalog.map((p) => [p.id, 3]));
  let d = { ...initial, stock };
  const put = (id, slot) => {
    const n = install(d, id, slot);
    assert.notEqual(n, d, id);
    assert.equal(n.pc.mounted[slot], id);
    assert.equal(n.stock[id], d.stock[id] - 1);
    d = n;
  };
  const reject = (id, slot) => {
    const original = JSON.stringify(d);
    assert.equal(install(d, id, slot), d);
    assert.equal(JSON.stringify(d), original);
  };
  reject("b650", "board");
  put("case", "frame");
  reject("b650", "board");
  d.pc.open = true;
  reject("r5", "cpu");
  put("b650", "board");
  reject("b650", "board");
  reject("r5600", "cpu");
  reject("d4", "ram1");
  reject("cool", "cooler");
  reject("aio", "cooler");
  reject("sata", "m2");
  reject("s1", "sata");
  reject("g4070", "power");
  for (const [id, fields, slot] of [
    ["g4060", { length: 400 }, "gpu"],
    ["g4060", { pcie: 32 }, "gpu"],
    ["p650", { length: 190 }, "power"],
    ["p650", { form: "SFX" }, "power"],
    ["fan", { size: 140 }, "fan"],
    ["d32", { gb: 128 }, "ram2"],
  ])
    assert.ok(issue(d.pc, { ...part(id), ...fields }, slot));
  put("r7", "cpu");
  put("aio", "cooler");
  reject("cool", "cooler");
  d = remove(d, "cooler");
  assert.equal(d.stock.aio, 3);
  put("cool", "cooler");
  put("d32", "ram1");
  put("d16", "ram2");
  reject("d32", "ram2");
  put("s1", "m2");
  put("p650", "power");
  put("g4070", "gpu");
  assert.ok(d.pc.complete);
  assert.equal(remove(d, "board"), d);
  assert.equal(remove(d, "cpu"), d);
  assert.equal(remove(d, "frame"), d);
  d = remove(d, "cooler");
  assert.equal(d.stock.cool, 3);
  assert.equal(d.pc.complete, false);
  d = remove(d, "cpu");
  assert.equal(d.stock.r7, 3);
  let stored;
  globalThis.localStorage = {
    getItem: () => stored,
    setItem: (_, s) => (stored = s),
  };
  const { pc, ...legacy } = d;
  save(legacy);
  assert.deepEqual(load(), { ...legacy, pc: initial.pc });
  save(d);
  assert.deepEqual(load(), d);
  let x = checkout(initial, {
    case: 1,
    r5600: 1,
    b550: 1,
    d4: 1,
    p650: 1,
    h2: 1,
    cool: 1,
    g4060: 1,
    fan: 1,
  });
  for (let i = 0; i < transit; i++) x = tick(x, false);
  x = collect(x);
  for (const [slot, id] of Object.entries({
    frame: "case",
    board: "b550",
    ram2: "d4",
    cpu: "r5600",
    cooler: "cool",
    gpu: "g4060",
    power: "p650",
    hdd: "h2",
    fan: "fan",
  })) {
    x = install(x, id, slot);
    x.pc.open = true;
  }
  assert.deepEqual(x.stock, {});
  assert.ok(x.pc.complete);
  save(x);
  assert.deepEqual(load(), x);
  x = remove(x, "cooler");
  x = checkout(x, { aio: 1 });
  for (let i = 0; i < transit; i++) x = tick(x, false);
  x = install(collect(x), "aio", "cooler");
  assert.ok(x.pc.complete);
  assert.equal(x.pc.mounted.cooler, "aio");
  save(x);
  assert.deepEqual(load(), x);
  console.log(
    "AM4/AM5, slot rules, stock conservation, removal and migration passed",
  );
} finally {
  await server.close();
}
