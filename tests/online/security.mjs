import { api, base, env, local, run, until, ws } from "./client.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import pg from "pg";
await api("", "/me", undefined, 401);
await api("bogus.token.value", "/me", undefined, 401);
assert.equal(
  (await fetch(base + "/me", { headers: { origin: "https://untrusted.invalid" } })).status,
  403,
);
assert.equal(
  (await fetch(base.replace("/api/v1", "/matchmake/joinOrCreate/world"), { method: "POST" }))
    .status,
  404,
);
await new Promise((resolve, reject) => {
  const socket = new WebSocket(ws + "/invalid/world?sessionId=bogus");
  socket.on("error", (e) =>
    e.message.includes("403") ? resolve() : reject(new Error("WebSocket rejected unexpectedly")),
  );
  socket.on("open", () => reject(Error("Accepted without a valid seat")));
});
await run(async (make) => {
  const p = await make(),
    q = await make();
  const newcomer = await make({ start: false });
  await newcomer.request("/join", {}, 403);
  await newcomer.request("/people", undefined, 403);
  await newcomer.request("/social", { action: "request", target: q.id }, 403);
  await q.request("/profile", { ...q.profile, id: p.id }, 422);
  await q.request(
    "/profile",
    { ...q.profile, appearance: { ...q.profile.appearance, coat: 900 } },
    422,
  );
  await q.request("/settings", { cash: 0 }, 422);
  const rogue = await q.enter();
  rogue.send("move", { x: 10, z: 0, seq: 1, run: true, jump: false, yaw: 0 });
  await until(() => q.lastCode === 4100);
  console.log("No admission before setup, spoofed profile and movement denied");
  const duplicate = { ...q.profile, username: p.name.toLowerCase() };
  await q.request("/profile", duplicate, 409);
  const receipt = { key: randomUUID(), revision: 0, action: { kind: "buy", cart: { ac2: 1 } } };
  await p.request("/command", receipt, 403);
  await p.enter(p.id);
  for (const action of [
    { kind: "buy", cart: { ac2: -1 } },
    { kind: "buy", cart: { bad: 1 } },
    { kind: "buy", cart: { ac2: 1.5 } },
    { kind: "gift", cash: 4 },
    { kind: "os", percent: 100 },
    { kind: "ai", rate: 500 },
    { kind: "pulse", dt: 99 },
    { ...receipt.action, owner: q.id },
  ])
    await p.request("/command", { ...receipt, action }, 422);
  await p.request("/command", { ...receipt, action: { kind: "buy", cart: { ac2: 300 } } }, 422);
  const repeated = await Promise.all(
    Array.from({ length: 5 }, () => p.request("/command", receipt)),
  );
  assert.equal(repeated.filter((r) => r.replay).length, 4);
  assert.ok(repeated.every((r) => r.state.cash === 1494 && r.state.orders.length === 1));
  await p.request("/command", { ...receipt, action: { kind: "lamp" } }, 409);
  const race = await Promise.allSettled(
    Array.from({ length: 2 }, () =>
      p.request("/command", { ...receipt, revision: 1, key: randomUUID() }),
    ),
  );
  assert.equal(race.filter((x) => x.reason?.status === 409).length, 1);
  assert.equal((await p.request("/me")).state.cash, 1488);
  assert.equal((await p.request("/history")).length, 3);
  assert.equal((await q.request("/me")).state.cash, 1500);
  console.log(
    "authentication, origin, WS seat, strict requests, funds, duplicate replay, version race passed",
  );
  await p.request("/chat", { sender: q.id, body: "no" }, 422);
  await p.request("/chat", { body: "\n" }, 422);
  for (let i = 0; i < 4; i++) await p.request("/chat", { body: "Hello " + i });
  await p.request("/chat", { body: "spam" }, 429);
  if (local) {
    const db = new pg.Client({ connectionString: env.DATABASE_URL });
    await db.connect();
    try {
      for (const role of ["anon", "authenticated"]) {
        await db.query("begin; set local role " + role);
        await assert.rejects(
          db.query("select * from game.player_saves"),
          (e) => e.code === "42501",
        );
        await db.query("rollback; begin; set local role " + role);
        await assert.rejects(
          db.query("update game.player_saves set revision=8 where owner=$1", [p.id]),
          (e) => e.code === "42501",
        );
        await db.query("rollback");
      }
      const { rows } = await db.query(
        "select * from pg_tables where schemaname='game' and not rowsecurity",
      );
      assert.equal(rows.length, 0);
      await db.query("update game.profiles set locked=true where id=$1", [p.id]);
      await p.request("/me", undefined, 403);
      await p.request("/command", receipt, 403);
      await until(() => p.lastCode === 4101, 15000);
      console.log("RLS, grants, rate limit, account lock and live eviction passed");
    } finally {
      await db.end();
    }
  }
  await q.login.signOut();
  await q.request("/me", undefined, 401);
});
