import { Box3, Vector3, Ray } from "three";
export const numberOf = (bay: number) => String(bay + 1).padStart(2, "0");
export const depth = (count: number) =>
  Math.max(0, Math.ceil((count - 13) / 24)) * 4;
export type Bay = { x: number; y: number; z: number; yaw: number; box: Box3 };
function station(i: number): Bay {
  const n = i - 1,
    annex = Math.floor((n + 12) / 24),
    side = Math.floor(n / 12) % 2 === 0 ? -1 : 1;
  const x = i ? side * (annex ? 2.86 : 2.23) : -1.63;
  const z = i ? (annex ? 4 * annex + 0.86 : -0.37) + 0.745 * (n % 4) : -3.168;
  const yaw = i ? (-side * Math.PI) / 2 : 0;
  const y = i ? 0.877 + Math.floor((n % 12) / 4) * 0.687 : 0.956;
  const w = i ? 0.19 : 0.32,
    d = i ? 0.325 : 0.21;
  return {
    x,
    y,
    z,
    yaw,
    box: new Box3(
      new Vector3(x - w, y - 0.06, z - d),
      new Vector3(x + w, y + 0.603, z + d),
    ),
  };
}
const list: Bay[] = [];
const racks: Box3[] = [];
export function spaces(count: number) {
  while (list.length < count) {
    const i = list.length,
      b = station(i);
    if (i && (i - 1) % 12 < 4)
      racks.push(
        new Box3(
          new Vector3(b.x - 0.255, 0, b.z - 0.368),
          new Vector3(b.x + 0.255, 3, b.z + 0.368),
        ),
      );
    list.push(b);
  }
  return list;
}
let cachedCount = -1,
  cache: Box3[] = [];
export function rackCollisions(count: number) {
  if (count === cachedCount) return cache;
  cachedCount = count;
  spaces(count);
  const n = count - 1;
  return (cache = racks.slice(0, Math.floor(n / 12) * 4 + Math.min(4, n % 12)));
}
const hit = new Vector3();
export function pick(ray: Ray, count: number, distance = Infinity) {
  const all = spaces(count);
  let bay = -1;
  for (let i = 0; i < count; i++) {
    const b = all[i];
    if (!ray.intersectBox(b.box, hit)) continue;
    const d = hit.distanceTo(ray.origin);
    if (d < distance) {
      distance = d;
      bay = i;
    }
  }
  return bay;
}
