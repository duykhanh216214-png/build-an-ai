import { chromium } from "playwright";
import { engine, demo } from "./fleet-fixture.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const E = await engine(),
  data = E.choose(demo(E, 1, Date.now()), "main"),
  key = "build-an-ai.garage.v2",
  out = process.env.OUT || "../V22/workshop";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: Number(process.env.TEST_DPR || 0.5),
});
p.setDefaultTimeout(180000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const frames = (n = 2) =>
  p.evaluate(async (n) => {
    while (n-- > 0) await new Promise(requestAnimationFrame);
  }, n);
const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const press = (k) => p.keyboard.press(k);
const click = (name) =>
  p.getByRole("button", { name, exact: typeof name === "string" }).click();
const shot = async (name) => {
  await frames();
  await p.screenshot({ path: out + "/" + name + ".png", scale: "css" });
  console.log(name);
};
const point = (x, y, z) => {
  const k = 450 / (Math.tan((43 * Math.PI) / 180) * (3.04 - y));
  return [720 + (x + 1.63) * k, 450 + (z + 3.168) * k];
};
try {
  await p.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v));
    },
    [key, data],
  );
  await p.goto(process.env.URL || "http://localhost:3000");
  await click("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await press("m");
  await click("Bố trí");
  await shot("Layout");
  await click("Cầm PC");
  await click("Tháo dây và cầm");
  await frames();
  assert.equal((await read()).pc.boot.stage, "off");
  await press("Escape");
  assert.equal((await read()).workshop.places.main.state, "placed");
  await click("Cầm PC");
  await p.locator(".build20 select").selectOption("-1");
  await p.mouse.move(700, 440);
  for (let i = 0; i < 4; i++) {
    await p.mouse.wheel(0, 120);
    await frames(1);
  }
  await p.mouse.move(...point(-0.9, 0, -2.18));
  await shot("Blocked");
  for (let i = 0; i < 12; i++) await press("r");
  const dest = point(-1.6, 0, -1.18);
  await p.mouse.move(...dest);
  await shot("Preview");
  await p.mouse.click(...dest);
  await frames();
  const pos = (await read()).workshop.places.main;
  assert.equal(pos.support, -1);
  assert(Math.abs(pos.yaw - Math.PI) < 0.01);
  await click(/Ethernet ngắn/);
  await p.mouse.click(...point(pos.x - 0.117, 0.342, pos.z - 0.199));
  await frames();
  await p.mouse.click(...point(-1.62, 0.018, -1.72));
  await frames();
  await p.mouse.click(...point(-1.63 + 0.182, 0.98, -2.789));
  await shot("Network");
  await click("Xác nhận nối");
  await frames();
  await shot("Connected");
  const d = await read();
  const connected = d.workshop.wires.filter((w) => w.connected);
  assert.equal(connected.length, 1);
  assert.equal(connected[0].via.length, 1);
  // Power fitting now happens in first person. outlets-test exercises both plugs.
  await click(/Dây điện ngắn/);
  await p.waitForFunction(() => !!document.pointerLockElement);
  await frames(3);
  assert.equal(await p.locator(".build20").count(), 0);
  assert.match(await p.locator(".hand21").innerText(), /Dây điện ngắn/);
  await press("q");
  await p.reload();
  await p.waitForSelector("canvas:visible");
  assert.deepEqual((await read()).workshop, d.workshop);
  assert.deepEqual(errors, []);
  console.log(
    "PASS migration, unplug, cancel, collision, rotation, placement, first-person power selection and manual Ethernet, reload",
  );
} catch (err) {
  await shot("Failure");
  console.log((await p.locator("body").innerText()).slice(-520));
  throw err;
} finally {
  await browser.close();
}
