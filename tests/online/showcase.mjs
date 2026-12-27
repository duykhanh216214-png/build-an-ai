// Real browser, real Auth + private Storage, real operator, and socket peers.
// The v23 fixture is injected only into an isolated browser context.
import { chromium } from "playwright";
import { run, env, local, admin, until } from "./client.mjs";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { engine, demo } from "../../fleet-fixture.mjs";
import { restoreWorkshop } from "../../src/Workshop/system.ts";
import { reconcile } from "../../src/Business/contracts.ts";
import { digest } from "../../server/legacy.ts";
import { spawn } from "../../src/Online/space.ts";
import { legacyKey } from "../../src/Online/protocol.ts";
if (!local) throw Error("Development only");
const raw = JSON.parse(
  JSON.stringify(
    reconcile(
      restoreWorkshop({
        ...demo(await engine(), 3, Date.now()),
        runId: randomUUID(),
        stock: { r5: 2 },
      }),
    ),
  ),
);
const hash = digest(raw);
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
const p = await browser.newPage({
  viewport: { width: 1440, height: 872 },
  deviceScaleFactor: Number(env.PAGE_DPR || 1),
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.name);
  console.log("Unhandled", e.message.slice(0, 120));
});
p.on("console", (e) => {
  if (e.type() === "error" && !e.text().includes("Failed to load resource")) {
    console.log("Rendering error", e.text().slice(0, 120));
    errors.push(e.type());
  }
});
p.setDefaultTimeout(120000);
const btn = (name) => p.getByRole("button", { name, exact: true });
const click = (name) => btn(name).click();
async function snap(name) {
  await p.screenshot({ path: folder + name + ".png", timeout: 120000 });
  console.log("Screen", name);
}
const frames = (n = 8) =>
  p.evaluate(async (n) => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
  }, n);
const readLegacy = () => p.evaluate((k) => localStorage.getItem(k), legacyKey);
try {
  await run(async (make) => {
    const player = await make({ start: false, name: "MinhLab" });
    const objectKey = player.id + "/" + hash + ".json";
    const people = [
      ["Khoa", 1, 3, 1, 0, 2, 1],
      ["Mina", 2, 1, 2, 0, 3, 0],
      ["AnLe", 0, 0, 1, 1, 1, 2],
      ["Linh", 1, 4, 3, 0, 4, 0],
    ];
    try {
      await p.goto("http://127.0.0.1:5173/garage/example");
      await p.locator("[name=email]").waitFor();
      await p.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), {
        key: legacyKey,
        value: raw,
      });
      const original = await readLegacy();
      await p.locator("[name=email]").fill(player.email);
      await p.locator("[name=password]").fill(player.password);
      await click("Đăng nhập");
      await btn("Gửi save để xác minh").waitFor();
      await snap("08-import");
      await click("Gửi save để xác minh");
      await btn("Kiểm tra lại").waitFor();
      assert.equal((await player.request("/me")).state, null);
      const op = spawnSync(
        process.execPath,
        ["--import", "tsx", "scripts/review.mjs", "approve", player.id, hash, "--confirm"],
        { stdio: "pipe", timeout: 45000 },
      );
      assert.equal(op.status, 0);
      await click("Kiểm tra lại");
      await click("Nhập vào tài khoản");
      await btn("Garage của tôi").waitFor();
      assert.equal(await readLegacy(), original);
      const me = await player.request("/me");
      assert.equal(me.migration, "committed");
      assert.equal(me.state.runId, raw.runId);
      assert.deepEqual(me.state.stock, raw.stock);
      assert.equal(Object.keys(me.state.fleet.byId).length, 3);
      console.log("Original legacy bytes retained, exactly one import of 3 PCs and stock");
      const peers = [];
      for (const [name, hair, color, skin, face, coat, accessory] of people) {
        const q = await make({ name });
        q.profile.appearance = { hair, color, skin, face, coat, accessory };
        await q.request("/profile", q.profile);
        const room = await q.enter();
        // Turn towards the doorway where the browser player stands.
        const self = await until(() => q.events.poses?.find((x) => x.id === q.id));
        room.send("move", {
          x: 0,
          z: 0,
          yaw: Math.atan2(self.x, self.z - spawn(false).z),
          run: false,
          jump: false,
          seq: 1,
        });
        peers.push(q);
      }
      await until(() => peers.every((v) => v.events.roster.members.length === people.length + 1));
      const poses = peers[0].events.poses;
      assert.equal(new Set(poses.map((v) => [v.x, v.z].join(","))).size, 5);
      await p.locator(".ow-location").getByText(/5\/8/).waitFor();
      await frames();
      peers[1].room.send("emote", "wave");
      await snap("09-world-live");
      await click("Cộng đồng");
      await p.getByText("Khoa", { exact: true }).waitFor();
      await snap("10-presence");
      await click("Đóng");
      await click("Garage của tôi");
      await btn("Vào Garage").waitFor();
      await click("Vào Garage");
      await player.request("/profile", { ...player.profile, publicAccess: true });
      const guest = peers[2];
      const room = await guest.enter(player.id);
      room.send("move", { x: 0, z: 0, yaw: Math.PI - 0.49, run: false, jump: false, seq: 1 });
      await until(() => guest.events.poses?.length === 2 && guest.events.garage?.activity, 16000);
      const list = guest.events.garage;
      assert.equal(Object.keys(list.activity).length, 3);
      for (const v of Object.values(list.activity))
        assert.deepEqual(Object.keys(v).sort(), [
          "aurora",
          "online",
          "paused",
          "progress",
          "stage",
        ]);
      for (const value of ["Atlas", "Lumen", "Orion", "history", "paid", "accuracy", "weights"])
        assert.ok(!JSON.stringify(list).includes(value));
      const [a, b] = guest.events.poses;
      assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 0.9);
      await frames(8);
      await snap("11-garage-live");
      assert.equal(await readLegacy(), original);
      assert.deepEqual(errors, []);
      console.log(
        "Five unique spawns, room, live visitor, public activity without private data, original local backup intact",
      );
    } finally {
      if (errors.length) await snap("failure-webgl").catch(() => {});
      await p.close();
      await admin.storage.from("garage-imports").remove([objectKey]);
    }
  });
} catch (e) {
  if (!p.isClosed()) await snap("failure-showcase");
  console.error(
    "Showcase failed",
    e.message.split("\n")[0].slice(0, 110),
    e.stack
      .split("\n")
      .filter((line) => line.includes("showcase.mjs"))
      .slice(-2),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
