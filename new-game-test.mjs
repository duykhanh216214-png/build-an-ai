import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("../NewGame", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 0.5,
  });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const key = "build-an-ai.garage.v2";
  await p.addInitScript((k) => {
    if (localStorage.getItem(k)) return;
    localStorage.setItem("garage.resolution", "1");
    localStorage.setItem("garage.hints", "false");
    localStorage.setItem(
      k,
      JSON.stringify({
        cash: 132.15,
        minutes: 3900,
        orders: [],
        stock: { r5: 3 },
        open: true,
        lamp: true,
        taken: { shelf: true, crate: true },
        rooms: { garage: { grid: 2, hub: 2 } },
        os: { preferred: "s1", volumes: { s1: { percent: 100, theme: 2 } } },
        ai: {
          primary: "main",
          profiles: {
            main: {
              name: "NOVA",
              gen: 0,
              program: 0,
              stats: [10, 0, 0, 0],
              points: [10, 0, 0, 0, 0],
              earned: 340,
              seconds: 8,
              stamp: Date.now(),
            },
          },
        },
      }),
    );
  }, key);
  const read = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(process.env.URL || "http://localhost:3000/");
  await p.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).rooms.garage.stamp > 0,
    key,
  );
  await click("Chơi mới");
  await p.getByRole("dialog").waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal((await read()).cash, 132.15);
  await click("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await p.keyboard.press("Escape");
  await click("Chơi mới");
  await click("Hủy");
  assert.equal((await read()).stock.r5, 3);
  assert.equal((await read()).ai.primary, "main");
  await click("Chơi mới");
  await p.screenshot({ path: "../NewGame/Confirm.png", scale: "css" });
  await Promise.all([p.waitForEvent("load"), click("Xóa và chơi mới")]);
  await p.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).rooms.garage.stamp > 0,
    key,
  );
  const x = await read();
  assert(x.runId);
  assert.equal(x.cash, 1500);
  assert.equal(x.minutes, 480);
  assert.equal(x.ai.primary, "");
  assert.equal(x.rooms.garage.grid, 0);
  assert.deepEqual(x.stock, {});
  assert.deepEqual(x.orders, []);
  assert.deepEqual(x.os.volumes, {});
  assert.deepEqual(x.pc.mounted, {});
  assert.equal(x.open, false);
  assert.equal(x.lamp, false);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("garage.hints")),
    "false",
  );
  assert.equal(
    await p.evaluate(() => localStorage.getItem("garage.resolution")),
    "1",
  );
  await p.screenshot({ path: "../NewGame/Fresh.png", scale: "css" });
  await click("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await p.keyboard.press("b");
  await p.locator(".market").waitFor();
  assert.equal((await read()).runId, x.runId);
  assert.deepEqual(errors, []);
  console.log(
    "Welcome, Escape, cancel, reset, reload, preferences, fresh Garage and shop passed",
  );
} finally {
  await b.close();
}
