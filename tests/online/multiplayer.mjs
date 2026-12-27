import assert from "node:assert/strict";
import { run, until } from "./client.mjs";
import { randomUUID } from "node:crypto";
await run(async (make) => {
  const a = await make(),
    b = await make(),
    c = await make();
  const act = (from, to, action, extra = {}) =>
    from.request("/social", { action, target: to.id, ...extra });
  await Promise.all([a.enter(), b.enter(), c.enter()]);
  await until(() => a.events.roster.members.length >= 3);
  const people = await b.request("/people?q=" + a.name);
  assert.equal(people[0].online, true);
  await act(a, b, "request");
  assert.equal((await b.request("/people?mode=friends"))[0].incoming, true);
  await act(b, a, "decline");
  await act(a, b, "request");
  await act(b, a, "accept");
  assert.equal((await b.request("/people?mode=friends"))[0].friend, true);
  const message = await a.request("/chat", { body: "Chào cả phòng" });
  await until(() => b.events.chat?.id === message.id);
  assert.equal(b.events.chat.sender, a.id);
  const dm = await b.request("/chat", { recipient: a.id, body: "Ghé xưởng nhé" });
  await until(() => a.events.chat?.id === dm.id);
  assert.notEqual(c.events.chat?.id, dm.id);
  assert.equal((await c.request("/messages?target=" + b.id)).length, 0);
  assert.equal((await a.request("/messages?target=" + b.id))[0].id, dm.id);
  a.room.send("emote", "wave");
  await until(() => b.events.emote?.name === "wave");
  await act(b, a, "remove");
  assert.equal((await a.request("/people?mode=friends")).length, 0);
  await act(a, b, "report", { reason: "Test report" });
  console.log(
    "presence, search, request/decline/accept/remove, emote, public chat, private chat, report passed",
  );
  const dest = { owner: a.id };
  await b.request("/join", dest, 403);
  await act(a, b, "invite");
  assert.equal((await b.request("/people?mode=invites"))[0].invited, true);
  await b.enter(a.id);
  await a.enter(a.id);
  await until(() => b.events.roster.members.length === 2 && b.events.garage);
  for (const k of ["stock", "orders", "cash", "os", "ai", "business", "state", "library"])
    assert.ok(!(k in b.events.garage));
  const command = { key: randomUUID(), revision: 0, action: { kind: "lamp" } };
  await b.request("/command", command, 403);
  assert.equal((await a.request("/me")).revision, 0);
  await a.request("/command", command);
  await until(() => b.events.garage.lamp);
  await act(a, b, "revoke");
  await until(() => b.lastCode === 4103);
  await b.request("/join", dest, 403);
  await a.request("/profile", { ...a.profile, publicAccess: true });
  assert.ok((await b.request("/people?mode=public&q=" + a.name)).length);
  await b.enter(a.id);
  await a.request("/profile", { ...a.profile });
  await until(() => b.lastCode === 4103);
  await a.request("/profile", { ...a.profile, publicAccess: true });
  await b.enter(a.id);
  await act(a, b, "block");
  await until(() => b.lastCode === 4103);
  await b.request("/join", dest, 403);
  await b.enter();
  await a.enter();
  await until(() => b.events.poses?.length);
  assert.ok(!b.events.roster.members.some((m) => m.id === a.id));
  await b.request("/chat", { recipient: a.id, body: "test" }, 403);
  await act(a, b, "unblock");
  await until(() => b.events.roster.members.some((m) => m.id === a.id));
  console.log(
    "private/public garage, redacted snapshot, live sync, revoke, privacy change, block/unblock passed",
  );
});
