import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1080, height: 675 },
    deviceScaleFactor: Number(process.env.TEST_DPR || 1),
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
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

  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const cap = async (name) => {
    if (process.env.CAPTURE) await page.screenshot({ path: name + ".jpg" });
  };
  await press("b");
  await page.waitForFunction(() => !document.pointerLockElement);
  await click("GPU");
  await click("Thêm GeForce RTX 4070");
  await click("Tăng GeForce RTX 4070");
  await click("Tăng GeForce RTX 4070");
  assert.ok(await page.getByRole("button", { name: "Đặt hàng" }).isDisabled());
  for (let i = 0; i < 3; i++) await click("Giảm GeForce RTX 4070");
  await click("Tất cả");
  await click("Thêm Ryzen 5 7600");
  await click("Thêm GeForce RTX 4060");
  await click("Thêm Viper 16 GB");
  await click("Tăng Viper 16 GB");
  await cap("Shop");
  await click("Đặt hàng");
  await page.getByText(/Đang giao/).waitFor();
  assert.equal(await page.locator("nav strong").innerText(), "$894");
  await press("i");
  await page.getByText(/Kho chưa có/).waitFor();
  await press("o");
  await page.getByText("Đã đến Garage").waitFor();
  await cap("Order");
  console.log("budget, cart, order, transit passed");
  await press("Escape");
  await page.waitForFunction(() => !!document.pointerLockElement);
  await look(126, 192);
  await walk("w", "Nhận hàng vào kho");
  await cap("Delivery");
  await press("e");
  await press("i");
  await page.getByText("4 linh kiện", { exact: true }).waitFor();
  await cap("Inventory");
  await load();
  assert.equal(await page.locator(".money").innerText(), "$894");
  await press("i");
  await page.getByText("Số lượng × 2").waitFor();
  assert.equal(await page.locator(".part").count(), 3);
  await press("o");
  await page.getByText("Đã nhập kho").waitFor();
  assert.deepEqual(errors, []);
  console.log("pickup, inventory and reload passed");
} finally {
  await browser.close();
}
