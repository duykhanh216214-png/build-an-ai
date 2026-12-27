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
  G.site(d, 1.86, 1.3, 0, -1),
);
await server.close();
let px = 0;
let yaw = 0.06,
  pitch = -0.118;
async function aim(x, y, z) {
  x -= px;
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
  await aim(0, 1.7, 0);
  await p.keyboard.down("d");
  await frames(14);
  await p.waitForTimeout(1250);
  await p.keyboard.up("d");
  await frames(4);
  px = 2.735;
  await press("h");
  await click(/Mua và gắn ổ điện/);
  await aim(3.048, 1.29, 2.16);
  await shot("Mount");
  await use();
  assert.deepEqual((await read()).workshop.extra, [-6]);
  assert.equal((await read()).cash, d.cash - 25);
  await press("m");
  await click("Cắm điện");
  await frames(4);
  assert.equal(await p.locator(".build20").count(), 0);
  await aim(3.048, 1.29, 2.16);
  await shot("Socket");
  await use();
  await aim(1.86 - 0.117, 0.106, 1.3 + 0.199);
  await shot("Reach");
  await use();
  assert((await read()).rooms.garage.outlets.includes("main"));
  await shot("Done");
  await p.reload();
  await p.waitForSelector("canvas:visible");
  const loaded = await read();
  assert.deepEqual(loaded.workshop.extra, [-6]);
  assert.equal(loaded.workshop.wires.find((w) => w.connected).port, -6);
  assert.deepEqual(errors, []);
  console.log("PASS H install, cash, M first-person, two plugs, restore");
} catch (e) {
  await shot("Failed");
  throw e;
} finally {
  await browser.close();
}
