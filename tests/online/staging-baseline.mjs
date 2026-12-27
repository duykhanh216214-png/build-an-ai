import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { alignBaseline } from "../../scripts/staging-baseline.mjs";
import { createHash } from "node:crypto";

const root = mkdtempSync(join(tmpdir(), "staging-baseline-"));
const file = (v) => join(root, "supabase/migrations", v + "_online_world.sql");
const source = file("20261226171028");
const row = {
  version: "20261227030030",
  digest: "eed5434577fa5d0b45bdc6ff91e59500a41d7d8803fa5966fc6e347db990c93c",
};
try {
  for (const dir of ["supabase/migrations", "scripts"]) mkdirSync(join(root, dir), { recursive: true });
  writeFileSync(source, readFileSync("supabase/migrations/20261226171028_online_world.sql"));
  writeFileSync(join(root, "scripts/runtime-role.sql"), readFileSync("scripts/runtime-role.sql"));
  alignBaseline([], root);
  alignBaseline([{ version: "20261226171028" }], root);
  assert.throws(() => alignBaseline([row, row], root));
  assert.throws(() => alignBaseline([{ ...row, version: "../unsafe" }], root));
  assert.throws(() => alignBaseline([{ ...row, digest: "bad" }], root));
  assert.ok(existsSync(source));
  alignBaseline([row], root);
  assert.equal(createHash("sha256").update(readFileSync(file(row.version))).digest("hex"), row.digest);
  assert.ok(!existsSync(source));
} finally {
  rmSync(root, { recursive: true, force: true });
}
