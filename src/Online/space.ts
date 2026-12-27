import { Box3, Vector3 } from "three";
import type { Movement } from "../Player/movement";
import type { Save } from "../Data/game";
import { bounds } from "../Workshop/geometry";
import { ready } from "../Shop/orders";
import { obstacles, drop } from "../Environment/layout";
import { depth, rackCollisions } from "../Fleet/layout";
import type { Controls } from "./protocol";

export const entrance = new Vector3(0, 0, -8.5);
export const planters = [
  [-4.6, -3.6],
  [4.6, -3.6],
  [-4.6, 3.6],
  [4.6, 3.6],
];
const rect = (x: number, z: number, w: number, h: number) =>
  new Box3(new Vector3(x - w / 2, 0, z - h / 2), new Vector3(x + w / 2, 4, z + h / 2));
export const plaza = [
  ...planters.map(([x, z]) => rect(x, z, 2.8, 1.4)),
  rect(-8.8, 0, 1.6, 18),
  rect(8.8, 0, 1.6, 18),
  rect(0, -9.1, 18, 1.2),
  rect(0, 9.1, 18, 1.2),
  rect(-5.4, -7.9, 3.9, 1.5),
  rect(5.4, -7.9, 3.9, 1.5),
  rect(0, 7.9, 6, 1.5),
];
const plazaStarts = [
  [0, 5.42],
  [-1.65, 2.53],
  [1.7, 2.33],
  [-0.22, 0.13],
  [2.18, -0.38],
  [-2.23, -0.68],
  [-1.26, -2.71],
  [1.31, -2.58],
];
const workshopStarts = [
  [0, 2.32],
  [1.08, 0.05],
  [-1.13, -0.04],
  [0.06, -1.11],
  [-1.18, 1.35],
  [1.31, 1.62],
  [0.04, 0.49],
];
export function spawn(garage: boolean, i = 0) {
  const [x, z] = (garage ? workshopStarts : plazaStarts)[i] ?? [0, 2.32];
  return new Vector3(x, 0, z);
}
const floors = (d: Save) =>
  Object.values(d.workshop!.places)
    .filter((x) => x.support < 0 && x.state !== "held")
    .map(bounds);
const fixtures = (d: Save) => [
  ...obstacles,
  ...rackCollisions(d.fleet.bays),
  ...floors(d),
  ...(d.orders.some(ready) ? [drop] : []),
];
export function obstructed(p: Vector3, d: Save) {
  return p.z > 3.57 + depth(d.fleet.bays) || !clearSpot(p, fixtures(d), []);
}
function clearSpot(p: Vector3, solids: Box3[], taken: Vector3[]) {
  return (
    solids.every((b) => b.distanceToPoint(p) > 0.405) &&
    taken.every((v) => v.distanceToSquared(p) > 0.86 ** 2)
  );
}
export function freeSpot(taken: Vector3[], d?: Save, visitor = false) {
  const solids = d ? fixtures(d) : plaza;
  const positions = d ? workshopStarts : plazaStarts;
  const used = visitor ? [...taken, spawn(true)] : taken;
  for (let i = 0; i < positions.length; i++) {
    const point = spawn(!!d, i);
    if (clearSpot(point, solids, used)) return point;
  }
  // Extra seats, a returning owner, or movable hardware occupying a spawn.
  const end = d ? 3.42 + depth(d.fleet.bays) : 6.5;
  for (let z = 0.15; z < end; z += 0.91)
    for (let x = -2.67; x < 2.7; x += 0.91) {
      const point = new Vector3(x, 0, z);
      if (clearSpot(point, solids, used)) return point;
    }
  // Prefer a safe shared standing spot over landing inside a solid object.
  for (let z = -3.4; z < end; z += 0.3)
    for (let x = -3.4; x < 3.5; x += 0.3) {
      const point = new Vector3(x, 0, z);
      if (clearSpot(point, solids, [])) return point;
    }
  return spawn(!!d);
}
export function walk(
  m: Movement,
  p: Vector3,
  keys: Set<string>,
  yaw: number,
  dt: number,
  d?: Save,
  delivered?: boolean,
) {
  if (!d) m.moveIn(p, keys, yaw, dt, 9, 9, plaza);
  else m.move(p, keys, yaw, dt, delivered ?? d.orders.some(ready), d.fleet.bays, floors(d));
}
export function inputKeys(c: Controls) {
  const keys = new Set<string>();
  if (c.z) keys.add(c.z > 0 ? "KeyS" : "KeyW");
  if (c.x) keys.add(c.x > 0 ? "KeyD" : "KeyA");
  if (c.run) keys.add("ShiftLeft");
  return keys;
}
