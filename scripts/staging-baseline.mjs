// Some hosted tools assign a new timestamp when bootstrapping a fresh DB.
// Align only the disposable staging checkout, never rewrite database history.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { operator, failure } from "./operations.mjs";

const original = "20261226171028";
export function alignBaseline(rows, root = ".") {
  if (!rows.length) return;
  if (rows.length !== 1) throw Error("Duplicate baseline");
  const [{ version, digest }] = rows;
  if (version === original) return;
  if (!/^\d{14}$/.test(version)) throw Error("Invalid baseline version");
  const file = (v) => join(root, "supabase/migrations", v + "_online_world.sql");
  const sql = readFileSync(join(root, "scripts/runtime-role.sql"), "utf8")
    .replace(/^begin;\n/m, "")
    .replace(/^commit;\n/m, "") + "\n" + readFileSync(file(original), "utf8");
  if (createHash("sha256").update(sql).digest("hex") !== digest || existsSync(file(version)))
    throw Error("Hosted bootstrap differs from the reviewed SQL");
  writeFileSync(file(version), sql, { flag: "wx" });
  unlinkSync(file(original));
  console.log("Verified staging bootstrap", version);
}

async function run() {
  const env = process.env;
  if (env.GITHUB_ACTIONS !== "true" || env.APP_ENV !== "staging" || env.GITHUB_REF !== "refs/heads/develop")
    throw Error("Only for a temporary staging checkout");
  const db = operator();
  await db.connect();
  try {
    const { rows: [target] } = await db.query(
      "select to_regclass('supabase_migrations.schema_migrations') is not null as ready",
    );
    if (!target.ready) return;
    const { rows } = await db.query(
      `select version, case when cardinality(statements) = 1 then
         encode(sha256(convert_to(statements[1], 'UTF8')), 'hex') end as digest
       from supabase_migrations.schema_migrations where name = 'online_world'`,
    );
    alignBaseline(rows);
  } finally {
    await db.end();
  }
}
if (import.meta.main) await run().catch(failure);
