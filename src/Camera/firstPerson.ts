import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import type { Target } from "../Interaction/manager";
import { FollowCamera } from "./follow";

const stations = {
  desk: { eye: new Vector3(-1.63, 1.75, -2.975), yaw: 0, pitch: -1.303 },
  shelf: { eye: new Vector3(1.9, 1.7, -2.37), yaw: -Math.PI / 2, pitch: 0.32 },
  crate: { eye: new Vector3(2.56, 1.7, -0.4), yaw: 0, pitch: -1.02 },
};
export class FirstPerson {
  readonly follow = new FollowCamera();
  monitor = false;
  private tilt = 0;
  yaw = 0.06;
  pitch = -0.118;
  fov = 68;
  focus: Target | null = null;
  private blend = 0;
  private destination = stations.desk;
  private offsetX = 0;
  private offsetY = 0;
  get movingToStation() {
    return this.blend > 0 || this.focus !== null;
  }
  scroll(event: WheelEvent) {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return;
    const dy = event.deltaY * (event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 120 : 1);
    if (this.movingToStation || (!this.follow.enabled && (dy < 0 || this.fov < 68))) {
      this.fov = MathUtils.clamp(this.fov + dy * 0.04, 38, this.movingToStation ? 85 : 68);
      return;
    }
    this.fov = 68;
    this.follow.scroll(dy);
  }
  setFocus(target: Target | null) {
    if (target) {
      this.destination = stations[target];
      this.offsetX = this.offsetY = 0;
    }
    this.focus = target;
    this.monitor = false;
  }
  look(dx: number, dy: number) {
    const scale = (0.00245 * this.fov) / 68;
    if (this.focus) {
      this.offsetX = MathUtils.clamp(this.offsetX - dx * scale, -0.75, 0.75);
      this.offsetY = MathUtils.clamp(this.offsetY - dy * scale, -0.5, 0.5);
    } else {
      this.yaw -= dx * scale;
      this.pitch = MathUtils.clamp(this.pitch - dy * scale, -1.53, 1.53);
    }
  }
  update(camera: PerspectiveCamera, p: Vector3, height: number, dt: number) {
    if (this.movingToStation) this.follow.suspend();
    this.tilt = MathUtils.damp(this.tilt, this.monitor ? 1 : 0, 12, dt);
    const { eye, yaw, pitch } = this.destination;
    this.blend = MathUtils.clamp(
      this.blend + (this.focus ? 1 : -1) * dt * 3.3,
      0,
      1,
    );
    const t = MathUtils.smootherstep(this.blend, 0, 1);
    camera.position.set(p.x, 1.7 + height, p.z).lerp(eye, t);
    camera.position.x = MathUtils.lerp(camera.position.x, -1.41, this.tilt * t);
    camera.position.y = MathUtils.lerp(camera.position.y, 1.584, this.tilt * t);
    camera.position.z = MathUtils.lerp(camera.position.z, -2.45, this.tilt * t);
    const delta = yaw + this.offsetX - this.yaw;
    camera.rotation.set(
      MathUtils.lerp(
        this.pitch,
        MathUtils.clamp(pitch * (1 - this.tilt) + this.offsetY, -1.53, 1.53),
        t,
      ),
      this.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * t,
      0,
      "YXZ",
    );
    const desk = this.destination === stations.desk;
    const fit = Math.max(
      68,
      (2 * Math.atan(0.8 / (0.75 * camera.aspect)) * 180) / Math.PI,
    );
    const next = MathUtils.damp(
      camera.fov,
      desk
        ? MathUtils.lerp(
            this.fov,
            MathUtils.lerp(
              fit,
              Math.max(
                49,
                (2 * Math.atan(0.72 / (1.2 * camera.aspect)) * 180) / Math.PI,
              ),
              this.tilt,
            ),
            t,
          )
        : this.fov - t * 8,
      16,
      dt,
    );
    if (Math.abs(next - camera.fov) > 0.001) {
      camera.fov = next;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }
}
