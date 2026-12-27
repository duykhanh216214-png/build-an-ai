import assert from "node:assert/strict";
import { Resolution } from "./src/Core/resolution.ts";
const q = new Resolution();
function windowAt(fps, auto = true, idle = false) {
  for (let i = 0; i < Math.ceil(1.5 * fps); i++) q.step(1 / fps, auto, idle);
  return q.cap;
}
assert.equal(windowAt(20, false), 1);
assert.equal(windowAt(20, true, true), 1);
assert.equal(windowAt(20), 0.75);
assert.equal(windowAt(30), 0.625);
assert.equal(windowAt(10), 0.625);
assert.equal(windowAt(50), 0.625);
for (let j = 0; j < 14; j++) windowAt(60);
assert.equal(q.cap, 1);
console.log("Resolution limits, pause, hysteresis and recovery passed");
