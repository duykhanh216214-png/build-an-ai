import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { legacyKey } from "../../src/Online/protocol.ts";
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
const page = await b.newPage({ acceptDownloads: true });
const source = "http://127.0.0.1:5173/export-v23/";
const unexpected = [];
try {
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url === source || url === source + "export.js")
      return route.fulfill({
        path: resolve("tools/export-v23", url === source ? "index.html" : "export.js"),
      });
    unexpected.push(url);
    await route.abort();
  });
  await page.goto(source);
  const button = page.getByRole("button");
  assert.ok(await button.isDisabled());
  const before = JSON.stringify({ cash: 1000, minutes: 540 }, null, 2);
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [legacyKey, before]);
  await page.reload();
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  assert.equal(file.suggestedFilename(), "build-an-ai-v23.json");
  assert.equal(readFileSync(await file.path(), "utf8"), before);
  assert.equal(await page.evaluate((k) => localStorage.getItem(k), legacyKey), before);
  assert.deepEqual(unexpected, []);
  console.log("Old origin export downloaded unchanged JSON without outbound requests");
} finally {
  await b.close();
}
