// Use the browser decoder and a real Web Audio graph, no speakers required.
import { chromium } from "playwright";
import { build } from "vite";
import assert from "node:assert/strict";
const bundle = await build({
  configFile: false,
  plugins: [
    {
      name: "expose-manifest",
      transform(code, id) {
        if (id.endsWith("/Audio/mixer.ts"))
          return code + ';export { assets } from "./library";';
      },
    },
  ],
  logLevel: "silent",
  build: {
    minify: false,
    write: false,
    lib: {
      entry: "src/Audio/mixer.ts",
      name: "AudioEngine",
      formats: ["iife"],
    },
  },
});
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await b.newPage();
  await p.route("http://localhost:3000/**", (r) => {
    const url = new URL(r.request().url());
    return url.pathname === "/"
      ? r.fulfill({
          contentType: "text/html",
          body: "<button>Activate</button>",
        })
      : r.fulfill({ path: "dist" + url.pathname });
  });
  await p.goto("http://localhost:3000/");
  await p.addScriptTag({ content: bundle[0].output[0].code });
  await p.evaluate(() => {
    window.m = new AudioEngine.Mixer();
    document.onclick = () => m.unlock();
  });
  await p.click("button");
  const results = await p
    .evaluate(async () => {
      const clips = [];
      for (const [key, path] of Object.entries(AudioEngine.assets)) {
        const b = await m.buffer(key);
        let peak = 0,
          join = 0,
          sum = 0;
        for (let i = 0; i < b.numberOfChannels; i++) {
          const a = b.getChannelData(i);
          join = Math.max(join, Math.abs(a[0] - a.at(-1)));
          for (const v of a) {
            sum += v * v;
            peak = Math.max(peak, Math.abs(v));
          }
        }
        clips.push({
          key,
          path,
          peak,
          join,
          rms: Math.sqrt(sum / (b.length * b.numberOfChannels)),
          duration: b.duration,
        });
      }
      return clips;
    })
    .catch((e) => {
      throw e;
    });
  assert.equal(results.length, 107);
  for (const x of results) {
    assert.ok(
      x.peak < 1 && x.rms > 0.005 && x.duration > 0.02,
      JSON.stringify(x),
    );
  }
  const loops = results.filter((x) => x.path.endsWith(".ogg"));
  console.table(loops);
  console.log(
    "Decoded",
    results.length,
    "peak",
    Math.max(...results.map((x) => x.peak)),
  );
  assert.ok(loops.every((x) => x.join < 0.06));
  const metrics = await p.evaluate(async () => {
    const wait = (t) => new Promise((r) => setTimeout(r, t));
    const camera = {
      position: { x: 0, y: 0, z: 0 },
      matrixWorld: { elements: [1, 0, 0] },
    };
    const layers = new Map([
      ["one", { clip: "rotor", at: { x: 1, y: 0, z: 0 }, volume: 0.35 }],
    ]);
    m.listen(camera, false);
    m.scene("garage", layers);
    await wait(1050);
    const v = m.loops.get("one"),
      near = [v.gain.gain.value, v.pan.pan.value],
      music = m.loops.get("music/garage");
    camera.position.x = 10;
    m.listen(camera, false);
    m.scene("aurora", layers);
    await wait(620);
    const fade = [
      music.gain.gain.value,
      m.loops.get("music/aurora").gain.gain.value,
    ];
    const far = [v.gain.gain.value, v.pan.pan.value];
    m.set({ spatial: false });
    m.listen(camera, false);
    m.scene("training", layers);
    for (const k of ["tap1", "tap1", "tap2", "tap3"]) m.play(k);
    await wait(5);
    const distinct = m.voices.length;
    for (const k of m.cache.keys()) m.play(k);
    await wait(20);
    const count = m.voices.length;
    await wait(2800);
    const flat = [v.gain.gain.value, v.pan.pan.value];
    const final = [...m.loops.keys()];
    m.scene("training", new Map());
    await wait(600);
    const stopped = v.source.onended === null;
    const c = m.ctx;
    m.dispose();
    await wait(100);
    return {
      near,
      far,
      flat,
      fade,
      distinct,
      count,
      final,
      stopped,
      closed: c.state,
    };
  });
  console.log(metrics);
  const { near, far, flat, fade, distinct, count, final, stopped, closed } =
    metrics;
  assert.ok(
    near[0] > far[0] * 5 &&
      near[1] > 0.6 &&
      far[1] < -0.6 &&
      Math.abs(flat[1]) < 0.001 &&
      flat[0] > 0.32,
  );
  assert.ok(fade.every((x) => x > 0.02 && x < 0.53));
  assert.equal(distinct, 3);
  assert.equal(count, 12);
  assert.deepEqual(final, ["one", "music/training"]);
  assert.ok(stopped);
  assert.equal(closed, "closed");
  console.log(
    "PASS decode, loop seams, crossfades, spatial fallback, voice pool and disposal",
  );
} finally {
  await b.close();
}
