// Exercise the real monitor in an isolated two-machine save on either deployment.
import { chromium } from "playwright";
import { engine, demo, build } from "./fleet-fixture.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const E = await engine();
Object.assign(build, { hdd: "h2", sata: "sata" });
const seed = E.choose(demo(E, 2, Date.now()), "main");
seed.os.volumes.s1.theme = 0;
for (const x of Object.values(seed.fleet.byId)) {
  const a = E.profile(x.stored ?? seed);
  a.running = false;
  a.rate = 0;
}

const out = process.env.AURORA_SHOTS || "../V23/screens";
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
const requests = [];
p.on("request", (r) => {
  if (r.url().includes("assets/audio/"))
    requests.push(r.url().split("/").at(-1));
});
p.on("console", (e) => {
  if (e.text().includes("Audio unavailable")) errors.push(e.text());
});
await p.addInitScript(() => {
  window.sounds = [];
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      super(...args);
      window.sounds.push(this);
      this.starts = [];
    }
    createDynamicsCompressor() {
      const limiter = super.createDynamicsCompressor();
      this.probe = this.createAnalyser();
      limiter.connect(this.probe);
      return limiter;
    }
    createBufferSource() {
      const s = super.createBufferSource(),
        start = s.start.bind(s);
      s.start = (...args) => {
        this.starts.push([s.loop, s.buffer.duration]);
        return start(...args);
      };
      return s;
    }
  };
});
const level = async () =>
  p.evaluate(() => {
    const a = window.sounds[0].probe,
      data = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(data);
    return Math.max(...data.map(Math.abs));
  });
const prefs = () =>
  p.evaluate(() => JSON.parse(localStorage.getItem("garage.audio.v1")));
try {
  await p.addInitScript((d) => {
    if (!localStorage.getItem("build-an-ai.garage.v2"))
      localStorage.setItem("build-an-ai.garage.v2", JSON.stringify(d));
  }, seed);
  await p.goto(process.env.URL || "http://localhost:3000");
  await p.getByRole("button", { name: "Vào Garage" }).waitFor();
  assert.equal(await p.evaluate(() => window.sounds.length), 0);
  await button("Vào Garage");
  await p.waitForFunction(() => !!document.pointerLockElement);
  await frames(5);
  await shot("Garage");
  await key("m");
  await button("Bàn làm việc");
  await p.waitForSelector(".personal-toggle");
  await frames(11);
  await shot("Desktop");
  await click(258, 722);
  await shot("Start");
  await p.keyboard.type("cai dat");
  await key("Enter");
  await shot("Settings");

  await click(417, 581);
  await shot("Mixer");
  await p.mouse.move(...point(800, 284));
  await p.mouse.down();
  await p.mouse.move(...point(947, 284), { steps: 4 });
  await p.mouse.up();
  await frames(2);
  console.log("drag", await prefs());
  assert.ok(Math.abs((await prefs()).master - 67) <= 2);
  for (const [i, k] of ["music", "sfx", "environment", "ui"].entries()) {
    await click(905, 338 + 54 * i);
    assert.ok(Math.abs((await prefs())[k] - 50) <= 2);
  }
  await click(848, 567);
  assert.equal((await prefs()).spatial, false);
  await click(651, 567);
  assert.equal((await prefs()).mute, true);
  await p.waitForTimeout(700);
  assert.ok((await level()) < 0.001);
  await click(1010, 567);
  assert.deepEqual(await prefs(), {
    master: 78,
    music: 36,
    sfx: 80,
    environment: 50,
    ui: 68,
    mute: false,
    spatial: true,
  });
  await click(897, 338);
  await p.waitForTimeout(800);
  const before = await prefs();
  const sound = await p.evaluate(() =>
    window.sounds.map((c) => [
      c.state,
      c.starts.filter((a) => a[0]).length,
      c.starts.length,
    ]),
  );
  console.log(sound, requests, errors, "level", await level());
  assert.equal(sound.length, 1);
  assert.equal(sound[0][0], "running");
  assert.ok(sound[0][1] >= 8);
  assert.ok((await level()) > 0.001);
  for (const f of [
    "garage.ogg",
    "aurora.ogg",
    "rotor.ogg",
    "airflow.ogg",
    "slider.wav",
  ])
    assert.ok(requests.includes(f), f);
  await p.reload();
  await button("Vào Garage");
  await frames(4);
  assert.deepEqual(await prefs(), before);
  assert.equal((await save()).pc.mounted.cpu, build.cpu);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 3D monitor, sliders, mute, reset, game saves, settings, music and fans",
  );
} catch (err) {
  console.log(errors, requests);
  await shot("Failure");
  throw err;
} finally {
  await b.close();
}
