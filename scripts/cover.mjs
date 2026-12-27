// Render promotional art from the actual v23 Garage and PC models. Isolated test build.
import { build } from "vite";
import { chromium } from "playwright";
import { engine, demo } from "../fleet-fixture.mjs";
import { resolve } from "node:path";
const E = await engine();
const data = demo(E, 1, Date.now());
data.lamp = true;
data.pc.open = true;
data.fleet.byId.main.rgb = 5;
data.fleet.byId.main.graphite = false;
await build({
  mode: "legacy-test",
  build: { outDir: "artifacts/cover" },
  plugins: [
    {
      name: "photo",
      enforce: "pre",
      transform(c, id) {
        if (id.endsWith("/src/main.tsx")) return c.replace("./Online/Root", "./Core/Game");
        if (id.endsWith("/src/Core/Game.tsx"))
          return c.replace("<Cabling game={game} />", "").replace(
            "    const priorBay = manager.bay,",
            `
    if(window.shot){
     camera.position.set(...window.shot.slice(0,3))
     camera.fov=window.shot[6]
     camera.lookAt(...window.shot.slice(3,6))
     camera.updateProjectionMatrix()
     camera.updateMatrixWorld()
     window.framesRendered=(window.framesRendered??0)+1
    }
    const priorBay = manager.bay,`,
          );
      },
    },
  ],
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 1520 } });
  p.setDefaultTimeout(180000);
  await p.route("http://localhost:4311/**", (route) => {
    const name = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: resolve("artifacts/cover" + (name === "/" ? "/index.html" : name)),
    });
  });
  await p.addInitScript((d) => {
    localStorage.setItem("build-an-ai.garage.v2", JSON.stringify(d));
    localStorage.setItem("garage.resolution", "1");
  }, data);
  p.on("pageerror", (e) => console.log("Render error", e.message));
  await p.goto("http://localhost:4311");
  await p.locator("canvas").first().waitFor();
  await p.addStyleTag({ content: "main>*:not(:first-child){display:none!important}" });
  const shots = [
    [-0.55, 1.56, -2.05, -1.64, 1.26, -3.14, 48],
    [-2.41, 1.48, -2.08, -1.51, 1.24, -3.18, 55],
    [-1.08, 1.49, -1.91, -1.61, 1.22, -3.2, 48],
    [-1.2, 1.55, -0.94, -1.59, 1.29, -3.16, 60],
  ];
  for (const [i, pos] of shots.slice(0, 2).entries()) {
    await p.evaluate((pos) => {
      window.shot = pos;
      window.framesRendered = 0;
    }, pos);
    await p.waitForFunction((n) => window.framesRendered > n, i ? 3 : 5);
    await p.screenshot({ path: "artifacts/display-" + i + ".jpg", quality: 93 });
  }
} finally {
  await browser.close();
}
