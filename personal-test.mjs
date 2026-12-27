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
          stock: { d4: 1, g4070: 1 },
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
              gpu: "g4060",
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
    await page.mouse.click(
      540 + (x - 720) * 0.69 * 0.573,
      337.5 + (123 + y * 0.69 - 390) * 0.573,
    );
    await frames(1);
  };

  const ai = async () => (await read()).ai.profiles.main;
  await page.click(".personal-toggle");
  await page.locator("#ai-name").fill("NOVA Ánh");
  await click(310, 639);
  await snap("CreateAI");
  await click(990, 648);
  await page.waitForSelector("#ai-name", { state: "detached" });
  assert.equal((await ai()).name, "NOVA Ánh");
  assert.equal((await ai()).gen, 0);
  await snap("AIHome");
  await click(820, 52);
  await click(202, 706);
  assert.ok((await ai()).running);
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("build-an-ai.garage.v2")).ai.profiles.main
        .seconds >= 3,
  );
  await snap("TrainingAI");
  const before = await read();
  assert.ok(before.ai.profiles.main.stats[0] > 0 && before.cash > 1500);
  console.log("Name, icon, Gen 0, training, stats, income passed");
  await click(530, 707);
  await page.waitForFunction(() => !!document.pointerLockElement);
  await page.waitForTimeout(3300);
  const away = await read();
  assert.ok(
    away.cash > before.cash &&
      away.ai.profiles.main.seconds > before.ai.profiles.main.seconds,
  );
  console.log("Earnings away from desk passed");
  await load();
  await look(-76, 18);
  await walk("w", "Bàn làm việc");
  await press("e");
  await frames(5);
  await press("F2");
  await page.waitForSelector(".desktop");
  await frames(8);
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("build-an-ai.garage.v2")).ai.profiles.main
        .points[0] >= 100,
    null,
    { timeout: 50000 },
  );
  await frames(2);
  await page.click(".personal-toggle");
  await frames(4);
  await snap("GenReady");
  await click(1200, 710);
  assert.equal((await ai()).gen, 1);
  // Training advances in whole seconds. Fast renderers can finish the UI
  // clicks below before the first Gen 1 tick, so wait for that tick explicitly.
  await page.waitForFunction(
    () => {
      const profile = JSON.parse(localStorage.getItem("build-an-ai.garage.v2"))
        .ai.profiles.main;
      return profile.running && profile.program === 1 && profile.stats[1] > 0;
    },
    null,
    { timeout: 10000 },
  );
  await click(1000, 50);
  await snap("ProfileAI");
  await click(785, 50);
  await click(210, 710);
  const stopped = await read();
  assert.equal(stopped.ai.profiles.main.running, false);
  assert.equal(stopped.ai.profiles.main.name, "NOVA Ánh");
  assert.ok(stopped.ai.profiles.main.stats[0] >= 100);
  assert.ok(stopped.ai.profiles.main.stats[1] > 0);
  assert.equal(
    Math.round((stopped.cash - 1500) * 100),
    stopped.ai.profiles.main.earned,
  );
  await page.waitForTimeout(2200);
  assert.equal((await read()).cash, stopped.cash);
  await click(210, 710);
  const oldRate = (await ai()).rate;
  await press("p");
  await page.waitForSelector("[data-stage=off]");
  const off = await read();
  assert.equal(off.ai.profiles.main.rate, 0);
  await page.click("#pin-psu");
  await page.click("[data-wire=pcie]");
  await press("v");
  await page.getByTitle("Tháo GeForce RTX 4060").click();
  await page.locator("[data-part=g4070]").hover();
  await press("e");
  await page.waitForSelector("#snap-gpu");
  await frames(3);
  const socket = await page.locator("#snap-gpu").boundingBox();
  await page.mouse.move(
    socket.x + socket.width / 2,
    socket.y + socket.height / 2,
  );
  await page.waitForSelector("#snap-gpu.good");
  await press("e");
  await page.waitForSelector(".done");
  await page.waitForFunction(
    () =>
      !document.querySelector(".tip")?.textContent.includes("Đang thao tác"),
  );
  await press("v");
  await page.click("[data-wire=pcie]");
  await page.click("#pin-pcie");
  await page.waitForSelector("#pin-pcie.linked");
  await page.click("#pin-psu");
  assert.equal((await read()).cash, off.cash);
  await press("p");
  await page.waitForSelector(".desktop");
  await frames(6);
  const after = await read();
  assert.equal(after.pc.mounted.gpu, "g4070");
  assert.equal(after.stock.g4060, 1);
  assert.ok(after.ai.profiles.main.rate > oldRate * 1.4);
  console.log(
    "3D GPU swap, shutdown, power-on and increased income passed",
    oldRate,
    after.ai.profiles.main.rate,
  );
  await page.click(".personal-toggle");
  await frames(4);
  await click(800, 45);
  await click(210, 710);
  assert.equal((await ai()).running, false);
  const saved = await ai();
  await load();
  assert.equal((await ai()).gen, 1);
  assert.equal((await ai()).earned, saved.earned);
  assert.equal((await ai()).name, "NOVA Ánh");
  assert.deepEqual(errors, []);
  console.log("Evolution, name, stats, ledger, pause and restore passed");
} catch (e) {
  if (page)
    await page.screenshot({ path: "personal-failure.jpg", scale: "css" });
  throw e;
} finally {
  await browser.close();
}
