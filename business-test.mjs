// Exercise the real monitor in an isolated single-machine save on either deployment.
import { chromium } from "playwright";
import { engine, demo, build } from "./fleet-fixture.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const E = await engine();
Object.assign(build, { hdd: "h2", sata: "sata" });
const seed = E.change(
  E.choose(demo(E, 1, Date.now()), "main"),
  "pause",
  Date.now(),
);
seed.os.volumes.s1.theme = 0;
const out = process.env.AURORA_SHOTS || "../V19/screens";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: Number(process.env.TEST_DPR || 1),
});
p.setDefaultTimeout(180000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
const frames = (n) =>
  p.evaluate(async (count) => {
    while (count-- > 0) await new Promise(requestAnimationFrame);
  }, n);
const key = (k) => p.keyboard.press(k);
const button = (name) => p.getByRole("button", { name, exact: true }).click();
const save = () =>
  p.evaluate(() => JSON.parse(localStorage.getItem("build-an-ai.garage.v2")));
const shot = async (name) => {
  await frames(2);
  await p.screenshot({ path: out + "/" + name + ".png", scale: "css" });
  console.log(name);
};
const point = (x, y) => [720 + (x - 720) * 0.764, 450 + (y - 390) * 0.764];
const click = async (x, y, button = "left") => {
  await p.mouse.click(...point(x, y), { button });
  await frames(2);
};
try {
  await p.addInitScript((d) => {
    if (!localStorage.getItem("build-an-ai.garage.v2"))
      localStorage.setItem("build-an-ai.garage.v2", JSON.stringify(d));
  }, seed);
  await p.goto(process.env.URL || "http://localhost:3000");
  await button("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await key("m");
  await button("Bàn làm việc");
  await p.waitForSelector(".personal-toggle");
  await frames(11);
  await click(126, 721);
  await click(392, 284);
  await shot("Mail");
  const first = await save(),
    mail = first.business.mail[0];
  assert.equal(mail.read, true);
  await click(983, 565);
  assert.equal(
    (await save()).business.deals.find((c) => c.id === mail.deal).status,
    "declined",
  );
  await click(1140, 140);
  await frames(3);
  await click(1314, 721);
  await shot("Hub");
  await click(362, 272);
  await shot("Filter");
  for (let i = 0; i < 5; i++) await click(360, 272);
  const offers = (await save()).business.deals.filter(
    (c) => c.source === "hub" && c.status === "available",
  );
  const n = offers.findIndex((c) => c.kind === 0);
  assert(n >= 0);
  await click(640 + (n % 2) * 434, 393 + Math.floor(n / 2) * 133);
  await click(953, 474);
  const current = async () =>
    (await save()).business.deals.find((c) => c.id === offers[n].id);
  assert.equal((await current()).status, "accepted");
  await shot("Assign");
  await click(957, 547);
  await shot("Training");
  assert.equal((await current()).pc, "main");
  await p.waitForFunction(
    (id) =>
      JSON.parse(
        localStorage.getItem("build-an-ai.garage.v2"),
      ).business.deals.some((c) => c.id === id && c.status === "ready"),
    offers[n].id,
    { timeout: 300000 },
  );
  await shot("Ready");
  const old = (await save()).cash;
  await click(950, 545);
  await click(950, 545);
  await shot("Delivered");
  const receipt = await current();
  assert.equal(receipt.status, "completed");
  assert.equal((await save()).cash, old + receipt.paid);
  await p.reload();
  await p.waitForSelector("canvas:visible");
  assert.equal((await current()).paid, receipt.paid);
  assert.equal((await save()).business.rep, receipt.rep + receipt.stars - 3);
  assert.deepEqual(errors, []);
  console.log(
    "PASS Mail decline, Hub filter, PC assignment, live training and single payout after reload",
    receipt,
  );
} catch (err) {
  await shot("Failure");
  throw err;
} finally {
  await b.close();
}
