import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { local, run, env } from "./client.mjs";
if (!local) throw Error("Local development only");
const folder = "artifacts/camera/";
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-renderer-backgrounding"],
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: Number(env.PAGE_DPR || 0.7),
});
page.setDefaultTimeout(100000);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.name);
  console.log(e.name, e.message.slice(0, 110));
});
await page.addInitScript(() => {
  // Inspect the real rendered object via Three's devtools observer, without a game debug flag.
  const scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener("observe", (e) => {
    if (e.detail.isScene) scenes.unshift(e.detail);
  });
  window.selfAvatar = () => scenes.map((s) => s.getObjectByName("local-avatar")).find(Boolean);
});
const btn = (name) => page.getByRole("button", { name, exact: true });
async function check(name, visible, shot = true) {
  await page.waitForFunction((v) => window.selfAvatar()?.visible === v, visible);
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const start = performance.now();
        const step = () =>
          performance.now() - start > 550 ? resolve() : requestAnimationFrame(step);
        requestAnimationFrame(step);
      }),
  );
  assert.equal(await page.evaluate(() => window.selfAvatar()?.visible), visible);
  if (shot) await page.screenshot({ path: folder + name + ".jpg", quality: 90 });
  console.log("PASS", name);
}
const wheel = async (dy) => {
  if (!(await page.evaluate(() => !!document.pointerLockElement))) await page.mouse.move(627, 407);
  await page.mouse.wheel(0, dy);
};
try {
  await run(async (make) => {
    const u = await make();
    await page.goto("http://127.0.0.1:5173");
    await page.locator("[name=email]").fill(u.email);
    await page.locator("[name=password]").fill(u.password);
    await btn("Đăng nhập").click();
    await btn("Garage của tôi").waitFor();
    await check("world-eye", false);
    await wheel(100);
    await check("world-follow", true);
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.selfAvatar().position.z < 2);
    await page.keyboard.up("w");
    await check("world-walk", true);
    await wheel(-100);
    await check("world-return", false, false);
    await btn("Garage của tôi").click();
    await btn("Vào Garage").click();
    await check("garage-eye", false);
    await wheel(100);
    await check("garage-follow", true);
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.selfAvatar().position.z < 0.5);
    await page.keyboard.up("w");
    await check("garage-walk", true);
    await wheel(-100);
    await check("garage-return", false);
    assert.deepEqual(errors, []);
  });
} finally {
  await browser.close();
}
