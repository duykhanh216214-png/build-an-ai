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
  await press("v");
  await frames(3);
  await page.click("#pin-psu");
  await page.getByText(/Không thể cấp nguồn/).waitFor();
  await page.click("[data-wire=atx]");
  await page.click("#pin-eps");
  await page.getByText(/Sai cổng/).waitFor();
  assert.equal((await read()).pc.boot.wires.length, 0);
  await snap("Wrong");
  const wires = await page
    .locator("[data-wire]")
    .evaluateAll((nodes) => nodes.map((n) => n.dataset.wire));
  assert.equal(wires.length, 12);
  for (const id of wires) {
    if (id !== "atx") await page.click("[data-wire=" + id + "]");
    await page.click("#pin-" + id, { timeout: 9000 });
    await page.waitForSelector("#pin-" + id + ".linked");
  }
  console.log("12 keyed connections passed");
  await snap("Wiring");
  await page.click("#pin-power");
  await page.getByText(/Hãy bật công tắc PSU/).waitFor();
  await page.click("#pin-psu");
  await page.click("#pin-power");
  await page.waitForSelector("[data-stage=post]");
  await page.waitForSelector(".firmware");
  await frames(6);
  await snap("Bios");
  await page.locator(".disk").first().click();
  await page.getByText(/Đã chọn ổ đích/).waitFor();
  await press("F2");
  await frames(5);
  await snap("Running");
  await press("q");
  await page.waitForFunction(() => !!document.pointerLockElement);
  await load();
  const d = await read();
  assert.equal(d.pc.boot.stage, "ready");
  assert.equal(d.pc.boot.wires.length, 12);
  assert.equal(d.pc.boot.drive, "m2");
  assert.equal(d.pc.boot.psu, true);
  assert.equal(d.stock.d4, 1);
  assert.deepEqual(errors, []);
  console.log("POST, BIOS, drive selection, save and restore passed");
} catch (e) {
  if (page) await page.screenshot({ path: "boot-failure.jpg", scale: "css" });
  throw e;
} finally {
  await browser.close();
}
