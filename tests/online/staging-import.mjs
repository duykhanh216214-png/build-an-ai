// Verify intake on staging without giving CI the power to approve a save.
import assert from "node:assert/strict";
import { run, admin } from "./client.mjs";
import { fresh } from "../../server/simulation.ts";
import { digest } from "../../server/legacy.ts";
await run(async (make) => {
  const p = await make({ start: false });
  const state = JSON.parse(JSON.stringify(fresh(Date.now())));
  const key = p.id + "/" + digest(state) + ".json";
  const bucket = admin.storage.from("garage-imports");
  try {
    await p.request("/import", { ...state, cash: -1 }, 422);
    await p.request("/import", state);
    await p.request("/import", state);
    const pending = await p.request("/me");
    assert.equal(pending.migration, "review");
    assert.equal(pending.state, null);
    await p.request("/bootstrap", { mode: "import" }, 403);
    const object = await bucket.download(key);
    assert.equal(digest(JSON.parse(await object.data.text())), digest(state));
    console.log("Migration inbox, duplicate protection, digest and review passed");
  } finally {
    const { error } = await bucket.remove([key]);
    assert.ok(!error);
  }
});
