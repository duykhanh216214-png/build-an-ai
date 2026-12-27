// Fail before migrations when a protected Environment is incomplete or mixed.
import { clientPolicy } from "./client-config.mjs";
const env = process.env;
const preview = process.argv.includes("--preview");
const required = [
  "APP_ENV",
  "CLIENT_URL",
  "SUPABASE_PROJECT_REF",
  "CF_PAGES_PROJECT",
  "CLOUDFLARE_ACCOUNT_ID",
];
if (!preview) required.push("RAILWAY_PROJECT_ID", "RAILWAY_SERVICE_ID", "RAILWAY_ENVIRONMENT_ID");
if (!required.every((k) => env[k] && /^[a-zA-Z0-9:._/-]+$/.test(env[k])))
  throw Error("Incomplete deployment target");
clientPolicy(env);
const stage = env.APP_ENV === "staging";
const client = new URL(env.CLIENT_URL);
const host = preview
  ? new URL(env.VITE_API_URL).hostname.replace(/^api-staging\./, "")
  : client.hostname.replace(stage ? /^staging\./ : /^game\./, "");
const api = stage ? "api-staging" : "api";
// Free hosting uses independent, explicitly configured Pages and Railway hostnames.
const useProvider = stage && !!env.STAGING_API_HOST;
const validTarget = useProvider
  ? /^[a-z0-9-]+\.up\.railway\.app$/.test(env.STAGING_API_HOST) &&
    env.CLIENT_URL ===
      "https://" + (preview ? "review." : "") + env.CF_PAGES_PROJECT + ".pages.dev" &&
    env.VITE_API_URL === "https://" + env.STAGING_API_HOST + "/api/v1"
  : host !== client.hostname && env.VITE_API_URL === "https://" + api + "." + host + "/api/v1";
if (
  preview &&
  (!stage || env.CLIENT_URL !== "https://review." + env.CF_PAGES_PROJECT + ".pages.dev")
)
  throw Error("Preview must use the exact review branch alias");
if (
  !/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID) ||
  !/^([a-z0-9-]+)$/.test(env.CF_PAGES_PROJECT) ||
  !["production", "staging"].includes(env.APP_ENV) ||
  !validTarget ||
  env.CLIENT_URL !== client.origin ||
  client.protocol !== "https:" ||
  env.VITE_SUPABASE_URL !== "https://" + env.SUPABASE_PROJECT_REF + ".supabase.co" ||
  env.GITHUB_REF !== (stage ? "refs/heads/develop" : "refs/heads/main")
)
  throw Error("Mismatch between environment, branch and endpoint settings");
console.log("Validated deployment target", env.APP_ENV);
