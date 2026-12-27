import { operator, storage } from "../../scripts/operations.mjs";
import { verify, sha256, countRows } from "../../scripts/snapshot.mjs";
import { fresh } from "../../server/simulation.ts";
import { digest } from "../../server/legacy.ts";
import { local, env, run } from "./client.mjs";
import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  openSync,
  closeSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import pg from "pg";

if (
  !local ||
  env.DATABASE_ADMIN_URL ||
  !["localhost", "127.0.0.1"].includes(new URL(env.DATABASE_URL).hostname)
)
  throw Error("Only run a recovery drill in isolated development");
const dir = mkdtempSync(join(tmpdir(), "garage-drill-"));
const vars = {
  ...env,
  DEV_DATABASE_CONTAINER: "supabase_db_build-an-ai",
  GNUPGHOME: join(dir, "gpg"),
  BACKUP_DIR: join(dir, "backup"),
  RESTORE_SOURCE: "development",
  CONFIRM_UPLOAD: "missing-only",
};
const gpg = (...args) =>
  execFileSync("gpg", ["--batch", ...args], { env: vars, encoding: "utf8", stdio: "pipe" });
const job = (file, args = [], status = 0) => {
  const op = spawnSync(process.execPath, ["scripts/" + file + ".mjs", ...args], {
    env: vars,
    timeout: 90000,
    encoding: "utf8",
  });
  assert.equal(op.status, status, op.stderr);
  console.log(op.stdout.trim());
};
async function drill(db, archive, owner) {
  const target = "drill_" + randomUUID().replaceAll("-", "");
  const source = new URL(env.DATABASE_URL);
  source.pathname = "/" + target;
  const copy = new pg.Client({ connectionString: source.toString() });
  await db.query("create database " + target + " template template0");
  try {
    await copy.connect();
    // Production recovery restores Supabase Auth via managed PITR first.
    // Isolated local drill only needs the foreign key target and session columns.
    await copy.query(
      "create schema auth; create table auth.users(id uuid primary key, email_confirmed_at timestamptz, deleted_at timestamptz,is_anonymous boolean,banned_until timestamptz); create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz)",
    );
    const profiles = await db.query("select id from game.profiles");
    await copy.query("insert into auth.users(id) select unnest($1::uuid[])", [
      profiles.rows.map((x) => x.id),
    ]);
    const fd = openSync(join(dir, "game.dump"), "r");
    try {
      execFileSync(
        "docker",
        [
          "exec",
          "-i",
          "-u",
          "postgres",
          vars.DEV_DATABASE_CONTAINER,
          "pg_restore",
          "--single-transaction",
          "--exit-on-error",
          "--no-owner",
          "-U",
          "postgres",
          "-d",
          target,
        ],
        { stdio: [fd, "pipe", "pipe"] },
      );
    } finally {
      closeSync(fd);
    }
    assert.deepEqual(await countRows(copy), archive.counts);
    const saved = await copy.query(
      "select s.state, s.balance_cents, (select count(*) from game.transactions t where t.owner=s.owner) receipts from game.player_saves s where s.owner=$1",
      [owner],
    );
    assert.equal(saved.rows[0].state.orders.length, 1);
    assert.equal(+saved.rows[0].balance_cents, 149400);
    assert.equal(+saved.rows[0].receipts, 2);
    const rls = await copy.query(
      "select bool_and(rowsecurity) as enabled from pg_tables where schemaname='game'",
    );
    assert.equal(rls.rows[0].enabled, true);
    console.log(
      "Restored",
      Object.keys(archive.counts).length,
      "tables in separate DB. Counts, RLS, order, balance and receipts match",
    );
  } finally {
    await copy.end();
    await db.query("drop database " + target);
  }
}
try {
  mkdirSync(vars.GNUPGHOME, { mode: 0o700 });
  gpg(
    "--pinentry-mode",
    "loopback",
    "--passphrase",
    "",
    "--quick-generate-key",
    "Garage QA <local@example.test>",
    "default",
    "default",
    "1d",
  );
  vars.BACKUP_RECIPIENT = gpg("--with-colons", "--list-keys")
    .split("\n")
    .find((l) => l.startsWith("fpr:"))
    .split(":")[9];
  await run(async (make) => {
    const host = await make(),
      importer = await make({ start: false }),
      files = storage(),
      db = operator();
    const raw = JSON.parse(JSON.stringify(fresh(Date.now())));
    const hash = digest(raw),
      path = importer.id + "/" + hash + ".json";
    await db.connect();
    try {
      await host.enter(host.id);
      await host.request("/command", {
        key: randomUUID(),
        revision: 0,
        action: { kind: "buy", cart: { ac2: 1 } },
      });
      await importer.request("/import", raw);
      job("backup");
      const list = readdirSync(vars.BACKUP_DIR);
      const encrypted = join(
        vars.BACKUP_DIR,
        list.find((x) => x.endsWith(".tar.gpg")),
      );
      assert.equal(list.length, 2);
      assert.equal(
        await sha256(encrypted),
        readFileSync(encrypted + ".sha256", "utf8").split(" ")[0],
      );
      const tar = join(dir, "snapshot.tar");
      gpg("--output", tar, "--decrypt", encrypted);
      execFileSync("tar", ["-xf", tar, "-C", dir]);
      const manifest = await verify(dir);
      assert.ok(manifest.objects.some((o) => o.key === path && o.digest === hash));
      await drill(db, manifest, host.id);
      job("restore-files", [dir]);
      assert.equal((await files.remove([path])).error, null);
      job("restore-files", [dir, "--check-target"], 2);
      job("restore-files", [dir, "--restore-missing"]);
      job("restore-files", [dir, "--restore-missing"]);
      assert.equal(digest(JSON.parse(await (await files.download(path)).data.text())), hash);
      writeFileSync(join(dir, "objects", path), "{}");
      await assert.rejects(verify(dir), /Storage checksum/);
      writeFileSync(join(dir, "game.dump"), "invalid");
      await assert.rejects(verify(dir), /Database checksum/);
      console.log(
        "Verified GPG encryption, restore of a missing Storage file, no overwrite, detection of corruption",
      );
    } finally {
      await db.end();
      await files.remove([path]);
    }
  });
} finally {
  spawnSync("gpgconf", ["--kill", "all"], { env: vars });
  rmSync(dir, { recursive: true });
}
