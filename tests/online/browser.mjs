import { chromium } from "playwright";
import { run, env, local, admin, until, suffix } from "./client.mjs";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
if (!local) throw Error("Use an isolated local environment");
const root = "http://127.0.0.1:5173",
  folder = "artifacts/online/";
mkdirSync(folder, { recursive: true });
const launch = () =>
  chromium.launch({
    executablePath: env.CHROMIUM || "/usr/bin/chromium",
    args: [
      "--enable-unsafe-swiftshader",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
    ],
  });
const errors = [],
  pages = [],
  browsers = [];
const btn = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => btn(p, name).click({ timeout: 100000 });
const snap = async (p, name) => {
  await p.screenshot({ path: folder + name + ".png", timeout: 95000 });
  console.log("Screen", name);
};
const frames = (p, n = 5) =>
  p.evaluate(async (n) => {
    for (let i = 0; i < n; i++)
      await new Promise((resolve, reject) => {
        // The first compile of WebGL shaders under CPU rendering can be slow.
        const timer = setTimeout(() => reject(Error("Frame stalled")), i ? 25000 : 75000);
        requestAnimationFrame(() => {
          clearTimeout(timer);
          resolve();
        });
      });
  }, n);
async function makePage(dpr = 0.7) {
  // Each user runs a separate process and GPU queue, as on two computers.
  const b = await launch();
  browsers.push(b);
  const p = await b.newPage({ viewport: { width: 1344, height: 828 }, deviceScaleFactor: dpr });
  pages.push(p);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error("UI error", e.message.slice(0, 160));
  });
  p.on("console", (e) => {
    if (e.type() === "error" && !e.text().includes("Failed to load resource")) {
      console.log("browser", e.text().slice(0, 130));
      errors.push(e.text().slice(0, 60));
    }
  });
  p.on("response", (r) => {
    if (r.status() >= 400) console.log("HTTP", r.status(), new URL(r.url()).pathname);
  });
  p.setDefaultTimeout(120000);
  await p.goto(root + "/");
  await p.locator("[name=email]").waitFor();
  return p;
}
const login = async (p, user) => {
  await p.locator("[name=email]").fill(user.email);
  await p.locator("[name=password]").fill(user.password);
  await click(p, "Đăng nhập");
  await btn(p, "Garage của tôi").waitFor();
};
let own;
try {
  await run(async (make) => {
    const q = await make({ name: "Rin_" + suffix() });
    const p = await makePage();
    assert.equal(await p.locator("canvas").count(), 0);
    await snap(p, "01-login");
    const email = "front-" + suffix() + "@example.test",
      password = randomUUID() + "Aa1!";
    await click(p, "Đăng ký");
    await p.locator("[name=email]").fill(email);
    await p.locator("[name=password]").fill(password);
    await click(p, "Tạo tài khoản");
    await p.getByRole("heading", { name: "Xác minh email" }).waitFor();
    const url = await until(async () => {
      const messages = await (await fetch(env.MAILPIT_URL + "/api/v1/messages")).json();
      const mail = messages.messages.find((x) => x.To.some((to) => to.Address === email));
      if (!mail) return;
      const { HTML } = await (await fetch(env.MAILPIT_URL + "/api/v1/message/" + mail.ID)).json();
      return HTML.match(/href="([^"]+verify[^"]+)"/)?.[1].replaceAll("&amp;", "&");
    }, 30000);
    if (new URL(url).origin !== env.SUPABASE_URL) throw Error("Unexpected verification link");
    await p.goto(url);
    await p.getByRole("heading", { name: "Tạo nhân vật" }).waitFor();
    const player = "An_" + suffix();
    own = await p.evaluate(
      () => JSON.parse(localStorage.getItem("build-an-ai.online.auth.v1")).user.id,
    );
    await p.getByPlaceholder(/3–24/).fill(player);
    await p.getByLabel("Kiểu tóc").selectOption("1");
    await click(p, "Áo khoác 2");
    await frames(p);
    await snap(p, "02-character");
    await click(p, "Tiếp tục");
    await click(p, "Tạo Garage mới");
    await click(p, "Xác nhận chơi mới");
    await btn(p, "Garage của tôi").waitFor();
    console.log("Account verified, custom profile and new cloud save");
    await frames(p, 7);
    await snap(p, "03-world");
    const second = await makePage(0.45);
    await login(second, q);
    await frames(second, 4);
    await click(second, "Trò chuyện");
    await second.getByLabel("Tin nhắn").fill("Chào từ Garage");
    await click(second, "Gửi");
    await p.bringToFront();
    await click(p, "Trò chuyện");
    await p.locator("dialog").getByText("Chào từ Garage", { exact: true }).waitFor();
    await snap(p, "04-chat");
    await click(p, "Đóng");
    await click(p, "Cộng đồng");
    await p.getByRole("button", { name: new RegExp(q.name) }).click();
    await click(p, "Kết bạn");
    await click(p, "Mời đến Garage");
    await p.getByText(/có hiệu lực/).waitFor();
    await click(p, "Đóng");
    await click(p, "Garage của tôi");
    await btn(p, "Vào Garage").waitFor();
    console.log("Realtime chat and invitation across isolated browser sessions");
    await second.bringToFront();
    await click(second, "Đóng");
    await click(second, "Cộng đồng");
    await click(second, "Lời mời");
    await second.getByRole("button", { name: new RegExp(player) }).click();
    await click(second, "Ghé Garage");
    await btn(second, "Về khu chung").waitFor();
    console.log("Visitor view mounted");
    await frames(second, 7);
    await second.keyboard.press("b");
    assert.equal(await second.getByText("Giỏ hàng", { exact: true }).count(), 0);
    await snap(second, "05-visitor");
    await browsers[1].close();
    await p.bringToFront();
    await click(p, "Vào Garage");
    await frames(p);
    await snap(p, "06-garage");
    await p.keyboard.press("b");
    await click(p, "Thêm Ryzen 5 7600");
    await click(p, "Đặt hàng");
    await p
      .getByText(/Đang giao|Đã đến Garage/)
      .first()
      .waitFor();
    await snap(p, "07-order");
    const balance = await p.locator("nav strong").first().innerText();
    await p.reload();
    await btn(p, "Garage của tôi").waitFor();
    await click(p, "Garage của tôi");
    await btn(p, "Vào Garage").waitFor();
    assert.ok((await p.locator(".launchInfo").innerText()).includes(balance.trim()));
    await p.context().setOffline(true);
    await p.getByRole("heading", { name: "Mất kết nối" }).waitFor();
    assert.equal(await p.locator("main canvas").count(), 0);
    await p.context().setOffline(false);
    await btn(p, "Vào Garage").waitFor();
    await p.keyboard.press("Tab");
    await click(p, "Đăng xuất");
    await p.locator("[name=email]").waitFor();
    assert.equal(await p.locator("canvas").count(), 0);
    console.log(
      "Visitor restrictions, purchase, session restore, balance, offline gate, reconnect, logout passed",
    );
    assert.deepEqual(errors, []);
  });
} catch (err) {
  for (const p of pages)
    if (!p.isClosed()) {
      console.log(
        "Last screen",
        (
          await p
            .locator("body")
            .innerText()
            .catch(() => "-")
        ).slice(0, 200),
      );
      await snap(p, "failure-" + pages.indexOf(p)).catch(() => {});
    }
  console.error(
    "Browser test failed",
    String(err.message).split("\n")[0].slice(0, 100),
    err.stack
      .split("\n")
      .filter((l) => l.includes("browser.mjs"))
      .slice(-2),
  );
  process.exitCode = 1;
} finally {
  await Promise.all(browsers.map((browser) => browser.close()));
  if (own) await admin.auth.admin.deleteUser(own);
}
