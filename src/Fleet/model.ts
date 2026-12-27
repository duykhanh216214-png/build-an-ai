import type { Save } from "../Data/game";
import { emptyPC, restorePC, type PC } from "../Assembly/system";
import { restoreBoot } from "../Power/diagnostic";
import { restoreSystem, type System } from "../OS/session";
import { roster, restoreRoster, type Roster } from "../Companion/storage";
import type { PersonalAI } from "../Companion/statistics";

export type State = { pc: PC; os: System; ai: Roster };
export type Desk = {
  id: string;
  name: string;
  bay: number;
  rgb?: number;
  graphite?: boolean;
  temperature?: number;
  stored?: State;
};
export type Fleet = {
  activeId: string;
  next: number;
  bays: number;
  nextAI: number;
  byId: Record<string, Desk>;
  library: Record<string, PersonalAI>;
};
export const firstFleet = (): Fleet => ({
  activeId: "main",
  next: 2,
  bays: 1,
  nextAI: 1,
  library: {},
  byId: { main: { id: "main", name: "PC 01", bay: 0 } },
});
export const vacant = (): State => ({
  pc: emptyPC(),
  ai: roster(),
  os: restoreSystem(),
});
export const current = (d: Save) => d.fleet?.activeId ?? "main";
export const selected = (d: Save): Desk | undefined => d.fleet.byId[current(d)];
export const profile = (d: State): PersonalAI | undefined =>
  d.ai?.profiles[d.ai.primary];
export const desks = (d: Save) => Object.values(d.fleet.byId);
export const at = (d: Save, bay: number) => desks(d).find((x) => x.bay === bay);
export const income = (d: Save) =>
  desks(d).reduce((sum, x) => sum + (profile(x.stored ?? d)?.rate ?? 0), 0);

// Only one owned copy of each machine. The selected ID has its working set in
// pc/os/ai for the v13 assembly, monitor and save API. Every other ID owns a
// stored working set. Selection exchanges references, never clones inventories.
export function stateOf(d: Save, id: string): State | undefined {
  if (!Object.hasOwn(d.fleet.byId, id)) return;
  return id === current(d)
    ? { pc: d.pc, os: d.os, ai: d.ai }
    : d.fleet.byId[id].stored;
}
export function replace(d: Save, id: string, value: Partial<State>): Save {
  const old = stateOf(d, id);
  if (!old) return d;
  if (id === current(d)) return { ...d, ...value };
  const x = d.fleet.byId[id];
  return {
    ...d,
    fleet: {
      ...d.fleet,
      byId: { ...d.fleet.byId, [id]: { ...x, stored: { ...old, ...value } } },
    },
  };
}
export function choose(d: Save, id: string): Save {
  if (id === current(d)) return d;
  const next = stateOf(d, id);
  if (!next) return d;
  const list = { ...d.fleet.byId },
    prior = selected(d);
  if (prior)
    list[prior.id] = { ...prior, stored: { pc: d.pc, os: d.os, ai: d.ai } };
  const { stored, ...desk } = list[id];
  list[id] = desk;
  return { ...d, ...next, fleet: { ...d.fleet, activeId: id, byId: list } };
}
export function cleanState(s?: Partial<State>): State {
  return {
    pc: restoreBoot(restorePC(s?.pc), s?.pc?.boot),
    os: restoreSystem(s?.os),
    ai: restoreRoster(s?.ai),
  };
}
const index = (v: number, fallback: number) =>
  Number.isSafeInteger(v) && v >= 0 ? v : fallback;
const validId = /^(?:main|pc-[1-9]\d*)$/;
export function restoreFleet(d: Save) {
  const v = d.fleet;
  if (!v || !v.byId || typeof v.byId !== "object") {
    const legacy = firstFleet();
    if (profile(d)) legacy.nextAI = 2;
    return { ...d, fleet: legacy };
  }
  const byId: Fleet["byId"] = {},
    used = new Set<number>(),
    assigned = new Set<string>();
  const fleet: Fleet = {
    byId,
    activeId: v.activeId,
    next: Math.max(2, index(v.next, 2)),
    bays: Math.max(1, index(v.bays, 1)),
    nextAI: Math.max(1, index(v.nextAI, 1)),
    library: {},
  };
  function remember(a: PersonalAI) {
    if (assigned.has(a.id)) a.id = "ai-" + fleet.nextAI++;
    assigned.add(a.id);
    fleet.nextAI = Math.max(
      fleet.nextAI,
      a.id === "main" ? 2 : Number(a.id.slice(3)) + 1,
    );
    return roster(a);
  }
  const active = profile(d);
  if (active) d.ai = remember(active);
  for (const [id, vx] of Object.entries(v.byId)) {
    if (!validId.test(id) || !vx || (!vx.stored && id !== v.activeId)) continue;
    const seq = id === "main" ? 1 : Number(id.slice(3));
    let bay = index(vx.bay, 0);
    if (used.has(bay)) {
      bay = 0;
      while (used.has(bay)) bay++;
    }
    used.add(bay);
    const desk: Desk = {
      id,
      bay,
      name:
        typeof vx.name === "string" && vx.name.trim()
          ? vx.name.trim().slice(0, 32)
          : "PC " + seq,
    };
    if (
      Number.isFinite(vx.temperature) &&
      vx.temperature! >= 0 &&
      vx.temperature! <= 200
    )
      desk.temperature = vx.temperature;
    if (typeof vx.graphite === "boolean") desk.graphite = vx.graphite;
    if (Number.isInteger(vx.rgb) && vx.rgb! >= 0 && vx.rgb! <= 5)
      desk.rgb = vx.rgb;
    if (id !== v.activeId) {
      desk.stored = cleanState(vx.stored);
      const ai = profile(desk.stored);
      if (ai) desk.stored.ai = remember(ai);
    }
    byId[id] = desk;
    fleet.next = Math.max(fleet.next, seq + 1);
    fleet.bays = Math.max(fleet.bays, bay + 1);
  }
  for (const value of Object.values(v.library ?? {})) {
    if (!value || assigned.has(value.id)) continue;
    const a = restoreRoster(roster(value)).profiles[value.id];
    if (a) {
      remember(a);
      fleet.library[a.id] = { ...a, running: false, carry: 0 };
    }
  }
  if (!Object.hasOwn(byId, fleet.activeId)) {
    if (fleet.activeId !== "" || active || Object.keys(d.pc.mounted).length) {
      const id = byId.main ? "pc-" + fleet.next++ : "main";
      const bay = used.has(0) ? fleet.bays++ : 0;
      byId[id] = { id, name: "PC 01", bay };
      fleet.activeId = id;
    } else if (Object.keys(byId).length)
      return choose({ ...d, fleet }, Object.keys(byId)[0]);
  }
  return { ...d, fleet };
}
