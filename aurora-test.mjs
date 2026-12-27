// Exercise the real monitor in an isolated two-machine save on either deployment.
import { chromium } from "playwright";
import { engine, demo, build } from "./fleet-fixture.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const E = await engine();
Object.assign(build, { hdd: "h2", sata: "sata" });
const seed = E.choose(demo(E, 2, Date.now()), "main");
seed.os.volumes.s1.theme = 0;
const out = process.env.AURORA_SHOTS || "../V18/screens";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: Number(process.env.TEST_DPR || 1),
});
p.setDefaultTimeout(180000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
const frames = (n) =>
  p.evaluate(async (count) => {
    while (count-- > 0) await new Promise(requestAnimationFrame);
  }, n);
const key = (k) => p.keyboard.press(k);
const button = (name) => p.getByRole("button", { name, exact: true }).click();
const save = () =>
  p.evaluate(() => JSON.parse(localStorage.getItem("build-an-ai.garage.v2")));
const shot = async (name) => {
  await frames(2);
  await p.screenshot({ path: out + "/" + name + ".png", scale: "css" });
  console.log(name);
};
const point = (x, y) => [720 + (x - 720) * 0.764, 450 + (y - 390) * 0.764];
const click = async (x, y, button = "left") => {
  await p.mouse.click(...point(x, y), { button });
  await frames(2);
};
try {
  await p.addInitScript((d) => {
    if (!localStorage.getItem("build-an-ai.garage.v2"))
      localStorage.setItem("build-an-ai.garage.v2", JSON.stringify(d));
  }, seed);
  await p.goto(process.env.URL || "http://localhost:3000");
  await button("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await key("m");
  await button("Bàn làm việc");
  await p.waitForSelector(".personal-toggle");
  await frames(11);
  await shot("Desktop");
  await click(258, 722);
  await shot("Start");
  await p.keyboard.type("cai dat");
  await key("Enter");
  await shot("Settings");
  const volume = async () => (await save()).os.volumes.s1;
  await click(1040, 229);
  assert.equal((await volume()).glass.mode, 2);
  await click(920, 322);
  await click(993, 407);
  await click(954, 498);
  assert.equal((await volume()).glass.accent, 2);
  await click(850, 228);
  assert.equal((await volume()).glass.mode, 1);
  await click(654, 229);
  assert.equal((await volume()).glass.mode, 0);
  await click(1139, 140);
  await click(786, 721);
  await click(708, 440);
  assert.equal((await volume()).theme, 1);
  await click(1139, 140);
  await click(522, 721);
  await click(378, 381);
  await shot("Drives");
  await click(390, 721);
  await shot("Monitor");
  await click(1208, 166);
  await shot("Maximized");
  await click(1139, 111);
  await click(1148, 166);
  await click(390, 721);
  await click(1050, 720);
  await shot("Core");
  await click(918, 721);
  await shot("Lab");
  await click(1360, 395, "right");
  await shot("Context");
  await click(350, 132);
  await key("m");
  await p.locator('[data-bay="1"]').click();
  await button("Bàn làm việc");
  await frames(11);
  assert.equal((await save()).fleet.activeId, "pc-2");
  assert.equal((await volume()).glass, undefined);
  await key("m");
  await p.locator('[data-bay="0"]').click();
  await button("Vào máy");
  await p.locator(".bench.builder .tray").waitFor();
  assert.equal(await p.locator(".personal-toggle").count(), 0);
  await p.reload();
  await p.waitForSelector("canvas:visible");
  assert.equal((await volume()).glass.accent, 2);
  assert.equal((await volume()).theme, 1);
  assert.deepEqual(errors, []);
  console.log("PASS Aurora 2, isolated PCs, routes, glass and reload");
} catch (err) {
  await shot("Failure");
  throw err;
} finally {
  await b.close();
}
