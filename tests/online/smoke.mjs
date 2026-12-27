import { run, until, base } from "./client.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
for (const path of ["/health", "/ready"])
  assert.ok((await (await fetch(base.replace("/api/v1", path))).json()).ok);
await run(async (make) => {
  const p = await make();
  const me = await p.request("/me");
  assert.equal(me.state.cash, 1500);
  const room = await p.enter();
  room.send("move", { x: 1, z: 0, yaw: 0, run: false, jump: false, seq: 1 });
  await until(() => p.events.poses?.[0].seq === 1);
  console.log("joined world", p.events.roster.capacity, p.events.poses[0].speed);
  await p.enter(p.id);
  const res = await p.request("/command", {
    key: randomUUID(),
    revision: me.revision,
    action: { kind: "buy", cart: { ac2: 1 } },
  });
  assert.equal(res.state.cash, 1494);
  assert.equal(res.revision, 1);
  console.log("garage, transaction committed");
});
console.log("smoke passed");
