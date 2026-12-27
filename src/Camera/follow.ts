import { Box3, MathUtils, Ray, Vector3, type PerspectiveCamera } from "three";
import type { Save } from "../Data/game";
import { drop, obstacles } from "../Environment/layout";
import { depth, rackCollisions } from "../Fleet/layout";
import { plaza } from "../Online/space";
import { bounds } from "../Workshop/geometry";

// Camera-centre limits leave room for the roller door, glazing, beams and HVAC.
const workshop = new Box3(new Vector3(-3.57, 0.18, -3.57), new Vector3(3.57, 2.76, 3.57));
const hall = new Box3(new Vector3(-8, 0.18, -8.5), new Vector3(8, 5.1, 8.5));
const near = 3.35;
const far = 4.7;
const padding = 0.18;

// Applied after the eye-level interaction rays. Only the rendered view moves.
export class FollowCamera {
  private requested = 0;
  private distance = 0;
  private ray = new Ray();
  private aim = new Vector3();
  private hit = new Vector3();
  private box = new Box3();
  get enabled() {
    return this.requested > 0;
  }
  get visible() {
    return this.distance >= 0.85;
  }
  scroll(delta: number) {
    if (!delta) return;
    if (!this.requested) this.requested = delta > 0 ? near : 0;
    else if (delta < 0 && this.requested <= near) this.requested = 0;
    else this.requested = MathUtils.clamp(this.requested + delta * 0.006, near, far);
  }
  suspend() {
    this.distance = 0;
  }
  private clip(solid: Box3, limit: number) {
    this.box.copy(solid).expandByScalar(padding);
    if (this.box.containsPoint(this.ray.origin)) return 0;
    if (this.ray.intersectBox(this.box, this.hit))
      return Math.min(limit, this.hit.distanceTo(this.ray.origin));
    return limit;
  }
  update(camera: PerspectiveCamera, dt: number, garage?: Save, delivered = false) {
    if (!this.enabled && this.distance === 0) return;
    const { origin, direction } = this.ray;
    origin.copy(camera.position);
    camera.getWorldDirection(this.aim).multiplyScalar(2.2).add(origin);
    // Look past the right shoulder, keeping the centre clear for the crosshair.
    direction.set(0.58, 0.2, 1).normalize().applyQuaternion(camera.quaternion);
    this.box.copy(garage ? workshop : hall);
    if (garage) this.box.max.z += depth(garage.fleet.bays);
    let limit = this.ray.intersectBox(this.box, this.hit) ? this.hit.distanceTo(origin) : 0;
    for (const solid of garage ? obstacles : plaza) limit = this.clip(solid, limit);
    if (garage) {
      for (const rack of rackCollisions(garage.fleet.bays)) limit = this.clip(rack, limit);
      if (delivered) limit = this.clip(drop, limit);
      for (const pc of Object.values(garage.workshop?.places ?? {}))
        if (pc.state !== "held") limit = this.clip(bounds(pc), limit);
    }
    // Retract immediately at a wall. Ease back out as soon as the path clears.
    this.distance = Math.min(limit, MathUtils.damp(this.distance, this.requested, 12, dt));
    if (this.distance < 0.01) this.distance = 0;
    if (!this.distance) return;
    this.ray.at(this.distance, camera.position);
    camera.lookAt(this.aim);
    camera.updateMatrixWorld();
  }
}
