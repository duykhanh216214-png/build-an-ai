import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
const mode = process.argv[2];
const names = readdirSync(".");
const rules = [
  "collisions",
  "orders-test",
  ...names.filter((n) => n.endsWith("-rules.mjs")).map((n) => n.slice(0, -4)),
];
const browsers = [
  "smoke",
  "audio-decode",
  ...names
    .filter((n) => n.endsWith("-test.mjs") && !n.startsWith("orders-"))
    .map((n) => n.slice(0, -4)),
];
const part = Number(process.env.PART || 0);
if (![0, 1, 2, 3, 4].includes(part)) throw Error("Unknown shard");
const jobs =
  mode === "rules"
    ? rules
    : mode === "browsers"
      ? browsers.filter((_, i) => !part || i % 4 === part - 1)
      : process.argv.length > 2
        ? process.argv.slice(2)
        : [...rules, ...browsers];
const run = (name, ui = false) =>
  spawnSync(
    process.execPath,
    [...(ui ? ["--import", "./tests/legacy-env.mjs"] : []), name + ".mjs"],
    { stdio: "inherit", env: { ...process.env, TEST_DPR: process.env.TEST_DPR ?? "0.5" } },
  );
if (jobs.some((s) => browsers.includes(s)) && run("tests/legacy-build").status !== 0)
  process.exit(1);
const failed = [];
for (const name of jobs) {
  console.log("START", name, new Date().toISOString());
  const res = run(name, browsers.includes(name));
  console.log(res.status === 0 ? "PASS" : "FAIL", name);
  if (res.status !== 0) failed.push(name);
}
console.log(jobs.length - failed.length + "/" + jobs.length, "passed. Failures", failed);
process.exitCode = failed.length ? 1 : 0;
