import { balance as b, generations } from "../Companion/config";
import { total, type PersonalAI } from "../Companion/statistics";
export function centsPerSecond(a: PersonalAI, throughput: number) {
  const skill = 1 + Math.min(b.skillCap, total(a) / b.skillScale);
  return Math.round(
    b.baseCents * throughput * generations[a.gen].bonus * skill,
  );
}
