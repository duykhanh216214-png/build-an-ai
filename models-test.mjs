import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.DEV_URL || "http://localhost:3000/package.json");
  console.table(
    await page.evaluate(async () => {
      const { model, lid } = await import("/src/Assembly/models.ts");
      const { catalog } = await import("/src/Shop/catalog.ts");
      return [...catalog, { id: "glass" }].map((p) => {
        const g = p.id === "glass" ? lid() : model(p);
        let distant = 0,
          draws = 0,
          tris = 0,
          rotors = 0;
        g.traverse((o) => {
          if (o.name === "rotor") rotors++;
          if (o.isMesh) {
            distant +=
              (o.geometry.userData.coarse ??
                o.geometry.attributes.position.count) / 3;
            draws++;
            tris += o.geometry.attributes.position.count / 3;
            o.geometry.computeBoundingSphere();
            if (!Number.isFinite(o.geometry.boundingSphere.radius))
              throw Error(p.id);
          }
        });
        if (!draws) throw Error(p.id);
        return { id: p.id, draws, tris, distant, rotors };
      });
    }),
  );
} finally {
  await browser.close();
}
