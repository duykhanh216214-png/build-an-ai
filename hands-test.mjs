import { chromium } from "playwright";
import { engine, demo } from "./fleet-fixture.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const E = await engine(),
  data = E.choose(demo(E, 1, Date.now()), "main"),
  key = "build-an-ai.garage.v2",
  out = process.env.OUT || "../V22/screens";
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
const server = await (
  await import("vite")
).createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
const S = await server.ssrLoadModule("/src/Workshop/system.ts");
const G = await server.ssrLoadModule("/src/Workshop/geometry.ts");
let d = S.restoreWorkshop(data);
d = S.place(
  E.settle(S.lift(d, "main"), Date.now()),
  "main",
  G.site(d, -0.5, 1.25, 0, -1),
);
await server.close();
let yaw = 0.06,
  pitch = -0.118;
async function aim(x, y, z) {
  const next = Math.atan2(-x, 2.32 - z),
    tilt = Math.atan2(y - 1.7, Math.hypot(x, 2.32 - z));
  const movementX = Math.round((yaw - next) / 0.00245),
    movementY = Math.round((pitch - tilt) / 0.00245);
  yaw -= movementX * 0.00245;
  pitch -= movementY * 0.00245;
  await p.evaluate(
    ([movementX, movementY]) =>
      document.dispatchEvent(
        new MouseEvent("mousemove", { movementX, movementY }),
      ),
    [movementX, movementY],
  );
  await frames(3);
  console.log(await p.locator(".hand21").allTextContents());
}
const use = async () => {
  await p.mouse.down();
  await p.mouse.up();
  await p.waitForTimeout(450);
  await frames(4);
  await frames(2);
};
try {
  await p.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v));
    },
    [key, d],
  );
  await p.goto(process.env.URL || "http://localhost:3000");
  await click("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await aim(-0.5, 0.46, 1.25);
  await press("f");
  await frames();
  assert.equal((await read()).workshop.places.main.state, "held");
  await aim(-0.9, 0, 1.1);
  await shot("Carry");
  await use();
  const pos = (await read()).workshop.places.main;
  assert.equal(pos.state, "placed");
  assert(Math.abs(pos.x + 0.9) < 0.03);
  await shot("Placed");
  await aim(0.55, 0.02, 0.41);
  await use();
  await aim(pos.x - 0.117, 0.106, pos.z + 0.199);
  await shot("Plug");
  await use();
  await aim(-0.3, 0.02, 0.95);
  await shot("Route");
  assert.match(
    (await p.locator(".hand21").allTextContents()).join(),
    /Thêm điểm/,
  );
  await use();
  await press("q");
  await frames();
  assert.equal((await read()).stock.ac2, 1);
  await aim(pos.x, 0.48, pos.z);
  await press("f");
  await frames(3);
  assert.equal((await read()).workshop.places.main.state, "held");
  await p.keyboard.down("d");
  await frames(3);
  await p.keyboard.up("d");
  await press("r");
  await frames(3);
  assert.match((await p.locator(".hand21").allTextContents()).join(), /15°/);
  await press("q");
  await frames(2);
  assert.deepEqual((await read()).workshop.places.main, pos);
  await p.reload();
  await p.waitForSelector("canvas:visible");
  assert.deepEqual((await read()).workshop.places.main, pos);
  assert.deepEqual(errors, []);
  console.log(
    "PASS first person lift, place, stock pickup, plug, route, cancel, reload",
  );
} catch (e) {
  await shot("Failed");
  throw e;
} finally {
  await browser.close();
}
