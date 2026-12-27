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

  await page.waitForSelector(".desktop");

  await frames(8);
  const click = async (x, y) => {
    await page.mouse.click(540 + (x - 720) * 0.573, 337.5 + (y - 390) * 0.573);
    await frames(1);
  };
  const lab = async () => (await read()).os.volumes.s1.lab;
  await click(918, 722);
  await click(700, 278);
  await click(700, 449);
  await snap("Lab");
  assert.equal((await lab()).model, 1);
  assert.equal((await lab()).set, 1);
  await click(985, 567);
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("build-an-ai.garage.v2")).os.volumes.s1
        .lab.job.scores.length >= 4,
  );
  await click(785, 560);
  const paused = (await lab()).job;
  assert.equal(paused.paused, true);
  await frames(3);
  assert.equal((await lab()).job.scores.length, paused.scores.length);
  await snap("Training");
  await click(788, 560);
  await click(1034, 140);
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("build-an-ai.garage.v2")).os.volumes.s1
        .lab.history.length === 1,
    null,
    { timeout: 125000 },
  );
  await click(918, 722);
  await snap("Result");
  await click(880, 143);
  await snap("History");
  const finished = await lab();
  assert.equal(finished.history[0].scores.length, 30);
  assert.ok(finished.history[0].scores.at(-1).accuracy > 0.9);
  await press("q");
  await page.waitForFunction(() => !!document.pointerLockElement);
  await load();
  assert.deepEqual(await lab(), finished);
  assert.deepEqual(errors, []);
  console.log(
    "AI Lab desktop selection, pause, resume, background training, results and persistence passed",
  );
} catch (e) {
  if (page) await page.screenshot({ path: "ai-failure.jpg", scale: "css" });
  throw e;
} finally {
  await browser.close();
}
