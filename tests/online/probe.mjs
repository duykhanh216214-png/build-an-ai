import { run, env, local } from "./client.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
if (!local) throw Error("Development only");
const frontend = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .trim()
    .split("\n")
    .map((l) => l.split("=")),
);
await run(async (make) => {
  const p = await make();
  const vars = {
    PATH: env.PATH,
    APP_ENV: "development",
    ...frontend,
    VITE_API_URL: "http://localhost:" + env.PORT + "/api/v1",
    VITE_WORLD_WS_URL: "ws://localhost:" + env.PORT,
    CLIENT_URL: "http://127.0.0.1:5173",
    SMOKE_EMAIL: p.email,
    SMOKE_PASSWORD: p.password,
  };
  execFileSync(process.execPath, ["scripts/probe.mjs"], { env: vars, stdio: "inherit" });
});
