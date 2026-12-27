import { mkdirSync } from "node:fs";
mkdirSync("../Graphics", { recursive: true });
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
    await frames(3);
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
  const shot = async (name) => {
    await frames(3);
    await page.screenshot({
      path: "../Graphics/" + (process.env.PREFIX || "After") + name + ".png",
      scale: "css",
    });
  };
  await load();
  if (!process.env.COOLER) await shot("Garage");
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

  await page.locator(".builder.studio").waitFor();
  await shot("Studio");
  if (process.env.COOLER) {
    await page.mouse.move(730, 444);
    await page.mouse.down();
    await page.mouse.move(670, 538, { steps: 3 });
    await page.mouse.up();
    await page.mouse.down({ button: "right" });
    await page.mouse.move(682, 533);
    await page.mouse.up({ button: "right" });
    await page.mouse.wheel(0, -45);
    await page.getByTitle("Tím", { exact: true }).click();
    await frames(3);
    await shot("Orbit");
    for (const slot of ["gpu", "board", "cooler", "cpu", "frame"]) {
      await page.locator("[data-focus=" + slot + "]").click();
      await page
        .locator("[data-focus=" + slot + "][aria-pressed=true]")
        .waitFor();
      await frames(5);
      await shot(slot);
    }
    await press("c");
    await frames(7);
    await shot("Glass");
    await page.locator("#glassToggle").click();
    await page.getByText("Hiện kính").waitFor();
    await page.locator("#glassToggle").click();
    await press("c");
    await frames(6);
    await press("r");
    await page.getByTitle("Chuyển màu").click();
    await press("z");
    await page.locator(".builder:not(.studio)").waitFor();
    await press("v");
    await frames(5);
    await shot("Power");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("garage.rgb")),
      "5",
    );
  } else {
    await press("z");
    await frames(6);
    await shot("Bench");
  }
  console.log("Visual controls OK");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
