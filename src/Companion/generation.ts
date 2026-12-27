import { generations } from "./config";
import { cycles, type PersonalAI } from "./statistics";
export function ready(a: PersonalAI) {
  return a.gen < generations.length - 1 && cycles(a, a.gen) > 0;
}
export function evolve(a: PersonalAI) {
  if (!ready(a)) return a;
  const gen = a.gen + 1;
  return { ...a, gen, program: gen, history: [...a.history, a.seconds] };
}
