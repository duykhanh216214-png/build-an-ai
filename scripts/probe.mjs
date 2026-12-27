// Checks are read-only for game data except explicit initialization of the dedicated monitor.
import { setTimeout as wait } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { Client } from "@colyseus/sdk";
import { clientPolicy } from "./client-config.mjs";
const env = process.env;
const api = env.VITE_API_URL,
  ws = env.VITE_WORLD_WS_URL,
  web = env.CLIENT_URL;
const sha = env.GITHUB_SHA || "v25-online";
const check = (ok, area) => {
  if (!ok) throw Error(area);
};
const read = async (url, options = {}) =>
  fetch(url, { ...options, redirect: "error", signal: AbortSignal.timeout(8000) });
async function deployCheck() {
  clientPolicy(Object.fromEntries(Object.entries(env).filter(([key]) => key.startsWith("VITE_"))));
  check(
    new URL(web).origin === web && new URL(api).protocol === new URL(web).protocol,
    "client URL",
  );
  const status = async (url) => read(new URL(url, api), { headers: { Origin: web } });
  const health = await status("/health");
  check(health.ok && health.headers.get("access-control-allow-origin") === web, "health or CORS");
  const data = await health.json();
  check(
    data.release === sha &&
      data.environment === env.APP_ENV &&
      data.authOrigin === env.VITE_SUPABASE_URL &&
      data.ok &&
      (await status("/ready")).ok,
    "API release or readiness",
  );
  if (process.argv.includes("--api-only")) return;
  const revision = await read(web + "/revision.txt?check=" + sha);
  check(revision.ok && (await revision.text()).trim() === sha, "frontend release");
  const page = await read(web + "/");
  check(page.ok, "index");
  const markup = await page.text();
  const path = markup.match(/src="(\/bundle\/[^"]+\.js)"/)?.[1];
  check(path && page.headers.get("content-security-policy")?.includes(ws), "client policy");
  const bundle = await read(web + path);
  check(bundle.ok && (await bundle.text()).includes(api), "JS bundle");
  for (const route of ["/auth", "/recover", "/login", "/garage/example"]) {
    const result = await read(web + route);
    check(result.ok && (await result.text()).includes(path), "SPA fallback");
  }
  if (process.argv.includes("--web-only")) return;
  check(env.SMOKE_EMAIL && env.SMOKE_PASSWORD, "dedicated monitor account");
  const auth = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }).auth;
  let room;
  try {
    const {
      data: { session },
    } = await auth.signInWithPassword({ email: env.SMOKE_EMAIL, password: env.SMOKE_PASSWORD });
    check(session, "login");
    const headers = {
      Origin: web,
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    };
    const me = await read(api + "/me", { headers });
    const state = await me.json();
    check(me.ok, "monitor access");
    if (process.argv.includes("--setup-monitor") && !state.state) {
      check(
        !state.migration && /^QA_[A-Za-z0-9_]{3,18}$/.test(env.SMOKE_USERNAME ?? ""),
        "dedicated account name",
      );
      if (!state.profile) {
        const { starter } = await import("../src/Online/protocol.ts");
        const created = await read(api + "/profile", {
          headers,
          method: "POST",
          body: JSON.stringify({
            username: env.SMOKE_USERNAME,
            bio: "",
            appearance: starter,
            publicAccess: false,
          }),
        });
        check(created.ok, "monitor profile");
      } else
        check(
          state.profile.username === env.SMOKE_USERNAME && !state.profile.publicAccess,
          "monitor identity",
        );
      const ready = await read(api + "/bootstrap", {
        headers,
        method: "POST",
        body: JSON.stringify({ mode: "new" }),
      });
      check(ready.ok, "monitor setup");
    } else
      check(
        state.profile?.id === session.user.id && state.state,
        "monitor account must already own a Garage",
      );
    const seat = await read(api + "/join", { headers, method: "POST", body: "{}" });
    check(seat.ok, "seat");
    room = await new Client(ws).consumeSeatReservation(await seat.json());
    room.reconnection.enabled = false;
    await new Promise((resolve, reject) => {
      const abort = setTimeout(() => reject(Error("socket timeout")), 9500);
      let admitted = false;
      room.onMessage("*", (event, payload) => {
        if (event === "roster")
          admitted =
            payload.members.some((x) => x.id === session.user.id) &&
            !payload.owner &&
            payload.capacity <= 8;
        if (event === "poses" && admitted && payload.byteLength > 0) {
          clearTimeout(abort);
          resolve();
        }
      });
    });
  } finally {
    if (room?.connection.isOpen) await room.leave();
    await auth.signOut({ scope: "local" });
  }
}
const timeout = setTimeout(() => {
  console.error("Deployment check timed out");
  process.exit(1);
}, 270000);
let retry = process.argv.includes("--wait") ? 36 : 1;
let complete = false;
while (retry-- > 0) {
  try {
    await deployCheck();
    console.log(
      "Release verified",
      sha,
      process.argv.includes("--api-only")
        ? "API"
        : process.argv.includes("--web-only")
          ? "API + Pages"
          : "API + Pages + authenticated WebSocket",
    );
    complete = true;
    break;
  } catch {
    // Never echo a failed URL, token, response payload or login credential.
    if (retry > 0) await wait(5000);
  }
}
clearTimeout(timeout);
if (!complete) {
  console.error("Deployment check failed. See the release runbook.");
  process.exitCode = 1;
}
