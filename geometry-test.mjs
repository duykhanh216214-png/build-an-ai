import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const page = await b.newPage();
  await page.goto(process.env.DEV_URL || "http://localhost:3000/package.json");
  const results = await page.evaluate(async () => {
    const { T, bake } = await import("/src/Environment/kit.ts");
    const { shell } = await import("/src/Environment/shell.ts");
    const { work } = await import("/src/Environment/detail.ts");
    const { storage } = await import("/src/Environment/props.ts");
    return [shell, work, storage].map((build) => {
      const root = new T.Group();
      build(root);
      const stats = () => {
        let meshes = 0,
          triangles = 0;
        root.traverse((obj) => {
          if (!obj.isMesh) return;
          meshes++;
          const g = obj.geometry;
          g.computeBoundingSphere();
          if (!Number.isFinite(g.boundingSphere.radius))
            throw Error("non-finite geometry");
          triangles += (g.index?.count ?? g.attributes.position.count) / 3;
        });
        return { meshes, triangles };
      };
      const before = stats();
      bake(root);
      const after = stats();
      return {
        zone: build.name,
        before: before.meshes,
        after: after.meshes,
        triangles: after.triangles,
        loss: before.triangles - after.triangles,
      };
    });
  });
  console.table(results);
  for (const r of results) {
    assert.equal(r.loss, 0);
    assert(r.after < r.before);
  }
} finally {
  await b.close();
}
