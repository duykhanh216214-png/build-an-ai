import { local, env } from "./client.mjs";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
if (!local || !["localhost", "127.0.0.1"].includes(new URL(env.DATABASE_URL).hostname))
  throw Error("Development only");
const id = "qa_" + randomUUID().replaceAll("-", "");
const db = new pg.Client({ connectionString: env.DATABASE_URL });
const script = readFileSync("scripts/runtime-role.sql", "utf8").replaceAll("garage_login", id);
await db.connect();
try {
  // Run the real provisioning SQL under an ephemeral role, including the idempotent path.
  await db.query("begin");
  await db.query(script.replace("begin;", "").replace("commit;", ""));
  await db.query(script.replace("begin;", "").replace("commit;", ""));
  const {
    rows: [r],
  } = await db.query(
    `select
   pg_has_role($1,'world_server','MEMBER') as member,
   pg_has_role($1,'world_server','SET') as can_set,
   has_table_privilege($1,'game.player_saves','UPDATE') as direct_write,
   has_table_privilege('world_server','game.player_saves','UPDATE') as authorized,
   has_column_privilege('world_server','game.profiles','locked','UPDATE') as unlock,
   has_table_privilege('world_server','auth.users','SELECT') as auth_access,
   has_table_privilege('world_server','game.transactions','UPDATE,DELETE') as edit_ledger,
   has_table_privilege('world_server','game.audit','UPDATE,DELETE') as edit_audit`,
    [id],
  );
  assert.deepEqual(r, {
    member: true,
    can_set: true,
    direct_write: false,
    authorized: true,
    unlock: false,
    auth_access: false,
    edit_ledger: false,
    edit_audit: false,
  });
  console.log(
    "Runtime role can SET ROLE but cannot inherit privileges, read Auth, unlock an account or change audit and receipts",
  );
} finally {
  await db.query("rollback");
  await db.end();
}
