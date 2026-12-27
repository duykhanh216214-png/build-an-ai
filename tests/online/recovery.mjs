import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { createServer, createConnection } from "node:net";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import pg from "pg";
process.env.PORT = "2579";
const { local, env, base, run, until } = await import("./client.mjs");
const pgURL = new URL(env.DATABASE_URL);
if (
  !local ||
  env.TEST_API_URL ||
  env.TEST_WS_URL ||
  !["127.0.0.1", "localhost"].includes(pgURL.hostname)
)
  throw Error("Local database only");
const ready = base.replace("/api/v1", "/ready");
const db = new pg.Client({ connectionString: env.DATABASE_URL });
await db.connect();
const observer = new pg.Client({ connectionString: env.DATABASE_URL });
await observer.connect();
const connections = new Set();
let outage = false;
const proxy = createServer((front) => {
  if (outage) {
    front.destroy();
    return;
  }
  const back = createConnection({ host: pgURL.hostname, port: Number(pgURL.port) });
  for (const s of [front, back]) {
    connections.add(s);
    s.on("error", () => s.destroy());
    s.on("close", () => {
      connections.delete(s);
      front.destroy();
      back.destroy();
    });
  }
  back.pipe(front).pipe(back);
});
proxy.listen(0, "127.0.0.1");
await once(proxy, "listening");
const proxyURL = new URL(pgURL);
proxyURL.hostname = "127.0.0.1";
proxyURL.port = String(proxy.address().port);
let child,
  exited,
  logs = "";
async function start(harness = false) {
  logs = "";
  child = fork(harness ? "tests/online/room-child.mjs" : "server-dist/index.mjs", [], {
    execArgv: harness ? ["--import", "tsx"] : [],
    silent: true,
    env: { ...env, DATABASE_URL: proxyURL.href },
  });
  exited = once(child, "exit");
  child.stdout.on("data", (d) => {
    logs += String(d);
  });
  child.stderr.on("data", () => {});
  await until(() => logs.includes('"event":"ready"'), 20000);
  assert.equal((await fetch(ready)).status, 200);
}
async function stop(signal = "SIGTERM") {
  child.kill(signal);
  const [code] = await exited;
  if (signal === "SIGTERM") {
    assert.equal(code, 0);
    assert.ok(logs.includes('"event":"shutdown"'));
  }
}
async function blocked(p, cmd) {
  await db.query("begin");
  await db.query("select owner from game.player_saves where owner=$1 for update", [p.id]);
  const receipt = p.request("/command", cmd).catch((e) => ({ error: e }));
  await until(
    async () =>
      Number(
        (
          await observer.query(
            "select count(*) from pg_stat_activity where application_name='build-an-ai-development' and wait_event_type='Lock' and query like '%from player_saves%for update%'",
          )
        ).rows[0].count,
      ) > 0,
    3500,
  );
  return { receipt };
}
try {
  await start();
  await run(async (make) => {
    const p = await make();
    try {
      await p.enter(p.id);
      const buy = { key: randomUUID(), revision: 0, action: { kind: "buy", cart: { ac2: 1 } } };
      const { receipt } = await blocked(p, buy);
      const draining = stop();
      await until(() => logs.includes('"event":"draining"'));
      await wait(150);
      await db.query("commit");
      assert.equal((await receipt).state?.cash, 1494);
      await draining;
      await until(() => !p.room);
      console.log("SIGTERM drained blocked purchase and closed live room");
      await start();
      await p.enter(p.id);
      assert.ok((await p.request("/command", buy)).replay);
      assert.equal((await p.request("/me")).state.cash, 1494);
      const second = { ...buy, key: randomUUID(), revision: 1 };
      const pending = await blocked(p, second);
      await stop("SIGKILL");
      await db.query("rollback");
      await until(() => !p.room);
      assert.ok((await pending.receipt).error);
      await start();
      await p.enter(p.id);
      assert.equal((await p.request("/me")).state.cash, 1494);
      assert.equal((await p.request("/command", second)).state.cash, 1488);
      console.log("Crash before commit, restart, cloud restore and retry passed");
      outage = true;
      for (const s of connections) s.destroy();
      await until(async () => (await fetch(ready)).status === 503);
      await p.request("/command", { ...second, key: randomUUID(), revision: 2 }, 503);
      outage = false;
      await until(async () => (await fetch(ready)).status === 200);
      assert.equal((await p.request("/me")).state.cash, 1488);
      console.log("Database outage gated readiness, rejected writes, restored without loss");
      await stop();
      await until(() => !p.room);
      await start(true);
      await p.enter(p.id);
      const room = p.room.roomId;
      child.send({ room });
      await until(() => p.lastCode === 4105);
      await p.enter(p.id);
      assert.notEqual(room, p.room.roomId);
      assert.deepEqual(p.events.garage, undefined);
      assert.equal((await p.request("/me")).revision, 2);
      console.log("Room exception isolated, new instance admitted player with previous revision");
    } finally {
      await db.query("rollback");
    }
  });
  await stop();
} finally {
  if (child?.exitCode == null && child?.signalCode == null) child?.kill("SIGKILL");
  for (const s of connections) s.destroy();
  proxy.close();
  await db.end();
  await observer.end();
}
