import {
  Vector2,
  Vector3,
  PerspectiveCamera,
  Raycaster,
  MathUtils,
} from "three";
import { Editor, pickPC } from "../Workshop/editor";
import { pose } from "../Workshop/geometry";
import { selected, at } from "./model";
import { depth, spaces } from "./layout";
import type { Game } from "../Core/Game";

export class Overview {
  editor = new Editor();
  begin(g: Game, sku?: string) {
    this.editor.begin(g, sku);
  }
  yaw = 0;
  pitch = 0.23;
  radius = 1.8;
  list = false;

  message = "";
  private target = new Vector3();
  private eye = new Vector3();
  private focus = -1;
  home(g: Game) {
    const bay = selected(g.data)?.bay ?? 0;
    this.focus = bay;
    const b = selected(g.data)
      ? pose(g.data, selected(g.data)!)
      : spaces(g.data.fleet.bays)[bay];
    this.target.set(b.x, b.y + 0.28, b.z);
    this.pitch = bay ? 0.22 : 0.29;
    this.yaw = b.yaw + (bay ? -0.38 : 0.47);
    this.radius = bay ? 1.67 : 1.47;
  }
  update(g: Game, camera: PerspectiveCamera) {
    if (this.editor.active) return this.editor.update(g, camera);
    if ((selected(g.data)?.bay ?? 0) !== this.focus) this.home(g);
    const width = window.innerWidth,
      height = window.innerHeight;
    const sidebar =
      width <= 700 ? 0 : Math.min(390, Math.max(316, width * 0.29)) + 18;
    const r = this.radius * Math.max(1, (height / (width - sidebar)) * 1.05);
    const flat = r * Math.cos(this.pitch);
    this.eye
      .set(
        Math.sin(this.yaw) * flat,
        Math.sin(this.pitch) * r,
        Math.cos(this.yaw) * flat,
      )
      .add(this.target);
    this.eye.x = MathUtils.clamp(this.eye.x, -3.72, 3.72);
    this.eye.z = MathUtils.clamp(
      this.eye.z,
      -3.6,
      3.6 + depth(g.data.fleet.bays),
    );
    this.eye.y = MathUtils.clamp(this.eye.y, 0.22, 3.01);
    camera.near = 0.025;
    camera.fov = 46;
    camera.up.set(0, 1, 0);
    camera.position.copy(this.eye);
    camera.lookAt(this.target);
    camera.setViewOffset(
      width,
      height,
      sidebar / 2,
      width <= 700 ? -height * 0.22 : 0,
      width,
      height,
    );
    camera.updateMatrixWorld();
  }
  bind(el: HTMLCanvasElement, g: Game, cam: PerspectiveCamera) {
    let drag: { x: number; y: number; travel: number } | undefined;
    const unbind = this.editor.bind(el, g, cam);
    const can = () =>
      !this.editor.active && g.tab === "fleet" && !this.list && !g.paused;
    function down(e: PointerEvent) {
      if (!can()) return;
      el.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, travel: 0 };
    }
    const move = (e: PointerEvent) => {
      if (!drag || !can()) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag = {
        x: e.clientX,
        y: e.clientY,
        travel: drag.travel + Math.abs(dx) + Math.abs(dy),
      };
      this.yaw -= dx * 0.008;
      this.pitch = MathUtils.clamp(this.pitch + dy * 0.006, -0.55, 1.19);
    };
    const up = (e: PointerEvent) => {
      const d = drag;
      drag = undefined;
      if (!can() || !d || d.travel > 5) return;
      const ray = new Raycaster();
      ray.setFromCamera(
        new Vector2(
          (e.clientX * 2) / el.clientWidth - 1,
          1 - (e.clientY * 2) / el.clientHeight,
        ),
        cam,
      );
      const bay = pickPC(g.data, ray.ray),
        pc = at(g.data, bay);
      if (bay < 0) return;
      if (pc) g.command({ type: "select", id: pc.id });
    };
    const wheel = (e: WheelEvent) => {
      if (can())
        this.radius = MathUtils.clamp(
          this.radius * Math.exp(e.deltaY * 0.001),
          0.69,
          4.4,
        );
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("wheel", wheel);
    return () => {
      unbind();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("wheel", wheel);
    };
  }
}
