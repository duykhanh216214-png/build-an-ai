import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { build } from "../../fleet-fixture.mjs";
import { fresh, simulate } from "../../server/simulation.ts";
import { intent, Fault } from "../../server/validation.ts";
import { profile } from "../../src/Fleet/model.ts";
import { available } from "../../src/Power/ports.ts";
import { total } from "../../src/Shop/catalog.ts";
import { spawn } from "../../src/Online/space.ts";
import { price } from "../../src/Workshop/outlets.ts";
const unit = process.argv.includes("--clock");
const cart = Object.fromEntries(Object.values(build).map((k) => [k, 1]));
const pulse = { kind: "pulse", menu: false, paused: false, bios: false };
const durable = (v) => JSON.parse(JSON.stringify(v));
async function exercise(p) {
  let time = Date.now(),
    timers = {},
    d,
    revision = 0,
    last;
  if (unit) d = durable(fresh(time));
  else {
    await p.enter(p.id);
    const me = await p.request("/me");
    d = me.state;
    assert.equal(me.revision, 0);
  }
  async function send(a, status = 200, ms = 0) {
    const action = intent.parse(typeof a === "string" ? { kind: a } : a);
    if (unit) {
      time += ms;
      const run = () => simulate(d, timers, action, time, "test", spawn(true));
      if (status !== 200) {
        assert.throws(run, (e) => e instanceof Fault && e.status === status);
        return;
      }
      const sim = durable(run());
      d = sim.state;
      timers = sim.timers;
    } else {
      // A scripted assembly can otherwise send all parts and cables in one burst.
      // Use human input cadence while preserving server time for long steps.
      await wait(Math.max(ms, 400));
      last = { key: randomUUID(), revision, action };
      const r = await p.request("/command", last, status);
      if (status !== 200) return;
      assert.equal(r.revision, revision + 1);
      d = r.state;
    }
    revision++;
  }
  async function advance(until, max = 120) {
    let i = 0;
    while (i++ < max && !until()) await send(pulse, 200, 1000);
    assert.ok(until(), "timeout waiting for " + until);
  }
  async function replay() {
    if (unit) return;
    const copy = await p.request("/command", last);
    assert.ok(copy.replay);
    assert.equal(copy.revision, revision);
    assert.deepEqual(copy.state, d);
  }
  assert.equal(d.cash, 1500);
  await send({ kind: "buy", cart: { g4060: 50 } }, 422);
  await send({ kind: "buy", cart });
  await replay();
  assert.equal(d.cash, 1500 - total(cart));
  await send("collect", 422);
  await advance(() => !d.orders[0].seconds, 16);
  await send("collect");
  await send("collect", 422);
  assert.deepEqual(d.stock, cart);
  console.log("Order paid once, delivered and collected");
  await send({ kind: "install", slot: "cpu", part: "r5" }, 422);
  for (const [slot, part] of Object.entries(build)) {
    await send({ kind: "install", part, slot });
    if (slot === "frame" && !d.pc.open) await send("cover");
  }
  assert.deepEqual(d.stock, {});
  assert.deepEqual(d.pc.mounted, build);
  assert.ok(d.pc.complete);
  await send("psu", 422);
  for (const wire of available(d.pc)) await send({ kind: "internal", wire });
  await send("cover");
  await send("psu");
  await send("power");
  await advance(() => d.pc.boot.stage === "bios", 6);
  await send({ kind: "drive", drive: "m2" });
  await send("os");
  const volume = () => d.os.volumes.s1,
    job = () => volume().lab.job;
  await advance(() => volume().percent === 100, 12);
  await advance(() => d.pc.boot.stage === "ready", 6);
  await send({
    kind: "desktop",
    theme: 1,
    glass: { mode: 1, accent: 0, opacity: 2, blur: 3, clock12: true, motion: false },
  });
  assert.equal(volume().theme, 1);
  assert.equal(volume().glass.blur, 3);
  await send({ kind: "lighting", rgb: 1, graphite: true });
  console.log("Components, wires, POST, BIOS, Aurora install and preferences passed");
  const lab = (action) => ({ kind: "lab", action, model: 0, set: 0 });
  await send(lab("configure"));
  await send(lab("start"));
  await send(lab("pause"));
  const n = job().scores.length;
  await send(pulse, 200, 1050);
  assert.equal(job().scores.length, n);
  await send(lab("resume"));
  await advance(() => job().scores.length === 30);
  assert.ok(job().scores.at(-1).accuracy > 0.8);
  assert.equal(volume().lab.history.length, 1);
  await send(lab("clear"));
  console.log("Lab training, pause/resume, epochs and saved history passed");
  const letter = d.business.mail[0].id;
  await send({ kind: "mail", id: letter, archive: true });
  assert.ok(d.business.mail.find((x) => x.id === letter).archive);
  const c = d.business.deals.find((x) => x.status === "available" && x.kind === 0);
  assert.ok(c);
  const cmd = (action) => ({ kind: "contract", action, id: c.id, pc: "main", model: 1 });
  const deal = () => d.business.deals.find((x) => x.id === c.id);
  await send(cmd("deliver"), 422);
  await send(cmd("accept"));
  await send(cmd("train"));
  await advance(() => deal().status !== "running", 140);
  assert.equal(deal().status, "ready");
  const bank = d.cash;
  await send(cmd("deliver"));
  await replay();
  assert.equal(deal().status, "completed");
  assert.equal(d.cash, bank + deal().paid);
  await send(cmd("deliver"), 422);
  console.log("Aurora Mail, AI contract, verified results and single payment passed");
  const ai = (action) => ({ kind: "ai", action, n: 0, name: "Órbita" });
  await send(ai("create"));
  await send(ai("run"));
  const cash = d.cash;
  await advance(() => d.cash > cash, 8);
  await send(ai("pause"));
  assert.ok(!profile(d).running);
  const stopped = d.cash;
  await send(pulse, 200, 1100);
  assert.equal(d.cash, stopped);
  console.log("AI Core generated real server-time income and paused");
  await send({ kind: "outlet", slot: -4 });
  assert.equal(d.cash, Math.round((stopped - price) * 100) / 100);
  await send({ kind: "outlet", slot: -4 }, 422);
  const fleet = (cmd) => send({ kind: "fleet", cmd });
  await fleet({ type: "create", name: "Cloud 2", frame: "case" });
  const second = d.fleet.activeId;
  assert.notEqual(second, "main");
  await fleet({ type: "rename", name: "Lab 2" });
  await fleet({ type: "select", id: "main" });
  assert.equal(d.fleet.byId[second].name, "Lab 2");
  assert.deepEqual(d.pc.mounted, build);
  assert.equal(volume().theme, 1);
  assert.equal(deal().status, "completed");
  if (!unit) {
    await p.enter();
    const saved = await p.request("/me");
    assert.deepEqual(saved.state, d);
    assert.equal(saved.revision, revision);
    await p.enter(p.id);
    const receipts = await p.request("/history");
    assert.equal(receipts.filter((x) => x.kind === "contract.deliver").length, 1);
  }
  const run = d.runId;
  await send("reset");
  assert.notEqual(d.runId, run);
  assert.equal(d.cash, 1500);
  assert.equal(d.orders.length, 0);
  assert.deepEqual(d.pc.mounted, {});
  assert.equal(Object.keys(d.fleet.byId).length, 1);
  console.log("Outlets, multi-PC, persistence and new game passed", revision, "commands");
}
if (unit) await exercise();
else {
  const { run } = await import("./client.mjs");
  await run(async (make) => exercise(await make()));
}
