import { mount } from "./outlets";
import { Box3, Vector3, Ray } from "three";
import { depth, spaces, rackCollisions, type Bay } from "../Fleet/layout";
import { obstacles, drop } from "../Environment/layout";
import type { Save } from "../Data/game";
import type { Desk } from "../Fleet/model";
import { ports } from "../Infrastructure/room";
import { cable, type Kind } from "./items";
export type Point = [number, number, number];
export type Pose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  support: number;
  state: "placed" | "held";
};
export type Wire = {
  id: number;
  sku: string;
  pc: string;
  port: number;
  via: Point[];
  length: number;
  connected: boolean;
};
export type Workshop = {
  extra?: number[];
  places: Record<string, Pose>;
  wires: Wire[];
  next: number;
};
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export function home(bay: number): Pose {
  const { x, y, z, yaw } = spaces(bay + 1)[bay];
  return { x, y, z, yaw, support: bay, state: "placed" };
}
export function pose(d: Save, x: Desk) {
  return d.workshop?.places[x.id] ?? home(x.bay);
}
export function bounds(p: Pose): Box3 {
  const a = Math.abs(Math.cos(p.yaw)),
    b = Math.abs(Math.sin(p.yaw)),
    w = 0.332 * a + 0.18 * b,
    l = 0.332 * b + 0.18 * a;
  return new Box3(v(p.x - w, p.y, p.z - l), v(p.x + w, p.y + 0.602, p.z + l));
}
export const physical = (p: Pose): Bay => ({ ...p, box: bounds(p) });
export function support(d: Save, n: number) {
  if (n < 0)
    return new Box3(v(-3.76, 0, -3.8), v(3.76, 0, 3.76 + depth(d.fleet.bays)));
  if (!n) return new Box3(v(-2.97, 0.956, -3.83), v(0.28, 0.956, -2.86));
  const b = spaces(d.fleet.bays)[n];
  return new Box3(
    v(b.x - 0.212, b.y, b.z - 0.334),
    v(b.x + 0.212, b.y, b.z + 0.334),
  );
}
export function site(
  d: Save,
  x: number,
  z: number,
  yaw: number,
  n: number,
): Pose {
  return { x, z, yaw, support: n, y: support(d, n).min.y, state: "placed" };
}
function local(p: Pose, side: number, up: number, front: number) {
  return v(side, up, front)
    .applyAxisAngle(v(0, 1, 0), p.yaw)
    .add(v(p.x, p.y, p.z));
}
export const inlet = (p: Pose, k: Kind) =>
  local(
    p,
    k === "power" ? -0.117 : 0.117,
    k === "power" ? 0.106 : 0.342,
    0.199,
  );
// Negative IDs belong to the wall cabinet. Shelf/desk jacks patch into the same uplink.
export function targets(d: Save, k: Kind) {
  const wall =
    k === "power"
      ? [-2, -3, ...(d.workshop?.extra ?? [])]
      : [
          -2,
          ...Array.from(
            { length: ports[d.rooms.garage.hub] },
            (_, i) => -3 - i,
          ),
        ];
  return wall.concat(Array.from({ length: d.fleet.bays }, (_, i) => i));
}
export const outlet = (n: number, k: Kind) =>
  n < -1
    ? k === "power"
      ? (mount(n)?.at.clone() ?? v(3.676, 1.71, n === -2 ? 2.88 : 3.04))
      : n === -2
        ? v(3.56, 1.81, 2.45)
        : v(3.568, 1.615, 2.27 + 0.052 * (-n - 3))
    : local(home(n), k === "power" ? -0.182 : 0.182, 0.024, n ? 0.298 : 0.379);
export const portName = (n: number, k: Kind) =>
  n < -1
    ? k === "power"
      ? (mount(n)?.name ?? "Ổ tường " + (-n - 1))
      : n === -2
        ? "Router · LAN"
        : "Switch · " + (-n - 2)
    : (k === "power" ? (n ? "Ổ chia" : "Ổ bàn") : n ? "Switch" : "Router") +
      " · " +
      String(n + 1).padStart(2, "0");
export function blocks(d: Save) {
  const boxes = [
    ...obstacles,
    drop,
    new Box3(v(-1.01, 0.96, -3.34), v(0.16, 1.08, -2.93)),
    new Box3(v(-2.84, 0.96, -3.36), v(-2.135, 1.19, -2.89)),
  ];
  for (let i = 1; i < d.fleet.bays; i++) {
    const { x, y, z } = spaces(d.fleet.bays)[i];
    boxes.push(
      new Box3(
        v(x - 0.26, (i - 1) % 12 < 4 ? 0 : y - 0.082, z - 0.368),
        v(x + 0.26, y, z + 0.368),
      ),
    );
    for (const s of [-1, 1])
      boxes.push(
        new Box3(
          v(x + Math.sign(x) * 0.227 - 0.024, y, z + s * 0.35 - 0.018),
          v(x + Math.sign(x) * 0.227 + 0.024, y + 0.687, z + s * 0.35 + 0.018),
        ),
      );
  }
  return boxes;
}
// Connected wires and poses are immutable. Only recompute a changed route.
const cache = new WeakMap<Wire, { pose: Pose; path: Vector3[] }>();
function connectedPath(w: Wire, p: Pose) {
  const cached = cache.get(w);
  if (cached?.pose === p) return cached.path;
  const k = cable(w.sku)!.kind,
    path = route(p, k, w.via, outlet(w.port, k));
  cache.set(w, { pose: p, path });
  return path;
}
export function locationError(d: Save, id: string, p: Pose, player?: Vector3) {
  if (
    !Number.isInteger(p.support) ||
    p.support < -1 ||
    p.support >= d.fleet.bays ||
    ![p.x, p.y, p.z, p.yaw].every(Number.isFinite)
  )
    return "Tọa độ không hợp lệ";
  const b = bounds(p),
    s = support(d, p.support);
  if (
    p.y !== s.min.y ||
    !s.containsPoint(b.min) ||
    !s.containsPoint(b.max.clone().setY(p.y))
  )
    return "Không đủ mặt đỡ";
  if (
    (player && b.distanceToPoint(player) < 0.41) ||
    b.distanceToPoint(v(0, 0, 2.32)) < 0.41
  )
    return "Vướng người chơi hoặc điểm vào";
  if (
    p.support < 0 &&
    rackCollisions(d.fleet.bays).some((r) => r.intersectsBox(b))
  )
    return "Vướng kệ";
  const inner = b.clone();
  inner.min.y += 0.006;
  if (blocks(d).some((o) => o.intersectsBox(inner))) return "Vướng nội thất";
  const places = d.workshop!.places;
  if (
    Object.entries(places).some(
      ([key, q]) => key !== id && bounds(q).intersectsBox(b),
    )
  )
    return "Trùng vị trí PC";
  for (const wire of d.workshop!.wires)
    if (wire.connected && wire.pc !== id) {
      const path = connectedPath(wire, places[wire.pc]);
      if (crossesTower(path, p)) return "Vướng đường dây";
    }
  return "";
}
// The same rounded centreline drives the tube, length and collision checks.
export function route(p: Pose, k: Kind, via: Point[], end: Vector3) {
  return traceCable(inlet(p, k), via, end);
}
export function traceCable(start: Vector3, via: Point[], end: Vector3) {
  const nodes = [start, ...via.map((a) => v(...a)), end];
  const path = [nodes[0]];
  function line(to: Vector3) {
    const from = path.at(-1)!,
      len = from.distanceTo(to);
    if (len < 0.00001) return;
    const n = Math.min(18, Math.max(3, Math.ceil(len * 4)));
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        pt = from.clone().lerp(to, t);
      pt.y -=
        Math.min(
          0.075,
          len * 0.09,
          Math.max(0, Math.min(from.y, to.y) - 0.016),
        ) *
        4 *
        t *
        (1 - t);
      path.push(pt);
    }
  }
  for (let i = 1; i < nodes.length - 1; i++) {
    const a = nodes[i],
      r = Math.min(
        0.09,
        a.distanceTo(nodes[i - 1]) * 0.3,
        a.distanceTo(nodes[i + 1]) * 0.3,
      );
    const trim = (q: Vector3) => q.clone().sub(a).setLength(r).add(a);
    const l = trim(nodes[i - 1]),
      h = trim(nodes[i + 1]);
    line(l);
    for (let j = 1; j <= 4; j++) {
      const t = j / 4;
      path.push(l.clone().lerp(a, t).lerp(a.clone().lerp(h, t), t));
    }
  }
  line(end);
  return path;
}
export const lengthOf = (path: Vector3[]) =>
  path.reduce((s, p, i) => (i ? s + p.distanceTo(path[i - 1]) : 0), 0);
export function crosses(path: Vector3[], boxes: Box3[]) {
  const ray = new Ray(),
    hit = v(0, 0, 0);
  return boxes.some((box) => {
    const pad = box.clone().expandByScalar(0.009);
    return path.some((p, i) => {
      if (pad.containsPoint(p)) return true;
      if (!i) return false;
      ray.origin.copy(path[i - 1]);
      ray.direction.subVectors(p, ray.origin).normalize();
      return (
        !!ray.intersectBox(pad, hit) &&
        ray.origin.distanceTo(hit) <= ray.origin.distanceTo(p)
      );
    });
  });
}
// A plug on a rotated face can sit inside the world-space bounding box.
// Test in the case coordinate system so a cable can still leave that face.
function crossesTower(path: Vector3[], p: Pose) {
  if (!crosses(path, [bounds(p)])) return false;
  const axis = v(0, 1, 0),
    base = v(p.x, p.y, p.z);
  return crosses(
    path.map((a) => a.clone().sub(base).applyAxisAngle(axis, -p.yaw)),
    [new Box3(v(-0.332, 0, -0.18), v(0.332, 0.602, 0.18))],
  );
}
export function obstruction(d: Save, path: Vector3[]) {
  if (
    path.some(
      (p) =>
        Math.abs(p.x) > 3.82 ||
        p.z < -3.85 ||
        p.z > 3.82 + depth(d.fleet.bays) ||
        p.y < 0.011 ||
        p.y > 3.43 ||
        !Number.isFinite(p.length()),
    )
  )
    return "Ngoài Garage";
  return crosses(path, blocks(d)) ||
    Object.values(d.workshop!.places).some((p) => crossesTower(path, p))
    ? "Vướng vật cản · thêm điểm rẽ"
    : "";
}
