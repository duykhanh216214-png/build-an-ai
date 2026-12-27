// The schema dump and its list of storage references share one PostgreSQL snapshot.
// Never places database password, storage credentials or a decryption key in argv.
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  openSync,
  closeSync,
  linkSync,
} from "node:fs";
import { join, resolve, dirname } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { operator, storage, failure, local } from "./operations.mjs";
import { checkKey, sha256, countRows, verify } from "./snapshot.mjs";
const env = process.env;
process.umask(0o077);
function dump(snapshot, dir) {
  const common = [
    "--no-password",
    "--format=custom",
    "--schema=game",
    "--snapshot=" + snapshot,
    "--lock-wait-timeout=10s",
  ];
  const file = openSync(join(dir, "game.dump"), "wx");
  const stdio = ["ignore", file, "pipe"];
  try {
    if (local && env.DEV_DATABASE_CONTAINER) {
      if (!/^supabase_db_[\w-]+$/.test(env.DEV_DATABASE_CONTAINER)) throw Error("DB container");
      execFileSync(
        "docker",
        [
          "exec",
          "-u",
          "postgres",
          env.DEV_DATABASE_CONTAINER,
          "pg_dump",
          "-U",
          "postgres",
          "-d",
          "postgres",
          ...common,
        ],
        { stdio },
      );
    } else {
      const url = new URL(env.DATABASE_ADMIN_URL || env.DATABASE_URL);
      const settings = {
        PATH: env.PATH,
        PGHOST: url.hostname,
        PGPORT: url.port || "5432",
        PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
        PGUSER: decodeURIComponent(url.username),
        PGPASSWORD: decodeURIComponent(url.password),
        PGSSLMODE: local ? "disable" : "verify-full",
        PGCONNECT_TIMEOUT: "10",
        PGAPPNAME: "garage-backup",
      };
      if (!local) {
        if (!env.DB_CA_BASE64) throw Error("Backup requires trusted CA");
        settings.PGSSLROOTCERT = join(dir, "..", "ca.crt");
        writeFileSync(settings.PGSSLROOTCERT, Buffer.from(env.DB_CA_BASE64, "base64"));
      }
      execFileSync("pg_dump", common, { env: settings, stdio });
    }
  } finally {
    closeSync(file);
  }
}
async function run() {
  const fingerprint = env.BACKUP_RECIPIENT?.toUpperCase();
  if (!/^([A-F0-9]{40}|[A-F0-9]{64})$/.test(fingerprint ?? ""))
    throw Error("Use the complete backup key fingerprint");
  const out = resolve(env.BACKUP_DIR || "backups");
  mkdirSync(out, { recursive: true });
  const dest = join(
    out,
    "garage-" + env.APP_ENV + "-" + new Date().toISOString().replace(/[:.]/g, "-") + ".tar.gpg",
  );
  const temp = mkdtempSync(join(tmpdir(), "garage-snapshot-"));
  try {
    const dir = join(temp, "snapshot");
    mkdirSync(join(dir, "objects"), { recursive: true });
    const db = operator();
    await db.connect();
    let objects, counts, created;
    try {
      await db.query("begin isolation level repeatable read read only");
      const {
        rows: [start],
      } = await db.query(
        "select now() as created, to_regclass('game.player_saves') is not null as populated",
      );
      const hasGame = start.populated;
      if (!hasGame && env.ALLOW_FIRST_INSTALL === "yes") {
        const {
          rows: [empty],
        } = await db.query(
          "select not exists(select from pg_namespace where nspname='game') as fresh",
        );
        if (empty.fresh) {
          console.log("Verified first install. No game schema to archive.");
          return;
        }
      }
      created = start.created;
      const {
        rows: [{ snapshot }],
      } = await db.query("select pg_export_snapshot() as snapshot");
      dump(snapshot, dir);
      counts = await countRows(db);
      objects = (
        await db.query(
          "select object_key as key,digest from game.migration_records where object_key is not null order by object_key",
        )
      ).rows;
      await db.query("commit");
    } finally {
      await db.end();
    }
    const files = storage();
    for (const { key, digest } of objects) {
      checkKey(key, digest);
      const { data } = await files.download(key);
      if (!data) throw Error("Missing private file");
      const file = join(dir, "objects", key);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(await data.arrayBuffer()), { flag: "wx" });
    }
    const manifest = {
      version: 1,
      project: local ? "development" : env.CONFIRM_PROJECT,
      created,
      counts,
      database: await sha256(join(dir, "game.dump")),
      objects,
    };
    writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
    await verify(dir);
    const tar = join(temp, "snapshot.tar");
    execFileSync("tar", ["-cf", tar, "-C", dir, "manifest.json", "game.dump", "objects"], {
      stdio: "pipe",
    });
    // Publish only a complete, encrypted archive. Exclusive link prevents replacement.
    const part = dest + ".partial";
    try {
      execFileSync(
        "gpg",
        [
          "--batch",
          "--trust-model",
          "always",
          "--encrypt",
          "--recipient",
          fingerprint,
          "--output",
          part,
          tar,
        ],
        { stdio: "pipe" },
      );
      linkSync(part, dest);
    } finally {
      rmSync(part, { force: true });
    }
    const hash = await sha256(dest);
    writeFileSync(dest + ".sha256", hash + "  " + dest.split("/").at(-1) + "\n", { flag: "wx" });
    console.log("Encrypted database and", objects.length, "private objects. SHA-256", hash);
  } finally {
    rmSync(temp, { recursive: true });
  }
}
await run().catch(failure);
