import { preference, updatePreference } from "../Data/preferences"
import { liquidCooler } from "../Assembly/system";
import { Mesh, AdditiveBlending } from "three";
import {
  MathUtils,
  PerspectiveCamera,
  Vector3,
  Raycaster,
  Vector2,
  type Object3D,
} from "three";
import { origin } from "../Assembly/bench";
import { destinations, seats, type Slot } from "../Assembly/system";
import type { Game } from "../Core/Game";
import type { Part } from "../Shop/catalog";
const center = new Vector3(0, 0.107, 0);
const smooth = (value: number, goal: number, dt: number) =>
  MathUtils.damp(value, goal, 14, dt);
export class Studio {
  product?: Part;
  active = false;
  solo?: Slot;
  removed = false;
  rgb = 5;
  graphite = true;
  yaw = 0.46;
  pitch = 0.22;
  distance = 1.36;
  private minimum = 0.41;
  private angle = 0;
  private elevation = 0;
  private radius = 1.4;
  private target = center.clone();
  private aim = center.clone();
  private eye = new Vector3();
  private delta = new Vector3();
  private drag?: { x: number; y: number; pan: boolean; moved: number };
  private ray = new Raycaster();
  root?: Object3D;
  constructor() {
    try {
      this.graphite = preference("graphite") ?? true;
      this.rgb = Math.max(
        0,
        Math.min(5, (preference("rgb") ?? 5) || 0),
      );
    } catch {}
  }
  finish() {
    this.graphite = !this.graphite;
    try {
      updatePreference("graphite",this.graphite);
    } catch {}
  }
  lighting(n: number) {
    this.rgb = n;
    try {
      updatePreference("rgb",n);
    } catch {}
  }
  close() {
    this.product = undefined;
    this.active = false;
    this.removed = false;
    this.solo = undefined;
    this.drag = undefined;
  }
  focus(g: Game, slot: Slot = "frame") {
    if (!g.data.pc.mounted[slot] || g.bench.busy || g.bench.held) return;
    if (!this.active) {
      this.angle = 0;
      this.elevation = 0;
      this.radius = 1.52;
      this.aim.copy(center);
    }
    this.active = true;
    this.aimAt(slot, liquidCooler(g.data.pc.mounted.cooler));
    g.bench.onCanvas = false;
    g.bench.overTray = false;
    g.refresh();
  }
  preview(p: Part) {
    this.active = true;
    this.product = p;
    this.aimAt(destinations(p)[0], liquidCooler(p.id));
    this.angle = this.yaw;
    this.elevation = this.pitch;
    this.radius = this.distance;
    this.aim.copy(this.target);
  }
  private aimAt(slot: Slot, aio: boolean) {
    this.solo = slot === "frame" ? undefined : slot;
    this.target.copy(center);
    this.minimum = 0.41;
    this.distance = 1.34;
    this.yaw = 0.46;
    this.pitch = -0.115;
    if (this.solo) {
      const [x, y, z, w, d] = seats[slot];
      const h =
        slot === "gpu" || slot === "power" || slot === "cooler"
          ? 70
          : slot.startsWith("ram")
            ? 21
            : 9;
      this.target.set(x, y + h, z).multiplyScalar(0.001);
      this.distance = Math.max(0.14, Math.max(w, d, h * 2) * 0.00235);
      this.yaw = 0.34;
      this.pitch = 0.32;
      if (slot === "gpu") {
        this.pitch = -1.12;
        this.distance = 0.65;
        this.yaw = 0.29;
      }
      if (slot.startsWith("ram")) this.yaw = 1.03;
      if (slot === "cooler" && aio) {
        this.target.x += 0.108;
        this.pitch = -0.56;
        this.distance = 0.65;
      }
      this.minimum = Math.max(0.05, this.distance * 0.302);
    }
  }
  zoom(amount: number) {
    this.distance = MathUtils.clamp(
      this.distance * Math.exp(amount * 0.0011),
      this.minimum,
      2.8,
    );
  }
  update(cam: PerspectiveCamera, dt: number) {
    this.angle = smooth(this.angle, this.yaw, dt);
    this.elevation = smooth(this.elevation, this.pitch, dt);
    this.radius = smooth(this.radius, this.distance, dt);
    this.aim.lerp(this.target, 1 - Math.exp(-dt * 14));
    const a = this.angle,
      b = this.elevation,
      r = this.radius * Math.max(1, 1.43 / cam.aspect);
    this.eye.copy(origin).add(this.aim);
    cam.position
      .set(Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), -Math.sin(b))
      .multiplyScalar(r)
      .add(this.eye);
    cam.up.set(0, 0, -1);
    cam.lookAt(this.eye);
    if (cam.fov !== 34 || cam.near !== 0.003) {
      cam.fov = 34;
      cam.near = 0.003;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }
  bind(el: HTMLCanvasElement, g: Game, cam: PerspectiveCamera) {
    const can = () => this.active && (!g.tab || !!this.product) && !g.paused;
    const down = (e: PointerEvent) => {
      if (!can()) return;
      el.setPointerCapture(e.pointerId);
      this.drag = {
        x: e.clientX,
        y: e.clientY,
        pan: e.button !== 0 || e.shiftKey,
        moved: 0,
      };
    };
    const move = (e: PointerEvent) => {
      const d = this.drag;
      if (!d || !can()) return;
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      d.moved += Math.abs(dx) + Math.abs(dy);
      if (d.pan) {
        this.delta
          .set(-dx, dy, 0)
          .applyQuaternion(cam.quaternion)
          .multiplyScalar((this.radius * 0.65) / el.clientHeight);
        this.target.add(this.delta).clampLength(0, 0.55);
      } else {
        this.yaw -= dx * 0.008;
        this.pitch = MathUtils.clamp(this.pitch + dy * 0.008, -1.56, 1.56);
      }
    };
    const up = (e: PointerEvent) => {
      const d = this.drag;
      this.drag = undefined;
      if (!can() || !d || d.pan || d.moved > 5 || !this.root || this.solo)
        return;
      this.ray.setFromCamera(
        new Vector2(
          (2 * e.clientX) / el.clientWidth - 1,
          1 - (2 * e.clientY) / el.clientHeight,
        ),
        cam,
      );
      const hits = this.ray.intersectObject(this.root, true);
      for (const { object } of hits) {
        if (
          object instanceof Mesh &&
          object.material.blending === AdditiveBlending
        )
          continue;
        let node: Object3D | null = object;
        while (node && !node.userData.slot) node = node.parent;
        const slot = node?.userData.slot;
        if (slot && slot !== "frame") {
          this.focus(g, slot);
          return;
        }
      }
    };
    const menu = (e: Event) => {
      if (can()) e.preventDefault();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("contextmenu", menu);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("contextmenu", menu);
    };
  }
}
