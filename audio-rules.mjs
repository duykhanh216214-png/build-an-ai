import { engine, demo } from "./fleet-fixture.mjs";
import { createServer } from "vite";
import assert from "node:assert/strict";
const E = await engine(),
  v = await createServer({
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
const { snapshot, changes, fan, soundscape } = await v.ssrLoadModule(
  "/src/Audio/events.ts",
);
const { restoreWorkshop } = await v.ssrLoadModule("/src/Workshop/system.ts");
const { assets } = await v.ssrLoadModule("/src/Audio/library.ts");
const { preferences, defaults } = await v.ssrLoadModule("/src/Audio/mixer.ts");
await v.close();
assert.deepEqual(preferences(), defaults);
globalThis.localStorage = {
  getItem: () =>
    JSON.stringify({ mute: "false", master: 500, ui: 0, music: -3 }),
};
assert.deepEqual(preferences(), { ...defaults, master: 100, ui: 0, music: 0 });
const d = restoreWorkshop(E.choose(demo(E, 2), "main"));
const eye = { x: 0, y: 1.7, z: 0 };
const scene = () => soundscape(d, eye, false, 1200);
const expected = new Set();
function act(change, ...keys) {
  const before = snapshot(d),
    seen = [];
  change();
  changes(before, snapshot(d), (k) => {
    assert.ok(assets[k], k);
    seen.push(k);
    expected.add(k);
  });
  for (const k of keys) assert.ok(seen.includes(k), k + " missing in " + seen);
  return seen;
}
assert.deepEqual(
  act(() => {}),
  [],
);
const r = d.rooms.garage;
assert.equal(scene().track, "training");
assert.ok(scene().layers.has("fan/main") && scene().layers.has("fan/pc-2"));
assert.notEqual(
  scene().layers.get("fan/main").pitch,
  scene().layers.get("fan/pc-2").pitch,
);
assert.ok(fan(1700, 40, 0, 0).rotor > fan(1100, 40, 0, 0).rotor);
assert.ok(fan(1200, 80, 0, 0).air > fan(1200, 40, 0, 0).air);
assert.ok(fan(1200, 40, 1, 0).pitch > fan(1200, 40, 0, 0).pitch);
const many = demo(E, 15);
assert.equal(
  [...soundscape(many, eye, false, 0).layers.keys()].filter((k) =>
    k.startsWith("fan/"),
  ).length,
  8,
);
for (const x of Object.values(d.fleet.byId))
  act(() => (E.profile(x.stored ?? d).rate = 0), "pause");
assert.equal(scene().track, "garage");
assert.equal(soundscape(d, eye, true, 0).track, "aurora");
act(() => (d.pc.boot.stage = "off"), "off", "spinDown", "logout");
assert.ok(!scene().layers.has("fan/main") && scene().layers.has("fan/pc-2"));
act(() => (d.pc.boot.stage = "post"), "on", "spinUp");
act(() => (d.pc.boot.stage = "ready"), "post", "login");
act(() => (d.pc.open = true), "panelOut");
act(() => (d.pc.open = false), "panelIn", "caseClose");
for (const [k, s] of Object.entries({
  board: "board",
  cpu: "cpu",
  ram1: "ram",
  gpu: "gpu",
  cooler: "cooler",
  m2: "ssd",
})) {
  const prior = d.pc.mounted[k];
  act(() => delete d.pc.mounted[k], s + "Out");
  act(
    () => (d.pc.mounted[k] = prior),
    s + "In",
    ...(k === "board" ? ["screw"] : []),
  );
}
for (const w of d.workshop.wires) {
  const name = w.sku.startsWith("lan") ? "lan" : "ac";
  act(() => (w.connected = false), name + "Out");
  act(() => (w.connected = true), name + "In");
  act(() => w.via.push([0, 0.1, 0]), "adjust");
}
const p = d.workshop.places.main;
act(() => (p.state = "held"), "lift");
act(() => {
  p.state = "placed";
  p.support = -1;
}, "floor");
act(() => (p.state = "held"), "lift");
act(() => {
  p.state = "placed";
  p.support = 0;
}, "desk");
act(
  () => {
    r.breaker = false;
    r.trip = 1000;
  },
  "trip",
  "offline",
);
assert.deepEqual([...scene().layers.keys()], ["room"]);
act(() => (r.breaker = true), "breaker", "router", "hub", "acStart", "online");
const lab = (d.os.volumes.s1.lab = { model: 0 });
act(() => (lab.job = { scores: [], paused: false }), "train");
assert.equal(scene().track, "training");
act(() => (lab.job.paused = true), "pause");
act(() => (lab.job.paused = false), "resume");
assert.deepEqual(
  act(() => lab.job.scores.push({})),
  [],
);
act(() => (lab.job.scores.length = 10), "progress");
act(() => (lab.job.scores.length = 30), "complete");
act(() => (lab.model = 1), "upgrade");
act(() => E.profile(d).gen++, "generation");
act(() => (d.cash -= 2), "purchase");
const deal = { id: 1000, status: "available" };
act(() => d.business.deals.push(deal), "offer");
act(() => d.business.mail.unshift({ id: 1200 }), "mail");
act(() => (deal.status = "accepted"), "accept");
deal.status = "running";
act(() => (deal.status = "accepted"), "fail");
act(() => (deal.status = "ready"), "ready");
act(
  () => {
    deal.status = "completed";
    d.cash += 99;
    d.business.rep++;
  },
  "deliver",
  "cash",
  "rep",
);
for (const [status, sound] of [
  ["failed", "failed"],
  ["expired", "expired"],
  ["declined", "decline"],
])
  act(() => (deal.status = status), sound);
assert.deepEqual(
  act(() => {}),
  [],
);
console.log(
  "PASS",
  expected.size,
  "audio cues, state transitions, fan scaling, 15 PCs, budget and preferences",
);
