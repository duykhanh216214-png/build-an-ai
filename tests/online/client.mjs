import { createClient } from "@supabase/supabase-js";
import { Client } from "@colyseus/sdk";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
import { unpack } from "../../src/Online/poses.ts";
import { starter } from "../../src/Online/protocol.ts";
export const env = process.env;
export const local =
  env.APP_ENV === "development" &&
  ["localhost", "127.0.0.1"].includes(new URL(env.SUPABASE_URL).hostname);
export const base = env.TEST_API_URL ?? "http://127.0.0.1:" + (env.PORT || 2567) + "/api/v1";
export const ws = env.TEST_WS_URL ?? base.split("/api/v1")[0].replace("http", "ws");
if (
  !local &&
  !(
    env.APP_ENV === "staging" &&
    env.TEST_API_URL &&
    env.TEST_WS_URL &&
    env.ALLOW_STAGING_TESTS === "yes"
  )
)
  throw Error("Isolated development or designated staging required");
const providerAPI =
  /^[a-z0-9-]+\.up\.railway\.app$/.test(env.STAGING_API_HOST ?? "") &&
  base === "https://" + env.STAGING_API_HOST + "/api/v1";
if (
  !local &&
  ((!providerAPI && !/^https:\/\/api-staging\.[a-z0-9.-]+\/api\/v1$/.test(base)) ||
    ws !== base.replace("https:", "wss:").replace("/api/v1", "") ||
    !env.SUPABASE_PROJECT_REF ||
    env.SUPABASE_URL !== "https://" + env.SUPABASE_PROJECT_REF + ".supabase.co")
)
  throw Error("Inconsistent staging targets");
if (local && ![base, ws].every((u) => ["localhost", "127.0.0.1"].includes(new URL(u).hostname)))
  throw Error("Local tests require loopback");
const authConfig = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
export const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, authConfig);
export const auth = () =>
  createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, authConfig).auth;
export const suffix = () => randomUUID().split("-")[0];
export async function until(fn, timeout = 7000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const val = await fn();
    if (val) return val;
    await wait(40);
  }
  throw Error("Timed out: " + String(fn).slice(0, 90));
}
export async function api(token, path, body, expected = 200) {
  const res = await fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const json = await res.json();
  if (res.status !== expected)
    throw Object.assign(
      new Error(path + " expected " + expected + " got " + res.status + " " + (json.error ?? "")),
      { status: res.status },
    );
  return json;
}
async function remove(id) {
  for (let i = 0; i < 4; i++) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (!error || error.status === 404) return;
    await wait(300 * (i + 1));
  }
  throw Error("Test account cleanup failed");
}
export async function create({
  start = true,
  name = "Pilot_" + suffix(),
  email = "world-" + suffix() + "@example.test",
  password = randomUUID() + "Aa1!",
} = {}) {
  const user = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (user.error) throw Error(user.error.message);
  try {
    const login = auth(),
      { data, error } = await login.signInWithPassword({ email, password });
    if (error) throw Error(error.message);
    const token = data.session.access_token,
      id = data.user.id;
    const request = (...args) => api(token, ...args);
    const profile = {
      username: name,
      bio: "Xưởng của " + name,
      appearance: starter,
      publicAccess: false,
    };
    await request("/profile", profile);
    if (start) await request("/bootstrap", { mode: "new" });
    const player = {
      id,
      name,
      profile,
      request,
      login,
      token,
      room: null,
      email,
      password,
      async enter(owner) {
        if (player.room) {
          await player.room.leave();
          player.room = null;
        }
        const seat = await request("/join", owner ? { owner } : {});
        assert.equal(seat.name, owner ? "garage" : "world");
        const room = await new Client(ws).consumeSeatReservation(seat);
        room.reconnection.enabled = false;
        player.room = room;
        player.events = {};
        player.lastCode = undefined;
        room.onLeave((code) => {
          if (player.room === room) {
            player.lastCode = code;
            player.room = null;
          }
        });
        room.onMessage("*", (type, msg) => {
          if (type === "ping") room.send("pong", msg);
          if (type === "poses") {
            msg = unpack(msg, player.events.roster.members);
            player.frames = (player.frames ?? 0) + 1;
            player.onFrame?.(msg);
          }
          player.events[type] = msg;
        });
        await until(() => player.events.roster);
        return room;
      },
      async destroy() {
        if (player.room) await player.room.leave().catch(() => {});
        await login.signOut({ scope: "local" }).catch(() => {});
        await remove(id);
      },
    };
    return player;
  } catch (e) {
    await remove(user.data.user.id);
    throw e;
  }
}
export async function run(fn) {
  const players = [],
    failures = [];
  try {
    await fn(async (opts) => {
      const p = await create(opts);
      players.push(p);
      return p;
    });
  } catch (e) {
    failures.push(e);
  } finally {
    while (players.length) {
      const batch = await Promise.allSettled(players.splice(0, 6).map((p) => p.destroy()));
      failures.push(...batch.filter((v) => v.status === "rejected").map((v) => v.reason));
    }
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length) throw new AggregateError(failures, "Online test and cleanup failed");
}
