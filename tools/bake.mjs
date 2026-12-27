// Export the static scene from Vite. Animated parts and transparent decals never block bounce light.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  await page.goto(
    (process.env.DEV_URL || "http://127.0.0.1:4211") + "/package.json",
  );
  const data = await page.evaluate(async () => {
    const { T, bake } = await import("/src/Environment/kit.ts");
    const { work } = await import("/src/Environment/detail.ts");
    const { shell } = await import("/src/Environment/shell.ts");
    const { storage } = await import("/src/Environment/props.ts");
    const floats = [];
    for (const build of [shell, work, storage]) {
      const g = new T.Group();
      build(g);
      bake(g);
      g.traverse((o) => {
        if (
          o.isMesh &&
          !o.material.transparent &&
          !o.material.isMeshBasicMaterial
        )
          for (const n of o.geometry.attributes.position.array) floats.push(n);
      });
    }
    const bytes = new Uint8Array(new Float32Array(floats).buffer);
    let s = "";
    for (let i = 0; i < bytes.length; i += 8192)
      s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  });
  writeFileSync("/tmp/workshop.tri", Buffer.from(data, "base64"));
} finally {
  await browser.close();
}
execFileSync("g++", [
  "tools/irradiance.cpp",
  "-fopenmp",
  "-O3",
  "-l:libembree4.so.4",
  "-o",
  "/tmp/bakeWorkshop",
]);
execFileSync("/tmp/bakeWorkshop", [], { stdio: "inherit" });
for (const map of ["slab", "north", "east", "south", "west", "peg", "table"]) {
  execFileSync("convert", [
    "/tmp/" + map + ".pgm",
    "-blur",
    "0x0.75",
    "-quality",
    "92",
    "public/surfaces/light-" + map + ".webp",
  ]);
}
