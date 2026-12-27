import { generations, skills, balance } from "./config";
import type { PersonalAI } from "./statistics";
export function createAI(name: string, icon: number, now: number): PersonalAI {
  return {
    id: "main",
    name: name.trim().slice(0, 32),
    icon,
    gen: 0,
    program: 0,
    running: false,
    points: generations.map(() => 0),
    stats: skills.map(() => 0),
    seconds: 0,
    earned: 0,
    rate: 0,
    temperature: balance.ambient,
    stamp: now,
    carry: 0,
    history: [0],
    graph: [0],
  };
}
export type Roster = { primary: string; profiles: Record<string, PersonalAI> };
export const roster = (ai?: PersonalAI): Roster => ({
  primary: ai?.id ?? "",
  profiles: ai ? { [ai.id]: ai } : {},
});
const positive = (n: number) => Number.isFinite(n) && n >= 0;
const list = (x: number[], n: number) =>
  Array.isArray(x) && x.length === n && x.every(positive);
export function restoreRoster(value?: Roster) {
  const id = value?.primary || "main";
  if (!/^(main|ai-[1-9]\d*)$/.test(id)) return roster();
  const a = value?.profiles?.[id];
  if (
    !a ||
    typeof a.name !== "string" ||
    !a.name.trim() ||
    !Number.isInteger(a.gen) ||
    !generations[a.gen] ||
    !Number.isInteger(a.program) ||
    a.program < 0 ||
    a.program > a.gen ||
    !list(a.stats, skills.length) ||
    !list(a.points, generations.length) ||
    !Number.isSafeInteger(a.earned) ||
    !positive(a.earned) ||
    !positive(a.seconds)
  )
    return roster();
  return roster({
    ...a,
    id,
    icon: [0, 1, 2].includes(a.icon) ? a.icon : 0,
    running: a.running === true,
    rate: 0,
    temperature: positive(a.temperature) ? a.temperature : balance.ambient,
    stamp: positive(a.stamp) ? a.stamp : Date.now(),
    carry: positive(a.carry) && a.carry < 1000 ? a.carry : 0,
    graph:
      Array.isArray(a.graph) && a.graph.every(positive)
        ? a.graph.slice(-40)
        : [],
    history: list(a.history, a.gen + 1) ? a.history : Array(a.gen + 1).fill(0),
  });
}
