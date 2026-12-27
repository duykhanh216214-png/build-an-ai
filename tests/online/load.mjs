// Run only on a dedicated empty deployment. Each bot owns a real, temporary Supabase account.
import { local, env, until, run, base, ws } from "./client.mjs";
import { setTimeout as wait } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const sizes = [8, 40, 80, 200],
  max = Number(env.LOAD_SIZE ?? 200);
if (
  !sizes.includes(max) ||
  (!local && env.ALLOW_STAGING_LOAD !== "yes") ||
  (local && ![base, ws].every((u) => ["localhost", "127.0.0.1"].includes(new URL(u).hostname)))
)
  throw Error("Dedicated local or opted-in staging only");
const players = [],
  result = { environment: env.APP_ENV, time: new Date().toISOString(), levels: [] };
const ms = (x) => Math.round(x * 100) / 100;
const quant = (v, f) => ms(v.slice().sort((a, b) => a - b)[Math.floor((v.length - 1) * f)] ?? 0);
const stats = (values) => ({
  median: quant(values, 0.5),
  p95: quant(values, 0.95),
  max: quant(values, 1),
});
async function batch(list, limit, fn) {
  let start = 0,
    error;
  const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (start < list.length && !error) {
      const i = start++;
      try {
        await fn(list[i], i);
      } catch (e) {
        error = e;
      }
    }
  });
  await Promise.all(workers);
  if (error) throw error;
}
async function timed(list, fn, parallel = list.length) {
  const elapsed = [];
  const start = performance.now();
  await batch(list, parallel, async (p, i) => {
    const t = performance.now();
    await fn(p, i);
    elapsed.push(performance.now() - t);
  });
  return { ms: stats(elapsed), count: elapsed.length, totalMs: ms(performance.now() - start) };
}
async function full() {
  await until(
    () =>
      players.every((p) => p.events.roster?.members.length === 8 && p.events.poses?.length === 8),
    16000,
  );
  const count = new Set(players.map((p) => p.room.roomId)).size;
  assert.equal(count, players.length / 8);
  assert.ok(
    players.every(
      (p) => p.events.roster.capacity === 8 && p.events.roster.members.some((x) => x.id === p.id),
    ),
  );
  return count;
}
async function activity() {
  const origins = players.map((p) => p.frames),
    ack = [],
    sent = [];
  for (const p of players) {
    p.jumped = false;
    p.startZ = p.events.poses.find((v) => v.id === p.id).z;
    p.distance = 0;
    p.origin = p.seq ?? 0;
    p.ack = p.origin;
    p.onFrame = (poses) => {
      const me = poses.find((v) => v.id === p.id);
      if (!me || me.speed > 4.551 || me.y < 0 || Math.abs(me.x) >= 9 || Math.abs(me.z) >= 9)
        p.invalid = true;
      if (!me) return;
      if (me.y > 0.01) p.jumped = true;
      p.distance = Math.max(p.distance, Math.abs(me.z - p.startZ));
      const idx = me.seq - p.origin;
      if (idx > 0 && p.ack !== me.seq) ack.push(performance.now() - sent[idx]);
      p.ack = me.seq;
    };
  }
  const start = performance.now();
  for (let seq = 1; seq <= 65; seq++) {
    const t = performance.now();
    sent[seq] = t;
    for (const p of players) {
      p.seq = (p.seq ?? 0) + 1;
      p.room.send("move", {
        x: 0,
        z: seq <= 32 ? -1 : 1,
        yaw: 0,
        run: true,
        jump: seq === 2,
        seq: p.seq,
      });
    }
    await wait(Math.max(1, 50 - (performance.now() - t)));
  }
  await until(() =>
    players.every((p) => p.events.poses.some((v) => v.id === p.id && v.seq === p.seq)),
  );
  const seconds = (performance.now() - start) / 1000;
  for (const p of players) delete p.onFrame;
  assert.equal(players.filter((p) => p.invalid).length, 0, "Speed or bounds violation");
  assert.equal(players.filter((p) => !p.jumped).length, 0, "No jump frame observed");
  const distances = players.map((p) => p.distance);
  assert.ok(Math.min(...distances) > 3.5, "Running at a fraction of expected speed");
  const rates = players.map((p, i) => (p.frames - origins[i]) / seconds);
  return {
    seconds: ms(seconds),
    clients: players.length,
    inputs: players.length * 65,
    jumps: players.filter((p) => p.jumped).length,
    runMetres: stats(distances),
    ackSamples: ack.length,
    ackSampleMs: stats(ack),
    receivedHz: { min: ms(Math.min(...rates)), ...stats(rates) },
  };
}
// Additional development exercise. Cross multiple permission/session rechecks
// while room movement, chat and transactional Garage changes happen together.
async function mixedActivity() {
  const owners = players.slice(0, 80),
    visitors = players.slice(80, 160),
    world = players.slice(160);
  await batch(owners, 8, (p) => p.request("/profile", { ...p.profile, publicAccess: true }));
  await batch(visitors, 10, (p, i) => p.enter(owners[i].id));
  await batch(world, 10, (p) => p.enter());
  await until(
    () => players.every((p) => p.events.poses?.length === (p.events.roster.owner ? 2 : 8)),
    16000,
  );
  const worldRooms = new Map(world.map((p) => [p.room.roomId, p]));
  assert.equal(worldRooms.size, 5);
  assert.equal(new Set(players.map((p) => p.room.roomId)).size, 85);
  const frames = players.map((p) => p.frames),
    t0 = performance.now(),
    acks = [],
    writes = [],
    chat = [];
  let seq = 0,
    lost = false;
  const sent = [];
  for (const p of players) {
    p.ack = 0;
    p.onFrame = (poses) => {
      const self = poses.find((v) => v.id === p.id);
      if (!self || self.speed > 4.551 || self.y < 0) lost = true;
      if (self && self.seq > p.ack && sent[self.seq]) {
        acks.push(performance.now() - sent[self.seq]);
        p.ack = self.seq;
      }
    };
  }
  const timer = setInterval(() => {
    sent[++seq] = performance.now();
    for (const p of players) {
      if (!p.room) {
        lost = true;
        continue;
      }
      p.room.send("move", {
        seq,
        x: 0,
        z: seq % 60 < 30 ? 1 : -1,
        run: false,
        jump: seq % 100 === 5,
        yaw: 0,
      });
    }
  }, 50);
  try {
    for (let i = 0; i < 60; i++) {
      const t = performance.now(),
        toggle = i % 10 === 0;
      const request = async (p) => {
        const started = performance.now();
        const state = await p.request("/command", {
          key: randomUUID(),
          revision: 6 + i,
          action: toggle
            ? { kind: "lamp" }
            : { kind: "pulse", menu: false, paused: false, bios: false },
        });
        writes.push(performance.now() - started);
        assert.equal(state.state.cash, 1494);
        assert.equal(state.revision, 7 + i);
      };
      await Promise.all([
        batch(owners, 80, request),
        ...(toggle
          ? [...worldRooms.values()].map((p) => p.request("/chat", { body: "QA " + i }))
          : []),
      ]);
      if (toggle) {
        await until(
          () =>
            visitors.every((p) => p.events.garage?.lamp === (i % 20 === 0)) &&
            world.every((p) => p.events.chat?.body === "QA " + i),
        );
        assert.ok(
          visitors.every((p) => !("cash" in p.events.garage) && !("stock" in p.events.garage)),
        );
        chat.push(performance.now() - t);
      }
      assert.equal(lost, false);
      await wait(Math.max(0, 1000 - performance.now() + t));
    }
  } finally {
    clearInterval(timer);
    for (const p of players) delete p.onFrame;
  }
  const elapsed = (performance.now() - t0) / 1000;
  assert.ok(players.every((p) => p.room && p.ack > 0) && !lost);
  await batch(owners, 12, async (p) => {
    const d = await p.request("/me");
    assert.equal(d.revision, 66);
    assert.equal(d.state.orders.length, 1);
    assert.equal(d.state.cash, 1494);
    assert.equal(d.state.lamp, false);
  });
  const hz = players.map((p, i) => (p.frames - frames[i]) / elapsed);
  return {
    seconds: ms(elapsed),
    worldRooms: 5,
    world: 40,
    garages: 80,
    owners: 80,
    visitors: 80,
    inputs: seq * players.length,
    ackSamples: acks.length,
    ackSampleMs: stats(acks),
    receivedHz: { min: ms(Math.min(...hz)), ...stats(hz) },
    writes: writes.length,
    writeMs: stats(writes),
    roomMessages: chat.length * worldRooms.size,
    guestLampChanges: chat.length * visitors.length,
    verifiedOwners: 80,
    disconnects: 0,
  };
}

const folder = "artifacts/online";
mkdirSync(folder, { recursive: true });
const save = () =>
  writeFileSync(folder + "/load-" + max + ".json", JSON.stringify(result, null, 2) + "\n");
await run(async (make) => {
  for (const n of sizes.filter((n) => n <= max)) {
    const extra = [];
    const signup = await timed(
      Array(n - players.length),
      async () => {
        extra.push(await make());
      },
      6,
    );
    const join = await timed(extra, (p) => p.enter(), 16);
    players.push(...extra);
    const rooms = await full();
    const movement = await activity();
    const reconnect = await timed(players.slice(-1), async (p) => {
      await p.room.leave(false);
      await wait(90);
      await p.enter();
      p.seq = 0;
    });
    await full();
    const row = { players: n, rooms, signup, join, movement, reconnect };
    result.levels.push(row);
    console.log(JSON.stringify(row));
    save();
  }
  const host = players[0];
  await host.request("/profile", { ...host.profile, publicAccess: true });
  await host.enter(host.id);
  const capacity = host.events.roster.capacity;
  if (capacity < players.length) {
    const guests = players.slice(1, capacity);
    await host.room.leave();
    await batch(guests, 4, (q) => q.enter(host.id));
    await players[capacity].request("/join", { owner: host.id }, 409);
    await host.enter(host.id);
    await until(() => host.events.roster.members.length === capacity);
    await players[capacity].request("/join", { owner: host.id }, 409);
    await guests[0].request(
      "/command",
      { key: randomUUID(), revision: 0, action: { kind: "lamp" } },
      403,
    );
    result.garageCapacity = { capacity, ownerSeat: true, outsiderDenied: true };
  }
  result.garages = await timed(players.slice(1), (p) => p.enter(p.id), 15);
  assert.equal(new Set(players.map((p) => p.room.roomId)).size, max);
  result.orders = await timed(players, async (p) => {
    p.receipt = { key: randomUUID(), revision: 0, action: { kind: "buy", cart: { ac2: 1 } } };
    const sale = await p.request("/command", p.receipt);
    assert.equal(sale.state.cash, 1494);
    assert.equal(sale.revision, 1);
  });
  result.retries = await timed(players, async (p) => {
    const replay = await p.request("/command", p.receipt);
    assert.equal(replay.replay, true);
    assert.equal(replay.state.orders.length, 1);
  });
  result.pulses = [];
  for (let i = 1; i <= 5; i++) {
    const batch = await timed(players, async (p) => {
      const r = await p.request("/command", {
        key: randomUUID(),
        revision: i,
        action: { kind: "pulse", menu: false, paused: false, bios: false },
      });
      assert.equal(r.revision, i + 1);
      assert.equal(r.state.cash, 1494);
    });
    result.pulses.push(batch);
    if (batch.totalMs < 1000) await wait(1000 - batch.totalMs);
  }
  result.readbacks = await timed(players, async (p) => {
    assert.ok(p.room && p.events.roster.owner === p.id);
    const { state, revision } = await p.request("/me");
    assert.equal(revision, 6);
    assert.equal(state.cash, 1494);
    assert.equal(state.orders.length, 1);
    const history = await p.request("/history");
    assert.equal(history.filter((x) => x.kind === "buy").length, 1);
  });
  if (local && max === 200 && env.LOAD_MIXED === "1") {
    result.mixed = await mixedActivity();
    console.log("Mixed activity", JSON.stringify(result.mixed));
  }
  result.complete = true;
  save();
  console.log(
    "Verified simultaneous orders, duplicate keys, " + 5 * max + " pulses and readback",
    JSON.stringify(result.orders),
  );
});
console.log("Removed temporary users");
