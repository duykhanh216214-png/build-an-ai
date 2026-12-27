import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { admin, env, local, suffix, until } from "./client.mjs";

if (!local || !["localhost", "127.0.0.1"].includes(new URL(env.MAILPIT_URL).hostname))
  throw Error("Use the local mail server only");
const web = "http://127.0.0.1:5173";
const browser = await chromium.launch({
  executablePath: env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const email = "callback-" + suffix() + "@example.test";
const password = randomUUID() + "Aa1!";
const page = await browser.newPage();
const button = (name) => page.getByRole("button", { name, exact: true });
const heading = (name) => page.getByRole("heading", { name, exact: true }).waitFor();
let user;
try {
  await page.goto(web);
  await button("Đăng ký").click();
  await page.locator("[name=email]").fill(email);
  await page.locator("[name=password]").fill(password);
  const signup = page.waitForResponse((r) =>
    r.url().startsWith(env.SUPABASE_URL + "/auth/v1/signup"),
  );
  await button("Tạo tài khoản").click();
  const data = await (await signup).json();
  assert.equal(data.email, email);
  user = data.id;
  await heading("Xác minh email");
  assert(await button("Gửi lại email").isVisible());
  const link = await until(async () => {
    const messages = await (await fetch(env.MAILPIT_URL + "/api/v1/messages")).json();
    const mail = messages.messages.find((m) =>
      m.To.some((recipient) => recipient.Address === email),
    );
    if (!mail) return;
    const { HTML } = await (await fetch(env.MAILPIT_URL + "/api/v1/message/" + mail.ID)).json();
    return HTML.match(/href="([^"]+verify[^"]+)"/)?.[1].replaceAll("&amp;", "&");
  }, 15000);
  assert.equal(new URL(link).origin, env.SUPABASE_URL);
  const opened = await fetch(link, { redirect: "manual" });
  const target = new URL(opened.headers.get("location"));
  assert.equal(target.origin + target.pathname, web + "/auth");
  assert(target.searchParams.has("code"));
  // Simulate an email tab that could not load the return page after verification.
  await button("Đăng nhập").click();
  assert.equal(await page.locator("[name=email]").inputValue(), email);
  assert.equal(await page.locator("[name=password]").inputValue(), "");
  const again = await fetch(link, { redirect: "manual" });
  const expired = new URL(again.headers.get("location"));
  assert.equal(expired.searchParams.get("error_code"), "otp_expired");
  await page.goto(web + "/auth" + expired.search + expired.hash);
  await heading("Đăng nhập");
  assert.match(await page.getByRole("alert").innerText(), /thử đăng nhập/);
  assert.equal(page.url(), web + "/");
  await page.goto(web + "/recover#error=access_denied&error_code=otp_expired");
  await heading("Đăng nhập");
  assert.match(await page.getByRole("alert").innerText(), /Quên mật khẩu/);
  await page.locator("[name=email]").fill(email);
  await page.locator("[name=password]").fill(password);
  await button("Đăng nhập").click();
  await heading("Tạo nhân vật");
  console.log("PASS verified email, interrupted callback, expired link, recovery, password login");
} finally {
  await browser.close();
  if (user) await admin.auth.admin.deleteUser(user);
}
