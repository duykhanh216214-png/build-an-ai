import assert from "node:assert/strict";
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { run, env, admin, local, until } from "./client.mjs";
import { fresh } from "../../server/simulation.ts";
import { digest } from "../../server/legacy.ts";
import { build } from "../../fleet-fixture.mjs";
if (!local) throw Error("Local development only");
const folder = "artifacts/online/";
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: env.CHROMIUM || "/usr/bin/chromium",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [],
  p = await browser.newPage({
    viewport: { width: 1080, height: 675 },
    deviceScaleFactor: Number(env.PAGE_DPR || 0.55),
  });
p.setDefaultTimeout(120000);
p.on("pageerror", (e) => errors.push(e.name));
p.on("response", (r) => {
  if (r.status() >= 400) {
    console.log("Unexpected HTTP", r.status(), new URL(r.url()).pathname);
    errors.push(r.status());
  }
});
const key = (s) => p.keyboard.press(s);
const button = (s) => p.getByRole("button", { name: s, exact: true });
const frames = (n = 3) =>
  p.evaluate(async (n) => {
    for (let j = 0; j < n; j++) await new Promise(requestAnimationFrame);
  }, n);
const shot = (n) => p.screenshot({ path: folder + n + ".png", timeout: 90000 });
const wait = () =>
  p.waitForFunction(() => !document.querySelector(".tip")?.textContent.includes("Đang thao tác"));
const choose = async (id) => {
  await p.locator('[data-part="' + id + '"]').hover();
  await key("e");
};
try {
  await run(async (make) => {
    const user = await make({ start: false });
    const raw = JSON.parse(
      JSON.stringify({
        ...fresh(Date.now()),
        stock: { ...Object.fromEntries(Object.values(build).map((id) => [id, 1])), d4: 1 },
      }),
    );
    const hash = digest(raw),
      read = async () => (await user.request("/me")).state;
    const saved = async (fn) => until(async () => fn(await read()), 24000);
    try {
      await user.request("/import", raw);
      const op = spawnSync(
        process.execPath,
        ["--import", "tsx", "scripts/review.mjs", "approve", user.id, hash, "--confirm"],
        { stdio: "pipe", timeout: 45000 },
      );
      assert.equal(op.status, 0);
      await user.request("/bootstrap", { mode: "import", settings: { quality: 0.75 } });
      await p.goto("http://127.0.0.1:5173/");
      await p.locator("[name=email]").fill(user.email);
      await p.locator("[name=password]").fill(user.password);
      await button("Đăng nhập").click();
      await button("Garage của tôi").click();
      await button("Vào Garage").click();
      await p.waitForFunction(() => !!document.pointerLockElement);
      await frames(6);
      await p.evaluate(() =>
        document.dispatchEvent(new MouseEvent("mousemove", { movementX: -76, movementY: 18 })),
      );
      await p.keyboard.down("w");
      await p.getByText("Bàn làm việc", { exact: false }).waitFor();
      await p.keyboard.up("w");
      await key("e");
      await p.getByText("Tắt đèn bàn").waitFor();
      await frames(4);
      console.log("First-person controls, location and desk");
      for (const [slot, id] of Object.entries(build)) {
        await wait();
        await choose(id);
        const snap = p.locator("#snap-" + slot);
        await snap.waitFor();
        await frames(2);
        const rect = await snap.boundingBox();
        await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
        await p.locator("#snap-" + slot + ".good").waitFor();
        await key("e");
        await snap.waitFor({ state: "detached" });
        await saved((d) => d.pc.mounted[slot] === id);
        await wait();
        console.log("Confirmed", id, slot);
        if (slot === "frame") {
          await key("c");
          await saved((d) => d.pc.open);
          await frames();
        }
        if (slot === "board") {
          await choose("d4");
          await p.getByText(/không khớp DDR/).waitFor();
        }
      }
      await p.locator(".done").waitFor();
      assert.deepEqual((await read()).stock, { d4: 1 });
      await shot("12-assembled");
      await key("v");
      await frames();
      const wires = await p
        .locator("[data-wire]")
        .evaluateAll((nodes) => nodes.map((n) => n.dataset.wire));
      assert.ok(wires.length >= 6);
      for (const id of wires) {
        await p.click("[data-wire=" + id + "]");
        await p.click("#pin-" + id);
        await p.locator("#pin-" + id + ".linked").waitFor();
      }
      assert.equal((await read()).pc.boot.wires.length, wires.length);
      console.log("Confirmed wired connections", wires.length);
      await p.click("#pin-psu");
      await saved((d) => d.pc.boot.psu);
      await p.click("#pin-power");
      await p.locator(".firmware").waitFor();
      await shot("13-post");
      await p.locator(".disk").first().click();
      await saved((d) => d.pc.boot.drive === "m2");
      await p.locator(".install").waitFor();
      await key("F2");
      await p.locator(".firmware").waitFor({ state: "detached" });
      await key("F2");
      await p.click(".install");
      await p.locator(".desktop").waitFor();
      await frames(5);
      await shot("14-aurora");
      assert.equal((await read()).os.volumes.s1.percent, 100);
      await p.reload();
      await button("Garage của tôi").waitFor();
      const state = await read();
      assert.deepEqual(state.pc.mounted, build);
      assert.equal(state.pc.boot.stage, "ready");
      assert.equal(state.os.volumes.s1.percent, 100);
      assert.deepEqual(errors, []);
      console.log("POST, drive, Aurora desktop on monitor and cloud reload passed");
    } catch (e) {
      console.error(
        "Last state",
        (
          await p
            .locator("body")
            .innerText()
            .catch(() => "-")
        ).slice(-280),
      );
      await shot("failure-desk").catch(() => {});
      throw e;
    } finally {
      await p.close();
      await admin.storage.from("garage-imports").remove([user.id + "/" + hash + ".json"]);
    }
  });
} finally {
  await browser.close();
}
