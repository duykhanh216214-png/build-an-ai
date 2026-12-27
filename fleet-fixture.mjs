import { createServer } from "vite";
export async function engine() {
  const v = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
  });
  const parts = {};
  for (const path of [
    "Data/game",
    "Fleet/model",
    "Fleet/actions",
    "Fleet/runtime",
    "Fleet/layout",
    "Shop/catalog",
    "Power/diagnostic",
    "Power/ports",
    "Companion/manager",
    "Companion/compute",
    "Infrastructure/room",
    "Infrastructure/actions",
    "Assembly/system",
    "Player/movement",
    "OS/session",
  ]) {
    Object.assign(parts, await v.ssrLoadModule("/src/" + path + ".ts"));
  }
  await v.close();
  return parts;
}
export const build = {
  frame: "case",
  board: "b650",
  cpu: "r5",
  cooler: "cool",
  ram1: "d16",
  gpu: "g4060",
  power: "p650",
  m2: "s1",
};
export function wired(E, mounted = build) {
  let pc = { ...E.emptyPC(), mounted: { ...mounted }, open: true };
  pc.complete = E.progress(pc).every(Boolean);
  for (const k of E.available(pc)) pc = E.connect(pc, k, k);
  return { ...pc, open: false };
}
export function desktop(E, pc) {
  const os = E.restoreSystem({
    preferred: "s1",
    volumes: { s1: { percent: 100, theme: 1 } },
  });
  return { pc: E.bootSystem(E.post(E.power(E.switchPSU(pc))), os), os };
}
export function demo(E, count = 5, now = 1000) {
  let d = {
    ...structuredClone(E.initial),
    ...desktop(E, wired(E)),
    cash: 500000,
  };
  const r = d.rooms.garage;
  Object.assign(r, {
    grid: 2,
    router: 2,
    plan: 2,
    hub: 2,
    cooling: 2,
    mode: 2,
    extensions: {
      grid: count,
      router: count,
      plan: count,
      hub: count,
      cooling: Math.floor(count / 5),
    },
  });
  for (let i = 0; i < count; i++) {
    if (i) {
      d = E.operate(
        d,
        { type: "copy", name: "Node " + String(i + 1).padStart(2, "0") },
        now,
      ).data;
      d = { ...d, ...desktop(E, d.pc) };
    }
    d = E.change(
      d,
      "create",
      now,
      i % 3,
      ["Atlas", "Lumen", "Orion", "Iris", "Echo"][i % 5] + " " + (i + 1),
    );
    d = E.change(d, "run", now);
  }
  return d;
}
