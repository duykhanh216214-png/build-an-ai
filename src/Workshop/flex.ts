import {
  BufferGeometry,
  BufferAttribute,
  Vector3,
  DynamicDrawUsage,
} from "three";
import { lengthOf } from "./geometry";
// Reuse a circular strip. Endpoints and previously pinned turns never drift.
const sides = 8,
  limit = 1200;
export class Flex extends BufferGeometry {
  private xyz = new BufferAttribute(
    new Float32Array(limit * sides * 3),
    3,
  ).setUsage(DynamicDrawUsage);
  private normals = new BufferAttribute(
    new Float32Array(limit * sides * 3),
    3,
  ).setUsage(DynamicDrawUsage);
  private previous?: Vector3;
  private inertia = new Vector3();
  constructor() {
    super();
    this.setAttribute("position", this.xyz);
    this.setAttribute("normal", this.normals);
    const faces = [];
    for (let i = 0; i < limit - 1; i++)
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides);
        faces.push(a, b, a + sides, b, b + sides, a + sides);
      }
    this.setIndex(faces);
    this.setDrawRange(0, 0);
  }
  update(path: Vector3[], anchor: Vector3, budget: number, dt: number) {
    const hand = path.at(-1)!;
    if (this.previous)
      this.inertia
        .addScaledVector(hand.clone().sub(this.previous), -0.62)
        .clampLength(0, 0.18);
    this.previous = hand.clone();
    this.inertia.multiplyScalar(Math.exp(-dt * 7));
    const span = anchor.distanceTo(hand);
    const slack = Math.max(0, budget - lengthOf(path));
    const sag = Math.min(0.38, span * 0.235, Math.sqrt(slack * span * 0.28));
    const count = Math.min(
      18,
      Math.max(3, Math.ceil(span * 4)),
      path.length - 1,
    );
    const base = path.length - 1 - count;
    // Subdivide the moving span for a continuous droop even close to the socket.
    const points = path.slice(0, base);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24,
        index = t * count,
        j = Math.min(count - 1, Math.floor(index));
      const p = path[base + j].clone().lerp(path[base + j + 1], index - j);
      const weight = 4 * t * (1 - t);
      p.addScaledVector(this.inertia, weight * Math.min(1, slack * 6));
      p.y = Math.max(0.014, p.y - weight * sag);
      points.push(p);
    }
    const n = new Vector3(0, 1, 0),
      b = new Vector3(),
      t = new Vector3(),
      u = new Vector3();
    for (let i = 0; i < points.length; i++) {
      t.subVectors(
        points[Math.min(i + 1, points.length - 1)],
        points[Math.max(0, i - 1)],
      ).normalize();
      if (!t.lengthSq()) t.z = 1;
      if (Math.abs(n.dot(t)) > 0.999)
        n.set(Math.abs(t.x) < 0.8 ? 1 : 0, 0, Math.abs(t.x) < 0.8 ? 0 : 1);
      b.crossVectors(t, n).normalize();
      n.crossVectors(b, t).normalize();
      for (let j = 0; j < sides; j++) {
        const angle = (2 * Math.PI * j) / sides;
        u.copy(n)
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(b, Math.sin(angle));
        const idx = i * sides + j;
        this.normals.setXYZ(idx, u.x, u.y, u.z);
        u.multiplyScalar(0.009).add(points[i]);
        this.xyz.setXYZ(idx, u.x, u.y, u.z);
      }
    }
    this.xyz.needsUpdate = this.normals.needsUpdate = true;
    this.setDrawRange(0, (points.length - 1) * 6 * sides);
    return points;
  }
}
