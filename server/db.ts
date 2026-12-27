import { ZodError } from "zod";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";
import { env, local, bucket } from "./config";
import { stagingArchive } from "./archive";
import { metrics, log, code } from "./observability";
import { Fault, ensure } from "./validation";
export type DB = pg.PoolClient;
export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: local
    ? undefined
    : {
        rejectUnauthorized: true,
        ca: env.DB_CA_BASE64 ? Buffer.from(env.DB_CA_BASE64, "base64").toString() : undefined,
      },
  application_name: "build-an-ai-" + env.APP_ENV,
  max: env.DB_POOL_SIZE,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
  statement_timeout: 6000,
  idle_in_transaction_session_timeout: 10000,
});
pool.on("error", (e) => {
  metrics.queryFailures++;
  log("error", "database_connection", { code: code(e) });
});
export async function transaction<T>(fn: (db: DB) => Promise<T>): Promise<T> {
  const db = await pool.connect().catch((e) => {
    metrics.queryFailures++;
    throw e;
  });
  let broken = false;
  try {
    await db.query(
      "begin; set local role world_server; set local search_path to pg_catalog,game; set local lock_timeout=4000; set local statement_timeout=6000; set local idle_in_transaction_session_timeout=20000",
    );
    const value = await fn(db);
    await db.query("commit");
    return value;
  } catch (e) {
    await db.query("rollback").catch(() => {
      broken = true;
    });
    if (!(e instanceof Fault) && !(e instanceof ZodError) && code(e) !== "23505")
      metrics.queryFailures++;
    throw e;
  } finally {
    db.release(broken);
  }
}
export async function audit(db: DB, id: string, action: string, result = "ok", key?: string) {
  await db.query("insert into audit(actor,action,outcome,request_id) values ($1,$2,$3,$4)", [
    id,
    action,
    result,
    key,
  ]);
}
const options = {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  global: {
    fetch: (url: RequestInfo | URL, init?: RequestInit) =>
      fetch(url, { ...init, signal: AbortSignal.timeout(10000) }),
  },
};
export const auth = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, options).auth;
const store = env.SUPABASE_SECRET_KEY
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, options).storage
  : null;
const relay =
  env.APP_ENV === "staging" && env.ARCHIVE_TOKEN && !store
    ? stagingArchive(env.SUPABASE_URL, env.ARCHIVE_TOKEN)
    : null;
const storage = relay ?? store?.from(bucket);
if (!storage) throw Error("Missing archive configuration");
export const archive = storage;
export async function checkStorage() {
  if (!store) {
    ensure(relay && (await relay.check()), 503, "Kho sao lưu chưa sẵn sàng");
    return;
  }
  let { data, error } = await store.getBucket(bucket);
  if (!data && error?.message.toLowerCase().includes("not found")) {
    await store.createBucket(bucket, {
      public: false,
      fileSizeLimit: 4 * 1024 * 1024,
      allowedMimeTypes: ["application/json"],
    });
    data = (await store.getBucket(bucket)).data;
  }
  ensure(data && !data.public, 503, "Kho sao lưu chưa sẵn sàng");
}
export async function checkLogin() {
  if (local) return;
  const result =
    await pool.query(`select current_user='garage_login' and not rolsuper and not rolbypassrls
   and not rolcreaterole and not rolcreatedb and not rolinherit
   and pg_has_role(current_user,'world_server','MEMBER') as allowed
   from pg_catalog.pg_roles where rolname=current_user`);
  ensure(result.rows[0]?.allowed, 503, "Incorrect application role");
}
export async function checkDB() {
  await transaction(async (db) => {
    await db.query("select revision from player_saves limit 0");
  });
}
