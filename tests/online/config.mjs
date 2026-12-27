// Offline validation only. Reserved test domains never receive network requests.
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { clientPolicy } from "../../scripts/client-config.mjs";
const publicKey = "sb_publishable_" + "X".repeat(32);
const project = "p".repeat(20);
const env = {
  PATH: process.env.PATH,
  NODE_ENV: "production",
  APP_ENV: "production",
  VITE_SUPABASE_PUBLISHABLE_KEY: publicKey,
  VITE_SUPABASE_URL: "https://" + project + ".supabase.co",
  SUPABASE_PROJECT_REF: project,
  VITE_API_URL: "https://api.example.test/api/v1",
  VITE_WORLD_WS_URL: "wss://api.example.test",
  CLIENT_URL: "https://game.example.test",
  GITHUB_REF: "refs/heads/main",
  CLOUDFLARE_ACCOUNT_ID: "c".repeat(32),
  CF_PAGES_PROJECT: "qa",
  RAILWAY_PROJECT_ID: "qa-project",
  RAILWAY_SERVICE_ID: "qa-service",
  RAILWAY_ENVIRONMENT_ID: "qa-environment",
};
const gate = (vars = {}, ...options) =>
  spawnSync(process.execPath, ["scripts/gate.mjs", ...options], { env: { ...env, ...vars } })
    .status;
for (const patch of [
  { VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_" + "X".repeat(32) },
  { VITE_SECRET_KEY: "reject" },
  { VITE_API_URL: "http://localhost:2567/api/v1" },
  { VITE_WORLD_WS_URL: "wss://unrelated.invalid" },
  { VITE_SUPABASE_URL: "https://user:pw@example.test" },
])
  assert.throws(() => clientPolicy({ ...env, ...patch }));
const headers = clientPolicy(env);
assert.ok(headers["Content-Security-Policy"].includes(env.VITE_WORLD_WS_URL));
assert.ok(!headers["Content-Security-Policy"].includes("unsafe-eval"));
assert.equal(gate(), 0);
const staging = {
  GITHUB_REF: "refs/heads/develop",
  APP_ENV: "staging",
  CLIENT_URL: "https://staging.example.test",
  VITE_API_URL: "https://api-staging.example.test/api/v1",
  VITE_WORLD_WS_URL: "wss://api-staging.example.test",
};
assert.equal(gate(staging), 0);
assert.equal(gate({ ...staging, CLIENT_URL: "https://review.qa.pages.dev" }, "--preview"), 0);
for (const mismatch of [
  { GITHUB_REF: "refs/heads/develop" },
  { SUPABASE_PROJECT_REF: "other" },
  { APP_ENV: "staging" },
  { CLIENT_URL: staging.CLIENT_URL },
  { CF_PAGES_PROJECT: "" },
  { RAILWAY_PROJECT_ID: "" },
])
  assert.notEqual(gate(mismatch), 0);
assert.notEqual(gate({ ...staging, CLIENT_URL: "https://other.qa.pages.dev" }, "--preview"), 0);
const server = {
  ...env,
  SUPABASE_URL: env.VITE_SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY: publicKey,
  SUPABASE_SECRET_KEY: "sb_secret_" + "X".repeat(32),
  CLIENT_ORIGINS: env.CLIENT_URL,
  DATABASE_URL:
    "postgresql://garage_login:placeholder@db." + project + ".supabase.co:5432/postgres",
};
const accepts = (patch) =>
  spawnSync(process.execPath, ["server/config.ts"], { env: { ...server, ...patch } }).status === 0;
assert.ok(accepts({}));
assert.ok(
  accepts({
    DATABASE_URL:
      "postgresql://garage_login." +
      project +
      ":placeholder@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres",
  }),
);
for (const patch of [
  { CLIENT_ORIGINS: "*" },
  { CLIENT_ORIGINS: staging.CLIENT_URL },
  { WORLD_CAPACITY: 9 },
  { WORLD_CAPACITY: 3 },
  { GARAGE_CAPACITY: 0 },
  { NODE_ENV: "development" },
  { SUPABASE_URL: "https://foreign.supabase.co" },
  { DATABASE_URL: server.DATABASE_URL + "?sslmode=disable" },
  { DATABASE_URL: server.DATABASE_URL.replace("5432", "6543") },
  { DATABASE_URL: server.DATABASE_URL.replace("garage_login", "postgres") },
])
  assert.equal(accepts(patch), false);
console.log(
  "Production, staging, preview, environment isolation, credential policy and capacity checks passed",
);
