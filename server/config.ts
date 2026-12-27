import { z } from "zod";
const config = z
  .object({
    NODE_ENV: z.enum(["production", "development", "test"]),
    APP_ENV: z.enum(["production", "staging", "development"]),
    PORT: z.coerce.number().int().min(1).max(65535).default(2567),
    LOG_LEVEL: z.enum(["info", "warn", "error"]).default("info"),
    SUPABASE_URL: z.url(),
    SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
    SUPABASE_SECRET_KEY: z.string().min(20).optional(),
    ARCHIVE_TOKEN: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{43,128}$/)
      .optional(),
    CF_PAGES_PROJECT: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//),
    CLIENT_ORIGINS: z.string().trim().min(1),
    WORLD_CAPACITY: z.coerce.number().int().min(4).max(8).default(8),
    GARAGE_CAPACITY: z.coerce.number().int().min(2).max(16).default(6),
    DB_POOL_SIZE: z.coerce.number().int().min(2).max(60).default(12),
    DB_CA_BASE64: z.string().optional(),
  })
  .safeParse(process.env);
if (!config.success)
  throw new Error("Invalid environment: " + config.error.issues.map((i) => i.path[0]).join(", "));
export const env = config.data;
export const local = env.APP_ENV === "development";
export const origins = env.CLIENT_ORIGINS.split(",").map((x) => x.trim());
export const bucket = "garage-imports";
if (
  env.ARCHIVE_TOKEN
    ? env.APP_ENV !== "staging" || env.SUPABASE_SECRET_KEY !== undefined
    : !env.SUPABASE_SECRET_KEY
)
  throw Error("Set a single storage credential for the current environment");
const pages = env.CF_PAGES_PROJECT && "https://" + env.CF_PAGES_PROJECT + ".pages.dev";
const dbUrl = new URL(env.DATABASE_URL);
const supa = new URL(env.SUPABASE_URL);
const ref = supa.hostname.split(".")[0];
const direct = dbUrl.hostname === "db." + ref + ".supabase.co" && dbUrl.username === "garage_login";
const pooler =
  dbUrl.hostname.endsWith(".pooler.supabase.com") && dbUrl.username === "garage_login." + ref;
if (
  !local &&
  (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(env.SUPABASE_URL) ||
    !(pooler || direct) ||
    (dbUrl.port && dbUrl.port !== "5432") ||
    dbUrl.pathname !== "/postgres" ||
    dbUrl.hash ||
    !env.SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_") ||
    (env.SUPABASE_SECRET_KEY !== undefined && !env.SUPABASE_SECRET_KEY.startsWith("sb_secret_")) ||
    (env.APP_ENV === "production" && origins.some((x) => !x.startsWith("https://game."))) ||
    (env.APP_ENV === "staging" &&
      !origins.some((x) => x.startsWith("https://staging.") || x === pages)))
)
  throw new Error("Project ref, session pooler, application role or public origins do not match");
if (
  origins.some((s) => s !== new URL(s).origin || !s.startsWith(local ? "http" : "https://")) ||
  new URL(env.SUPABASE_URL).origin !== env.SUPABASE_URL ||
  (!local &&
    (env.NODE_ENV !== "production" ||
      !env.SUPABASE_URL.startsWith("https://") ||
      dbUrl.search ||
      !dbUrl.password ||
      /^postgres($|\.)/.test(dbUrl.username))) ||
  env.SUPABASE_PUBLISHABLE_KEY === env.SUPABASE_SECRET_KEY
)
  throw new Error("Check origins, deployment mode and application database login");
export const runtime = { stopping: false, ready: false };
