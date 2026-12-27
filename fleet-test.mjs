import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { engine, demo } from "./fleet-fixture.mjs";
const E = await engine(),
  key = "build-an-ai.garage.v2",
  out = process.env.OUT || "../Phase9";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: Number(process.env.TEST_DPR || 1),
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
p.on("console", (m) => {
  if (m.type() === "error") {
    errors.push(m.text());
    console.error(m.text());
  }
});
p.setDefaultTimeout(180000);
const shot = async (name) => {
  await frames(3);
  await p.screenshot({ path: out + "/" + name + ".png", scale: "css" });
  console.log(name);
};
const frames = (n) =>
  p.evaluate(async (n) => {
    while (n-- > 0) await new Promise(requestAnimationFrame);
  }, n);
const press = (k) => p.keyboard.press(k);
const read = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const button = (name) => p.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const bay = (i) => p.locator('[data-bay="' + i + '"]').click();
const submit = () => p.locator(".veil9 [type=submit]").click();
const select = async (id) =>
  p.waitForFunction(
    ([k, id]) => JSON.parse(localStorage.getItem(k)).fleet.activeId === id,
    [key, id],
  );
try {
  let fixture = E.choose(demo(E, 8, Date.now()), "pc-3");
  fixture.cash = 8650;
  fixture.stock = { ac2: 1, b650: 1, d16: 2, net2: 1, th3: 1 };
  for (const [i, x] of E.desks(fixture).entries()) {
    x.graphite = i % 2 === 0;
    x.rgb = [1, 4, 5, 1, 0, 2, 0, 5][i];
    const { pc } = x.stored ?? fixture;
    if (i % 2) pc.mounted.cooler = "aio";
    if (i === 4 || i === 7) pc.mounted.gpu = "g4070";
  }
  fixture = E.settle(fixture, Date.now());
  await p.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v));
    },
    [key, fixture],
  );
  await p.goto(process.env.URL || "http://localhost:3000");
  await frames(7);
  await click("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await shot("FirstPerson");
  await press("m");
  await p.locator(".detail9").waitFor();
  await shot("Garage");
  await p.mouse.click(886, 435);
  await select("pc-2");
  await p.mouse.move(513, 495);
  await p.mouse.down();
  await p.mouse.move(472, 465);
  await p.mouse.up();
  await p.mouse.wheel(0, 330);
  await shot("Orbit");
  await click("Danh sách");
  await shot("Management");
  await p.getByLabel("Tìm cấu hình").fill("4070");
  assert.equal(await p.locator("[data-machine]").count(), 2);
  await p.getByLabel("Tìm cấu hình").fill("");
  await p.locator('[data-machine="pc-3"]').click();
  await click("Đổi tên");
  await p.getByLabel("Tên máy").fill("Astra");
  await submit();
  assert.equal((await read()).fleet.byId["pc-3"].name, "Astra");
  await click("Sao chép");
  await submit();
  await select("pc-9");
  const clone = await read();
  assert(!clone.ai.primary && !clone.pc.boot.psu);
  assert.deepEqual(clone.pc.mounted, fixture.pc.mounted);
  assert(!clone.os.preferred);
  // New machines ship without external connections. Fit a stock lead first.
  assert(!clone.rooms.garage.outlets.includes("pc-9"));
  await click("Bố trí");
  await frames(3);
  await click(/Dây điện ngắn/);
  const base = clone.workshop.places["pc-9"];
  assert.equal(await p.locator(".build20").count(), 0);
  await p.waitForFunction(() => !!document.pointerLockElement);
  let yaw = 0.06,
    pitch = -0.118;
  const hit = async (side, up, front) => {
    const x = base.x + front,
      z = base.z - side,
      dx = Math.round((yaw - Math.atan2(-x, 2.32 - z)) / 0.00245),
      dy = Math.round(
        (pitch - Math.atan2(base.y + up - 1.7, Math.hypot(x, 2.32 - z))) /
          0.00245,
      );
    yaw -= dx * 0.00245;
    pitch -= dy * 0.00245;
    await p.evaluate(
      ([movementX, movementY]) =>
        document.dispatchEvent(
          new MouseEvent("mousemove", { movementX, movementY }),
        ),
      [dx, dy],
    );
    await frames(3);
    await p.mouse.down();
    await p.mouse.up();
    await p.waitForTimeout(400);
    await frames(4);
  };
  await hit(-0.117, 0.106, 0.199);
  await hit(-0.182, 0.024, 0.298);
  assert((await read()).rooms.garage.outlets.includes("pc-9"));
  await press("m");
  await click("Bật máy");
  await p.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).pc.boot.stage === "bios",
    key,
  );
  await click("Tắt máy");
  await click("Cầm PC");
  await click("Tháo dây và cầm");
  await p.locator(".build20 select").selectOption("-1");
  await frames(3);
  await p.mouse.click(951, 450);
  await frames(2);
  assert.equal((await read()).workshop.places["pc-9"].support, -1);
  assert.deepEqual(
    (await read()).workshop.places["pc-2"],
    clone.workshop.places["pc-2"],
  );
  await click("Về quản lý");
  await bay(2);
  await click("Dừng AI");
  await click("Chuyển");
  await submit();
  assert(!(await read()).ai.primary);
  await bay(8);
  assert.equal((await read()).ai.primary, fixture.ai.primary);
  await click("Xóa máy");
  await click("Hủy");
  assert((await read()).fleet.byId["pc-9"]);
  await click("Xóa máy");
  await submit();
  const after = await read();
  assert(!after.fleet.byId["pc-9"]);
  assert(after.fleet.library[fixture.ai.primary]);
  await bay(2);
  await click(/Gán AI ·/);
  await submit();
  await click("Chạy AI");
  await click("Đã cắm LAN");
  assert.equal((await read()).ai.profiles[fixture.ai.primary].rate, 0);
  await click("Cắm LAN");
  assert((await read()).ai.profiles[fixture.ai.primary].rate > 0);
  await click("Bàn làm việc");
  await frames(7);
  await shot("Aurora");
  await press("q");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await press("m");
  await click("Tạo PC");
  await p.getByLabel("Tên máy").fill("Workshop");
  await submit();
  await select("pc-10");
  await click("Vào máy");
  await frames(7);
  await press("c");
  await p.waitForFunction(
    () =>
      !document.querySelector(".tip")?.textContent.includes("Đang thao tác"),
  );
  await frames(5);
  await p.locator('[data-part="b650"]').hover();
  await press("e");
  await p.locator("#snap-board").waitFor();
  await frames(3);
  const spot = await p.locator("#snap-board").boundingBox();
  await p.mouse.move(spot.x + spot.width / 2, spot.y + spot.height / 2);
  await p.locator("#snap-board.good").waitFor();
  await press("e");
  await p.locator("#snap-board").waitFor({ state: "detached" });
  assert.equal((await read()).pc.mounted.board, "b650");
  assert.equal((await read()).fleet.byId["pc-3"].stored.pc.mounted.cpu, "r5");
  await shot("Builder");
  await press("q");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await press("b");
  await p.getByLabel("Thương hiệu").selectOption("AMD");
  await p.getByLabel("Phân khúc").selectOption("Workstation");
  assert.equal(await p.locator(".visual").count(), 2);
  await p.getByLabel("Phân khúc").selectOption("");
  await shot("Shop");
  await p.reload();
  await p.waitForSelector("canvas:visible");
  await frames(6);
  const saved = await read();
  assert.equal(saved.fleet.activeId, "pc-10");
  assert.equal(saved.fleet.byId["pc-3"].name, "Astra");
  assert.equal(saved.pc.mounted.board, "b650");
  assert.deepEqual(errors, []);
  console.log(
    "PASS multi-PC 3D selection, orbit, filters, rename, copy, power, independent placement, transfer, cancellation, delete, restore, AI run & LAN, Aurora, assembly, catalog and reload",
  );
} catch (err) {
  await p
    .screenshot({ path: out + "/FleetError.png", scale: "css", timeout: 15000 })
    .catch(() => {});
  console.log((await read())?.fleet?.activeId);
  throw err;
} finally {
  await browser.close();
}
