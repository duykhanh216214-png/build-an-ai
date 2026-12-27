import { Vector3 } from "three";
import type { Save } from "../Data/game";
export const price = 25;
// Stable negative power IDs keep legacy wall, rack and Ethernet ports intact.
export const mounts = [
  { id: -4, name: "Bàn làm việc", at: new Vector3(-0.42, 0.9, -2.745), yaw: 0 },
  {
    id: -5,
    name: "Tủ dụng cụ",
    at: new Vector3(-3.038, 0.89, -1.58),
    yaw: Math.PI / 2,
  },
  {
    id: -6,
    name: "Tủ điện",
    at: new Vector3(3.048, 1.29, 2.16),
    yaw: -Math.PI / 2,
  },
];
export const mount = (id: number) => mounts.find((m) => m.id === id);
export function install(d: Save, id: number) {
  const ws = d.workshop,
    ids = ws?.extra ?? [];
  if (
    !ws ||
    !mount(id) ||
    ids.includes(id) ||
    ids.length >= 3 ||
    d.cash < price
  )
    return d;
  return {
    ...d,
    cash: Math.round((d.cash - price) * 100) / 100,
    workshop: { ...ws, extra: [...ids, id] },
  };
}
