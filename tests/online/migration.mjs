import { admin, env, run, local } from "./client.mjs";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
import { engine, demo } from "../../fleet-fixture.mjs";
import { restoreWorkshop } from "../../src/Workshop/system.ts";
import { reconcile } from "../../src/Business/contracts.ts";
import { digest, validateLegacy } from "../../server/legacy.ts";
if (!local) throw Error("Local migration test only");
const E = await engine();
const raw = JSON.parse(
  JSON.stringify(
    reconcile(restoreWorkshop({ ...demo(E, 3), runId: randomUUID(), stock: { r5: 2 } })),
  ),
);
validateLegacy(raw);
for (const bad of [
  { ...raw, stock: [] },
  { ...raw, stock: { ...raw.stock, unknown: 1 } },
  { ...raw, constructor: {} },
  { ...raw, workshop: { ...raw.workshop, wires: [{ ...raw.workshop.wires[0], cash: 500 }] } },
]) {
  assert.throws(() => validateLegacy(bad));
}
const db = new pg.Client({ connectionString: env.DATABASE_URL });
await db.connect();
try {
  await run(async (make) => {
    const p = await make({ start: false }),
      q = await make({ start: false });
    const hash = digest(raw),
      path = p.id + "/" + hash + ".json",
      bucket = admin.storage.from("garage-imports");
    try {
      await p.request("/import", { ...raw, cash: -1 }, 422);
      await p.request("/import", { ...raw, stock: { fake: 5 } }, 422);
      const bad = structuredClone(raw);
      bad.pc.mounted.cpu = "rubbish";
      await p.request("/import", bad, 422);
      await p.request("/import", raw);
      assert.equal((await p.request("/me")).migration, "review");
      await p.request("/bootstrap", { mode: "import" }, 403);
      await p.request("/bootstrap", { mode: "new" }, 409);
      const file = await bucket.download(path);
      assert.equal(digest(JSON.parse(await file.data.text())), hash);
      await q.request("/import", raw, 409);
      await db.query("begin; set local role world_server");
      await assert.rejects(
        db.query("update game.migration_records set state='approved' where owner=$1", [p.id]),
      );
      await db.query("rollback");
      const op = (...args) =>
        spawnSync(process.execPath, ["--import", "tsx", "scripts/review.mjs", ...args], {
          encoding: "utf8",
          timeout: 30000,
        });
      const inspection = op("inspect", p.id, hash);
      assert.equal(inspection.status, 0);
      assert.equal(JSON.parse(inspection.stdout).machines.length, 3);
      assert.notEqual(op("approve", p.id, hash).status, 0);
      assert.equal(op("approve", p.id, hash, "--confirm").status, 0);
      assert.notEqual(op("approve", p.id, hash, "--confirm").status, 0);
      const results = await Promise.all(
        [1, 2, 3].map(() =>
          p.request("/bootstrap", { mode: "import", settings: { hints: false } }),
        ),
      );
      assert.equal(results.filter((r) => r.replay).length, 2);
      const me = await p.request("/me");
      assert.equal(me.state.cash, raw.cash);
      assert.equal(me.migration, "committed");
      assert.deepEqual(me.state.stock, raw.stock);
      assert.deepEqual(me.state.pc, raw.pc);
      assert.deepEqual(me.state.os, raw.os);
      assert.deepEqual(me.state.business, raw.business);
      assert.equal(me.settings.hints, false);
      const {
        rows: [counts],
      } = await db.query(
        "select (select count(*) from game.pcs where owner=$1) pcs,(select count(*) from game.ai_models where owner=$1) models,(select count(*) from game.contracts where owner=$1) deals,(select count(*) from game.transactions where owner=$1) records",
        [p.id],
      );
      assert.equal(+counts.pcs, 3);
      assert.equal(+counts.models, 3);
      assert.equal(+counts.deals, raw.business.deals.length);
      assert.equal(+counts.records, 1);
      await p.enter(p.id);
      const updated = await p.request("/command", {
        key: randomUUID(),
        revision: 0,
        action: { kind: "buy", cart: { ac12: 1 } },
      });
      assert.equal(
        (await p.request("/bootstrap", { mode: "import" })).state.cash,
        updated.state.cash,
      );
      assert.equal((await p.request("/bootstrap", { mode: "new" })).revision, 1);
      console.log(
        "Invalid saves rejected, archive verified, no duplicate claims, runtime cannot approve, concurrent migration and replay safe, projections matched",
      );
    } finally {
      await bucket.remove([path, q.id + "/" + hash + ".json"]);
    }
  });
} finally {
  await db.end();
}
