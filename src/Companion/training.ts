import { balance as b, generations } from "./config";
import { gain, type PersonalAI } from "./statistics";
import { compute, efficiency } from "./compute";
import { centsPerSecond } from "../Economy/income";
export type Rig = ReturnType<typeof compute>;
export function speed(a: PersonalAI, pc: Rig) {
  const p = generations[a.program];
  return pc.error
    ? 0
    : (p.goal / p.seconds) *
        pc.power *
        efficiency(a, pc) *
        (a.gen === 4 ? b.advancedBoost : 1);
}
export const rate = (a: PersonalAI, pc: Rig) =>
  !a.running || pc.error ? 0 : centsPerSecond(a, pc.power * efficiency(a, pc));
// Run fixed simulation seconds so frame timing and offline catch-up give the same result.
export function advance(a: PersonalAI, pc: Rig, elapsed: number) {
  if (!a.running || pc.error) {
    a.temperature =
      b.ambient +
      (a.temperature - b.ambient) * Math.pow(1 - b.coolStep, elapsed);
    a.rate = 0;
    return;
  }
  for (let i = 0; i < elapsed; i++) {
    a.earned += rate(a, pc);
    gain(a, speed(a, pc));
    a.temperature += (pc.hot - a.temperature) * b.heatStep;
  }
  a.rate = rate(a, pc);
}
