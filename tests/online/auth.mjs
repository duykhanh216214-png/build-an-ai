import { admin, api, env, local, suffix, until } from "./client.mjs";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
if (!local) throw Error("Local Mailpit only");
const memory = new Map();
const { auth } = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    flowType: "pkce",
    persistSession: true,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storage: {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
      removeItem: (k) => memory.delete(k),
    },
  },
});
const email = "signup-" + suffix() + "@example.test",
  password = randomUUID() + "A!",
  redirectTo = "http://localhost:5173/auth";
async function confirm(type) {
  const url = await until(async () => {
    const m = await (await fetch(env.MAILPIT_URL + "/api/v1/messages")).json();
    const mail = m.messages.find(
      (x) => x.To.some((to) => to.Address === email) && x.Subject.toLowerCase().includes(type),
    );
    if (!mail) return;
    const html = (await (await fetch(env.MAILPIT_URL + "/api/v1/message/" + mail.ID)).json()).HTML;
    const url = html.match(/href="([^"]+verify[^"]+)"/)?.[1].replaceAll("&amp;", "&");
    return url;
  }, 12000);
  assert.equal(new URL(url).origin, env.SUPABASE_URL);
  const res = await fetch(url, { redirect: "manual" });
  const code = new URL(res.headers.get("location")).searchParams.get("code");
  assert.ok(code, "PKCE code absent");
  const login = await auth.exchangeCodeForSession(code);
  if (login.error) throw Error(login.error.message);
  return login.data.session;
}
const reg = await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } });
if (reg.error) throw Error(reg.error.message);
try {
  assert.ok(!reg.data.session);
  assert.ok((await auth.signInWithPassword({ email, password })).error);
  const session = await confirm("confirm");
  assert.equal((await api(session.access_token, "/me")).profile, null);
  const renewed = await auth.refreshSession();
  assert.ok(renewed.data.session);
  await api(renewed.data.session.access_token, "/me");
  await auth.signOut();
  await api(session.access_token, "/me", undefined, 401);
  await wait(1200);
  const recovery = await auth.resetPasswordForEmail(email, { redirectTo });
  if (recovery.error) throw Error(recovery.error.message);
  await confirm("reset");
  const newPassword = randomUUID() + "Aa1!";
  assert.ok(!(await auth.updateUser({ password: newPassword })).error);
  await auth.signOut();
  assert.ok((await auth.signInWithPassword({ email, password })).error);
  assert.ok((await auth.signInWithPassword({ email, password: newPassword })).data.session);
  await auth.signOut();
  console.log(
    "Sign up, unverified denial, email confirmation, PKCE, refresh, revoked JWT, password recovery and login passed",
  );
} finally {
  await admin.auth.admin.deleteUser(reg.data.user.id);
}
