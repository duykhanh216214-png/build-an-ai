import { generations, skills } from "./config";
export type PersonalAI = {
  id: string;
  name: string;
  icon: number;
  gen: number;
  program: number;
  running: boolean;
  points: number[];
  stats: number[];
  seconds: number;
  earned: number;
  rate: number;
  temperature: number;
  stamp: number;
  carry: number;
  history: number[];
  graph: number[];
};
export const total = (a: PersonalAI) => a.stats.reduce((s, v) => s + v, 0);
export function gain(a: PersonalAI, work: number) {
  const n = a.program;
  a.points[n] += work;
  a.stats = a.stats.map(
    (x, i) =>
      x + (n === i ? work : n === skills.length ? work / skills.length : 0),
  );
  a.seconds++;
  a.graph = [...a.graph.slice(-39), total(a)];
}
export function cycles(a: PersonalAI, n = a.program) {
  return Math.floor(a.points[n] / generations[n].goal);
}
export function progress(a: PersonalAI, n = a.program) {
  const goal = generations[n].goal;
  return {
    goal,
    current: Math.min(goal, a.points[n]),
    round: cycles(a, n),
    fraction: (a.points[n] % goal) / goal,
  };
}
