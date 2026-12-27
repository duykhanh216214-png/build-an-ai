import { Vector3, MathUtils, type Box3 } from "three";
import { rackCollisions, depth } from "../Fleet/layout";
import { obstacles, drop } from "../Environment/layout";
export class Movement {
  velocity = new Vector3();
  wish = new Vector3();
  height = 0;
  private verticalSpeed = 0;
  jump() {
    if (this.height === 0) this.verticalSpeed = 3.35;
  }
  stop() {
    this.velocity.set(0, 0, 0);
  }
  move(
    p: Vector3,
    keys: Set<string>,
    yaw: number,
    dt: number,
    delivered = false,
    bays = 1,
    extra: import("three").Box3[] = [],
  ) {
    this.moveIn(p, keys, yaw, dt, 3.57, 3.57 + depth(bays), [
      ...obstacles,
      ...rackCollisions(bays),
      ...extra,
      ...(delivered ? [drop] : []),
    ]);
  }
  moveIn(
    p: Vector3,
    keys: Set<string>,
    yaw: number,
    dt: number,
    half: number,
    back: number,
    solids: Box3[],
  ) {
    const key = (s: string) => +keys.has("Key" + s);
    const x = key("D") - key("A"),
      z = key("S") - key("W"),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    this.wish
      .set(x * c + z * s, 0, z * c - x * s)
      .normalize()
      .multiplyScalar(keys.has("ShiftLeft") || keys.has("ShiftRight") ? 4.55 : 2.65);
    this.velocity.lerp(this.wish, 1 - Math.exp(-17 * dt));
    const steps = Math.ceil(dt * 100);
    for (let i = 0; i < steps; i++)
      for (const axis of ["x", "z"] as const) {
        const prev = p[axis];
        p[axis] = MathUtils.clamp(
          prev + (this.velocity[axis] * dt) / steps,
          -half,
          axis === "z" ? back : half,
        );
        if (solids.some((b) => b.distanceToPoint(p) < 0.392)) {
          p[axis] = prev;
          this.velocity[axis] = 0;
        }
      }
    // Keep ground contact coordinates separate so jumping never bypasses furniture.
    this.height = Math.max(0, this.height + this.verticalSpeed * dt - 4.905 * dt * dt);
    this.verticalSpeed = this.height === 0 ? 0 : this.verticalSpeed - 9.81 * dt;
  }
}
