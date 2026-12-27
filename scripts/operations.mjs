import pg from "pg";
import { createClient } from "@supabase/supabase-js";
const env = process.env;
export const local = env.APP_ENV === "development";
const loopback = (url) => ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
export function operator() {
  const connectionString = env.DATABASE_ADMIN_URL || (local && env.DATABASE_URL);
  if (!connectionString || !["development", "staging", "production"].includes(env.APP_ENV))
    throw Error("Set APP_ENV and a dedicated DATABASE_ADMIN_URL");
  const url = new URL(connectionString);
  if (
    local !== loopback(connectionString) ||
    local !== loopback(env.SUPABASE_URL) ||
    url.search ||
    (!local && !env.SUPABASE_URL.startsWith("https://"))
  )
    throw Error("Check the deployment target");
  if (!local) {
    const ref = env.CONFIRM_PROJECT;
    const direct = url.hostname === "db." + ref + ".supabase.co";
    const session =
      url.hostname.endsWith(".pooler.supabase.com") && url.username.endsWith("." + ref);
    if (
      !ref ||
      env.SUPABASE_URL !== "https://" + ref + ".supabase.co" ||
      !(direct || session) ||
      (url.port && url.port !== "5432")
    )
      throw Error("Confirm the exact target project ref");
  }
  return new pg.Client({
    connectionString,
    application_name: "garage-operations",
    ssl: local
      ? undefined
      : {
          rejectUnauthorized: true,
          ca: env.DB_CA_BASE64 ? Buffer.from(env.DB_CA_BASE64, "base64").toString() : undefined,
        },
  });
}
export function storage() {
  const store = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return store.storage.from("garage-imports");
}
export function failure(err) {
  console.error(
    "Operation aborted.",
    /^[0-9A-Z_]{2,16}$/.test(err?.code) ? err.code : "Review inputs, access and connectivity.",
  );
  process.exitCode = 1;
}
