import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { verify } from "./snapshot.mjs";
import { storage, operator, failure } from "./operations.mjs";
const [dir, mode = "--verify"] = process.argv.slice(2);
async function restore() {
  const manifest = await verify(dir);
  if (mode === "--verify") {
    console.log("Verified database digest and", manifest.objects.length, "Storage object digests");
    return;
  }
  if (!["--check-target", "--restore-missing"].includes(mode)) throw Error("Unknown operation");
  const apply = mode === "--restore-missing";
  if (
    process.env.RESTORE_SOURCE !== manifest.project ||
    (apply && process.env.CONFIRM_UPLOAD !== "missing-only")
  )
    throw Error("Check source and destination");
  const db = operator();
  await db.connect();
  const files = storage();
  let uploaded = 0,
    missing = 0;
  try {
    const keys = await db.query(
      "select object_key,digest from game.migration_records where object_key is not null",
    );
    const available = new Map(manifest.objects.map((o) => [o.key, o.digest]));
    for (const row of keys.rows)
      if (available.get(row.object_key) !== row.digest) throw Error("Inconsistent recovery point");
    // Do not resurrect deleted player files, overwrite data or change visibility.
    for (const { object_key: key, digest } of keys.rows) {
      const get = () => files.download(key);
      let response = await get();
      if (!response.data) {
        if (
          ![404, "404"].includes(response.error?.statusCode) &&
          !/not found/i.test(response.error?.message ?? "")
        )
          throw Error("Storage access");
        missing++;
        if (!apply) continue;
        const { error } = await files.upload(key, readFileSync(join(dir, "objects", key)), {
          contentType: "application/json",
          upsert: false,
        });
        if (error) throw Error("Upload failed");
        response = await get();
        uploaded++;
      }
      if (
        !response.data ||
        createHash("sha256")
          .update(Buffer.from(await response.data.arrayBuffer()))
          .digest("hex") !== digest
      )
        throw Error("Private object mismatch");
    }
    console.log(
      "Checked",
      keys.rowCount,
      "references. Missing",
      missing,
      "uploaded and verified",
      uploaded,
    );
    if (missing && !apply) process.exitCode = 2;
  } finally {
    await db.end();
  }
}
await restore().catch(failure);
