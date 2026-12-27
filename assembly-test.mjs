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
          stock: {
            case: 1,
            b650: 1,
            r5: 1,
            cool: 1,
            g4060: 1,
            d16: 2,
            s1: 1,
            sata: 1,
            p650: 1,
            h2: 1,
            fan: 1,
            d4: 1,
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

  const snap = async (name) => {
    if (process.env.PICS)
      await page.screenshot({ path: name + ".jpg", scale: "css" });
  };
  const wait = async () => {
    await page.waitForFunction(
      () =>
        !document.querySelector(".tip")?.textContent.includes("Đang thao tác"),
    );
  };
  const select = async (id) => {
    const button = page.locator('[data-part="' + id + '"]');
    await button.hover();
    await press("e");
  };
  const aim = async (slot) => {
    const point = page.locator("#snap-" + slot);
    await point.waitFor();
    await frames(2);
    const box = await point.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForSelector("#snap-" + slot + ".good", { timeout: 20000 });
  };
  const place = async (id, slot) => {
    await wait();
    await select(id);
    await aim(slot);
    if (slot === "board") {
      await press("r");
      await press("e");
      await page.locator(".snap.bad").waitFor();
      for (let i = 0; i < 3; i++) await press("r");
      await page.locator(".snap.good").waitFor();
    }
    if (slot === "gpu") await snap("Holding");
    await press("e");
    await page.locator(".snap").waitFor({ state: "detached" });
    await wait();
    console.log("installed", id, slot);
  };
  await snap("Start");
  await select("case");
  await page.mouse.move(0, 0);
  await press("e");
  await page.locator("#snap-frame").waitFor();
  await press("x");
  await place("case", "frame");
  await press("c");
  await wait();
  await place("b650", "board");
  await page.getByTitle("Tháo B650 Plus").click();
  await page.locator('[data-part="b650"]').waitFor();
  await place("b650", "board");
  await select("d4");
  await page.getByText(/không khớp DDR/).waitFor();
  for (const [id, s] of Object.entries({
    r5: "cpu",
    d16: "ram1",
    s1: "m2",
    g4060: "gpu",
    cool: "cooler",
    p650: "power",
    fan: "fan",
    h2: "hdd",
    sata: "sata",
  }))
    await place(id, s);
  await place("d16", "ram2");
  await page.locator(".done").waitFor();
  await page.getByTitle("Tháo B650 Plus").click();
  await page.getByText("Tháo các linh kiện phụ thuộc trước").waitFor();
  await press("x");
  await snap("Assembled");
  await press("c");
  await wait();
  await snap("Closed");
  await press("q");
  await page.waitForFunction(() => !!document.pointerLockElement);
  await load();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("build-an-ai.garage.v2")),
  );
  assert.equal(saved.pc.complete, true);
  assert.equal(saved.pc.open, false);
  assert.deepEqual(saved.stock, { d4: 1 });
  assert.equal(Object.keys(saved.pc.mounted).length, 12);
  assert.deepEqual(errors, []);
  console.log("PC complete, saved and restored");
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
