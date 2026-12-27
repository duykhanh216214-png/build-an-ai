import assert from "node:assert/strict";
import { engine, demo } from "./fleet-fixture.mjs";
import { createServer } from "vite";
const E = await engine();
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
const { act, task, reconcile, tier, qualifies } = await v.ssrLoadModule(
  "/src/Business/contracts.ts",
);
const { train, models, epochs } = await v.ssrLoadModule("/src/AI/training.ts");
await v.close();
let raw;
global.localStorage = {
  getItem: () => raw,
  setItem: (_, value) => (raw = value),
};
let d = E.choose(demo(E, 2), "main");
raw = JSON.stringify({ ...d, business: undefined });
d = reconcile(E.load());
const get = (id) => d.business.deals.find((c) => c.id === id);
const mail = d.business.mail[0].deal,
  hub = d.business.deals.find((c) => c.source === "hub").id;
assert.equal(d.business.deals.length, 5);
assert.equal(get(mail).source, "mail");
const declined = d.business.deals.at(-1).id;
d = act(d, declined, "decline");
assert.equal(get(declined).status, "declined");
assert.equal(act(d, declined, "accept"), d);
for (const [id, pc] of [
  [mail, "main"],
  [hub, "pc-2"],
]) {
  d = act(d, id, "accept");
  assert.equal(get(id).status, "accepted");
  assert.equal(act(d, id, "deliver"), d);
  assert.equal(act(d, id, "train", pc, 2), d);
  if (pc !== "main") assert.equal(act(d, id, "train", "main"), d);
  d = act(d, id, "train", pc, 1);
  assert.equal(get(id).status, "running");
  assert.equal(task(d, get(id)).contract, id);
}
assert(E.allocate(d).budgets.main.contract);
assert(!E.allocate(d).budgets.main.active);
const terms = new E.Terminals();
let stamp = performance.now();
function step(n) {
  for (let k = 0; k < n; k++)
    d = reconcile(terms.background(d, true, (stamp += 1000)));
}
step(6);
for (const id of [mail, hub]) assert(task(d, get(id)).scores.length > 0);
d = E.choose(d, "pc-2");
assert(E.save(d));
const scores = task(d, get(mail)).scores;
d = E.load();
assert.deepEqual(task(d, get(mail)).scores, scores);
d.rooms.garage.wan = false;
step(10);
assert.deepEqual(task(d, get(mail)).scores, scores);
d.rooms.garage.wan = true;
const checkpoint = d;
step(180);
for (const id of [mail, hub]) {
  const c = get(id);
  assert.equal(c.status, "ready");
  assert(qualifies(c));
  for (const override of [
    { model: 2 },
    { contract: 0 },
    { accuracy: 0.01 },
    { loss: 5 },
    { set: 0 },
    { epochs: 3 },
  ])
    assert(!qualifies({ ...c, result: { ...c.result, ...override } }));
  const before = d.cash;
  d = act(d, id, "deliver");
  assert.equal(get(id).status, "completed");
  assert.equal(d.cash, before + get(id).paid);
  assert.equal(act(d, id, "deliver"), d);
}
assert(tier(d.business.rep) >= 1);
assert(E.save(d));
d = E.load();
assert.equal(act(d, mail, "deliver"), d);
assert.equal(get(mail).status, "completed");
assert(d.business.mail.some((m) => m.title.includes("Đánh giá")));
d = reconcile({ ...checkpoint, minutes: get(mail).due });
assert.equal(get(mail).status, "failed");
assert(!task(d, get(mail)));
assert(d.business.deals.some((c) => c.status === "expired"));
assert(d.business.mail.length > checkpoint.business.mail.length);
for (let n = 0; n < 80; n++) {
  d = reconcile({ ...d, minutes: d.minutes + 8 });
  assert.equal(
    new Set(d.business.deals.map((c) => c.id)).size,
    d.business.deals.length,
  );
  assert(
    d.business.deals.filter(
      (c) => c.source === "hub" && c.status === "available",
    ).length <= 4,
  );
}
for (let set = 3; set < 8; set++) {
  let seed = 411,
    lab = {
      job: {
        model: 2,
        set,
        weights: Array.from(
          { length: models[2].width * 4 + 1 },
          () => ((seed = (seed * 16807) % 2147483647) * 2) / 2147483647 - 1,
        ),
        scores: [],
      },
      history: [],
    };
  for (let j = 0; j < epochs; j++) lab = train(lab);
  assert(lab.job.scores.at(-1).accuracy > 0.88);
}
console.log(
  "PASS v18 migration, two clients, two PCs, WAN loss, real training, assignment, validation, payment, reputation, expiry, IDs and reload",
);
// Retry an ambitious vision request on the same PC with a larger model.
d = reconcile(E.choose(demo(E, 1), "main"));
const vision = d.business.deals.find((c) => c.kind === 1 && c.source === "hub");
vision.accuracy = 0.94;
d = act(d, vision.id, "accept");
d = act(d, vision.id, "train", "main", 0);
const snap = structuredClone(d),
  disk = d.os.volumes.s1;
const slow = new E.Session(),
  normal = new E.Session();
const bandwidth = E.allocate(d).budgets.main.contractFactor;
assert(bandwidth > 0);
assert(
  slow.advance(d.pc, disk, 45, 15, bandwidth).lab.job.scores.length <
    normal.advance(d.pc, disk, 22, 15, bandwidth).lab.job.scores.length,
);
snap.rooms.garage.breaker = false;
assert.equal(E.allocate(snap).budgets.main.contractFactor, 0);
step(90);
assert.equal(get(vision.id).status, "accepted");
assert(get(vision.id).result.accuracy < vision.accuracy);
assert.equal(act(d, vision.id, "deliver"), d);
d = act(d, vision.id, "train", "main", 1);
step(160);
assert.equal(get(vision.id).status, "ready");
assert(E.save(d));
d = E.load();
assert(qualifies(get(vision.id)));
const tampered = structuredClone(d);
tampered.business.deals.find((c) => c.id === vision.id).weights.fill(0);
assert.equal(act(tampered, vision.id, "deliver"), tampered);
// A fresh offer can enter the inbox on the same tick as the reminder.
const reminderTime = get(vision.id).due - 4;
for (const nextMail of [reminderTime + 1, reminderTime]) {
  const warning = reconcile({
    ...d,
    minutes: reminderTime,
    business: { ...d.business, nextMail },
  });
  const reminders = warning.business.mail.filter(
    (m) => m.deal === vision.id && m.title === "Sắp đến hạn",
  );
  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].time, reminderTime);
  assert.equal(warning.business.deals.find((c) => c.id === vision.id).reminded, true);
  if (nextMail > reminderTime) assert.equal(warning.business.mail[0].title, "Sắp đến hạn");
  else assert.notEqual(warning.business.mail[0].deal, vision.id);
  assert.equal(reconcile(warning), warning);
}
const late = act({ ...d, minutes: get(vision.id).due }, vision.id, "deliver");
assert.equal(late.cash, d.cash);
assert.equal(
  late.business.deals.find((c) => c.id === vision.id).status,
  "failed",
);
assert.deepEqual([0, 5, 15, 35, 70].map(tier), [0, 1, 2, 3, 4]);
console.log(
  "PASS thermal slowdown, power, under-target retrain, weights, reminders, deadline and company levels",
);
