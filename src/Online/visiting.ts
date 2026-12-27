import { initial, type Save } from "../Data/game";
import { vacant } from "../Fleet/model";
import type { view } from "./public";
export type Visible = ReturnType<typeof view>;
export function visit(v: Visible) {
  const d: Save = structuredClone(initial);
  d.lamp = v.lamp;
  d.open = v.open;
  d.taken = v.taken;
  d.pc = v.pc;
  d.fleet = { ...d.fleet, activeId: v.activeId, bays: v.bays, byId: {} };
  for (const { pc, ...desk } of v.desks)
    d.fleet.byId[desk.id] = { ...desk, ...(pc ? { stored: { ...vacant(), pc } } : {}) };
  d.rooms.garage = { ...d.rooms.garage, ...v.room };
  d.workshop = { ...v.workshop, next: 0 };
  return d;
}
