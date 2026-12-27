import { createHash } from "node:crypto";
import { createReadStream, readFileSync } from "node:fs";
import { join } from "node:path";

export async function sha256(file) {
  const hash = createHash("sha256");
  for await (const part of createReadStream(file)) hash.update(part);
  return hash.digest("hex");
}
export async function countRows(db) {
  const { rows } = await db.query(
    "select tablename from pg_tables where schemaname='game' order by tablename",
  );
  const counts = {};
  for (const { tablename } of rows) {
    if (!/^[a-z][a-z0-9_]*$/.test(tablename)) throw Error("Table name");
    const res = await db.query("select count(*) as n from game." + tablename);
    counts[tablename] = Number(res.rows[0].n);
  }
  if (!("player_saves" in counts && "transactions" in counts && "migration_records" in counts))
    throw Error("Missing schema");
  return counts;
}
export function checkKey(key, digest) {
  if (!/^[a-f0-9-]{36}\/[a-f0-9]{64}\.json$/.test(key) || key.slice(37, 101) !== digest)
    throw Error("Invalid archive key");
}
// Operate on an authenticated, privately extracted backup only.
export async function verify(dir) {
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  if (
    manifest.version !== 1 ||
    !manifest.project ||
    manifest.database !== (await sha256(join(dir, "game.dump")))
  )
    throw Error("Database checksum");
  for (const { key, digest } of manifest.objects) {
    checkKey(key, digest);
    if ((await sha256(join(dir, "objects", key))) !== digest) throw Error("Storage checksum");
  }
  return manifest;
}
