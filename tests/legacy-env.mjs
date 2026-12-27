import { chromium } from "playwright";
import { createServer } from "vite";
import path from "node:path";
import { mkdirSync } from "node:fs";
const out = path.resolve("artifacts/legacy");
mkdirSync(out, { recursive: true });
process.env.OUT = out;
process.env.AURORA_SHOTS = out;
let vite;
const launch = chromium.launch.bind(chromium);
chromium.launch = async (options) => {
  const browser = await launch(options),
    newPage = browser.newPage.bind(browser);
  browser.newPage = async (opts) => {
    const p = await newPage(opts);
    p.setDefaultTimeout(150000);
    const screenshot = p.screenshot.bind(p);
    p.screenshot = (o) =>
      screenshot(o?.path ? { ...o, path: path.join(out, path.basename(o.path)) } : o);
    await p.route("http://localhost:3000/**", async (route) => {
      const url = new URL(route.request().url()).pathname;
      if (url === "/package.json") {
        await route.fulfill({ body: "<!doctype html>", contentType: "text/html" });
        return;
      }
      if (url.startsWith("/src/") || url.startsWith("/node_modules/") || url.startsWith("/@")) {
        vite ??= await createServer({
          server: { middlewareMode: true, hmr: false },
          optimizeDeps: { noDiscovery: true },
        });
        const result = await vite.transformRequest(url);
        return route.fulfill({ body: result.code, contentType: "text/javascript" });
      }
      const file = url === "/" ? "/index.html" : url;
      await route.fulfill({ path: path.resolve("test-dist") + file });
    });
    return p;
  };
  browser.on("disconnected", () => vite?.close());
  return browser;
};
