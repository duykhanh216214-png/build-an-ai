import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 1152, height: 720 },
    deviceScaleFactor: Number(process.env.TEST_DPR || 1),
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  page.setDefaultTimeout(120000);
  await page.goto(process.env.URL || "http://localhost:3000");
  await page.waitForSelector("canvas:visible");
  const frames = () =>
    page.evaluate(async () => {
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    });
  await frames();
  console.log(
    await page.evaluate(() => {
      const gl = document.querySelector("canvas").getContext("webgl2");
      return gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    }),
  );
  await page.getByRole("button", { name: "Cài đặt" }).click();
  const toggle = page.locator(".hintToggle");
  await toggle.click();
  assert.equal(
    await page.evaluate(() => localStorage.getItem("garage.hints")),
    "false",
  );
  await toggle.click();
  await page.getByText("Tiếp tục").click();
  await page.waitForFunction(() => !!document.pointerLockElement);
  await page.keyboard.press("b");
  await page.locator(".visual").first().waitFor();
  assert.equal(await page.locator(".visual").count(), 120);
  assert.equal(await page.locator(".visual[title^='Xem 3D']").count(), 116);
  const search = page.getByLabel("Tìm linh kiện");
  await search.fill("4070");
  assert.equal(await page.locator(".visual").count(), 1);
  await search.fill("");
  const sort = page.getByLabel("Sắp xếp");
  await sort.selectOption("high");
  const high = await page.locator(".visual").first().getAttribute("title");
  await sort.selectOption("low");
  assert.notEqual(
    await page.locator(".visual").first().getAttribute("title"),
    high,
  );
  for (const n of ["GeForce RTX 4070", "Aera Glacier 240", "B650 Plus"]) {
    await page.getByTitle("Xem 3D " + n).click();
    await page.getByText(n, { exact: true }).waitFor();
    await frames();
    await page.mouse.move(608, 363);
    await page.mouse.down();
    await page.mouse.move(560, 391);
    await page.mouse.up();
    await page.mouse.wheel(0, -40);
    await frames();
    await page.getByText("Đặt lại góc").click();
    if (n === "GeForce RTX 4070") {
      await page.getByText("Thêm vào giỏ").click();
      await page.getByText("Thêm vào giỏ · 1").waitFor();
    }
    if (process.env.PREFIX)
      await page.screenshot({
        path: "../Graphics/" + process.env.PREFIX + n.split(" ")[0] + ".png",
      });
    await page.keyboard.press("Escape");
    await page.locator(".market").waitFor();
    console.log("Viewed", n);
  }
  await page.keyboard.press("Escape");
  await page.locator(".money").waitFor();
  assert.equal(await page.locator(".money").innerText(), "$1,500");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
