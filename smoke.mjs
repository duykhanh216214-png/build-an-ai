import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  const page = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1080, height: 675 },
    deviceScaleFactor: Number(process.env.TEST_DPR || 1),
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(120000);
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
  await look(-76, 18);
  await walk("w", "Bàn làm việc");
  await press("e");
  await page.getByText("Tắt đèn bàn").waitFor();
  await frames(4);
  console.log("desk ok");
  await press("Escape");
  await page.locator("section").waitFor();
  await page.waitForFunction(() => !document.pointerLockElement);
  for (const [name, v] of [
    ["Tự động", 0],
    ["Tiết kiệm", 0.75],
    ["Chuẩn", 1],
    ["Cao", 1.5],
  ]) {
    await page.getByText(name, { exact: true }).click();
    assert.equal(
      await page.evaluate(() =>
        Number(localStorage.getItem("garage.resolution")),
      ),
      v,
    );
  }
  const time = await page.locator(".time").innerText();
  await press("e");
  await look(300, 100);
  await page.waitForTimeout(6100);
  assert.equal(await page.locator(".time").innerText(), time);
  await page.getByText("Tiếp tục").click();
  await page.getByText("Tắt đèn bàn").waitFor();
  await press("e");
  await page.getByText("Bật đèn bàn").waitFor();
  await press("q");
  await frames(5);
  console.log("pause, unlock and resume ok");
  for (const [dx, dy, name, item] of [
    [289, 192, "Mở thùng hàng", "hộp linh kiện"],
    [286, -64, "Xem kệ hàng", "hộp carton"],
  ]) {
    await load();
    await look(dx, dy);
    await walk("w", name);
    await press("e");
    await page.getByText("Lấy " + item, { exact: false }).waitFor();
    await press("f");
    await page.getByText("Trả " + item, { exact: false }).waitFor();
    await press("f");
    await page.getByText("Lấy " + item, { exact: false }).waitFor();
    await press("e");
    await page
      .getByText("Lấy " + item, { exact: false })
      .waitFor({ state: "hidden" });
    console.log(name + " ok");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
