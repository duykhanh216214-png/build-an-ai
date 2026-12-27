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
    viewport: { width: 1080, height: 675 },
    deviceScaleFactor: Number(process.env.TEST_DPR || 1),
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  page.setDefaultTimeout(150000);
  const load = async () => {
    await page.goto(process.env.URL || "http://localhost:3000");
    await page.waitForSelector("canvas:visible");
    await frames(7);
    await page.mouse.click(400, 250);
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
  await page.addInitScript(() => {
    const key = "build-an-ai.garage.v2";
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          cash: 1500,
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
              cooler: "cool",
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
  });
  await load();
  if (process.env.CAPTURE) await page.screenshot({ path: "Garage.jpg" });
  assert.equal(await page.locator(".money").innerText(), "$1,500");
  const look = async (dx, dy) =>
    page.evaluate(
      ([movementX, movementY]) =>
        document.dispatchEvent(
          new MouseEvent("mousemove", { movementX, movementY }),
        ),
      [dx, dy],
    );
  await look(-76, 18);
  await walk("w", "Bàn làm việc");
  await press("e");
  await page.getByText("Tắt đèn bàn").waitFor();
  await frames(4);
  console.log("desk ok");

  const snap = async (n) => {
    if (process.env.PICS)
      await page.screenshot({ path: n + ".jpg", scale: "css" });
  };
  const read = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("build-an-ai.garage.v2")),
    );

  await press("F2");
  await page.click(".install");
  await page
    .getByText(/Đang cài/)
    .first()
    .waitFor();
  await frames(3);
  await snap("Install");
  await page.waitForSelector(".desktop", { timeout: 65000 });

  await frames(7);
  await snap("Desktop");
  const click = async (x, y) => {
    await page.mouse.click(540 + (x - 720) * 0.573, 337.5 + (y - 390) * 0.573);
    await frames(2);
  };
  assert.equal((await read()).os.volumes.s1.percent, 100);
  console.log("Installation and automatic POST passed");
  await click(786, 722);
  await snap("Themes");
  await click(700, 460);
  assert.equal((await read()).os.volumes.s1.theme, 1);
  await click(654, 722);
  for (const [x, y] of [
    [405, 375],
    [1030, 500],
    [615, 375],
    [920, 565],
  ])
    await click(x + 114, y + 26);
  await snap("Calculator");
  await click(522, 722);
  await snap("Drives");
  await click(390, 722);
  await snap("System");
  await click(460, 566);
  await page.waitForSelector(".desktop", { state: "detached" });
  await page.waitForSelector(".desktop");
  await page.click(".desktop");
  await page.getByText("Desktop", { exact: true }).waitFor();
  await page.click(".desktop");
  await press("p");
  await page.waitForSelector("[data-stage=off]");
  await press("p");
  await page.waitForSelector(".desktop");
  await press("q");
  await page.waitForFunction(() => !!document.pointerLockElement);
  await load();
  const d = await read();
  assert.equal(d.os.volumes.s1.theme, 1);
  assert.equal(d.pc.boot.stage, "ready");
  assert.equal(d.stock.d4, 1);
  assert.deepEqual(errors, []);
  console.log(
    "3D desktop apps, reboot, BIOS, shutdown, power-on and restore passed",
  );
} catch (e) {
  if (page) await page.screenshot({ path: "os-failure.jpg", scale: "css" });
  throw e;
} finally {
  await browser.close();
}
