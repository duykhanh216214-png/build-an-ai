import { mkdirSync } from "node:fs";
mkdirSync("../Phase8", { recursive: true });
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
let page;
try {
  const errors = [];
  page = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: Number(process.env.TEST_DPR || 1),
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  page.setDefaultTimeout(180000);
  const load = async () => {
    await page.goto(process.env.URL || "http://localhost:3000");
    await page.waitForSelector("canvas:visible");
    await frames(7);
    await page.getByText("Vào Garage").click();
    await page.waitForFunction(() => !!document.pointerLockElement);
  };
  const press = (key) => page.keyboard.press(key);
  const walk = async (key, label) => {
    await page.keyboard.down(key);
    await page.getByText(label, { exact: false }).waitFor();
    await page.keyboard.up(key);
  };
  const frames = (n) =>
    page.evaluate(async (n) => {
      while (n-- > 0) await new Promise(requestAnimationFrame);
    }, n);
  await page.addInitScript((cooler) => {
    const key = "build-an-ai.garage.v2";
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          cash: 1500,
          os: { preferred: "s1", volumes: { s1: { percent: 100, theme: 0 } } },
          minutes: 480,
          lamp: false,
          open: false,
          taken: { shelf: false, crate: false },
          orders: [],
          stock: { d4: 1 },
          pc: {
            mounted: {
              frame: "case",
              board: "b650",
              cpu: "r5",
              ram1: "d16",
              ram2: "d16",
              cooler,
              m2: "s1",
              sata: "sata",
              fan: "fan",
              power: "p650",
              hdd: "h2",
              gpu: "g4070",
            },
            open: true,
            complete: true,
            boot: {
              stage: "ready",
              drive: "m2",
              psu: true,
              wires: [
                "atx",
                "eps",
                "pcie",
                "cpuFan",
                "hub",
                "extra",
                "front",
                "usb",
                "hddData",
                "hddPower",
                "ssdData",
                "ssdPower",
              ],
            },
          },
        }),
      );
  }, process.env.COOLER || "cool");
  const get = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("build-an-ai.garage.v2")),
    );
  const click = async (t) =>
    page.getByRole("button", { name: t }).first().click();
  const shot = async (name) => {
    console.log(name);
    await frames(3);
    await page.screenshot({ path: "../Phase8/" + name + ".png", scale: "css" });
  };
  await load();
  const v13 = await get();
  delete v13.rooms;
  await shot("Garage");
  await page.evaluate(() =>
    document.dispatchEvent(
      new MouseEvent("mousemove", { movementX: 690, movementY: -104 }),
    ),
  );
  await walk("w", "Quản lý hạ tầng");
  await shot("Cabinet");
  await press("e");
  await page.locator(".infra8").waitFor();
  await shot("Room");
  await click(/Ổ mạng 01/);
  assert.equal((await get()).rooms.garage.cables.length, 0);
  await click(/Ổ mạng 01/);
  await click(/Điều hòa.*160/);
  await click(/Điều hòa.*280/);
  await click(/chuyên dụng.*320/);
  await click(/chuyên dụng.*460/);
  assert((await get()).rooms.garage.trip > 500);
  assert.equal((await get()).pc.boot.stage, "off");
  await shot("Trip");
  await click(/Tủ điện/);
  await click(/Cầu dao/);
  await click(/Gói Internet/);
  await click(/Bộ chuyển mạch/);
  await click(/Bộ định tuyến/);
  await shot("Upgraded");
  const save = await get();
  assert.equal(save.cash, 580);
  await press("Escape");
  await page.waitForFunction(() => !!document.pointerLockElement);
  await load();
  await press("h");
  await page.locator(".infra8").waitFor();
  const after = await get();
  assert.equal(after.cash, save.cash);
  assert.equal(after.rooms.garage.mode, 2);
  assert.equal(after.rooms.garage.breaker, true);
  assert.deepEqual(after.pc, save.pc);
  // Import a running v13 profile in a fresh browser save and interrupt it through the actual controls.
  await page.addInitScript((d) => {
    d.ai = {
      primary: "main",
      profiles: {
        main: {
          id: "main",
          name: "NOVA",
          icon: 1,
          gen: 2,
          program: 2,
          running: true,
          points: [100, 140, 0, 0, 0],
          stats: [100, 140, 0, 0],
          seconds: 100,
          earned: 0,
          temperature: 38,
          stamp: Date.now(),
          carry: 0,
          history: [0, 30, 100],
          graph: [240],
        },
      },
    };
    localStorage.setItem("build-an-ai.garage.v2", JSON.stringify(d));
  }, v13);
  await load();
  await press("h");
  await page.locator(".infra8").waitFor();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("build-an-ai.garage.v2")).cash > 1500,
  );
  await page.getByText(/Giới hạn bởi gói Internet/).waitFor();
  await shot("Training");
  await click(/Internet · Bật/);
  const offline = await get();
  assert.equal(offline.ai.profiles.main.rate, 0);
  await page.waitForTimeout(2300);
  assert.equal((await get()).cash, offline.cash);
  await click(/Internet · Tắt/);
  await page.waitForFunction(
    (cash) =>
      JSON.parse(localStorage.getItem("build-an-ai.garage.v2")).cash > cash,
    offline.cash,
  );
  await click(/Cầu dao/);
  const stopped = await get();
  assert.equal(stopped.pc.boot.stage, "off");
  await page.waitForTimeout(2200);
  assert.equal((await get()).cash, stopped.cash);
  console.log(
    "Migrated AI income stops on disconnect, resumes on reconnect and stops on breaker trip",
  );
  assert.deepEqual(errors, []);
  console.log(
    "3D panel E, H, disconnection, overload, purchases, reset and reload passed",
  );
} finally {
  await browser.close();
}
