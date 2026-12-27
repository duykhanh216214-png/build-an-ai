import type { Camera } from "three";
import type { Game } from "../Core/Game";
import { Mixer } from "./mixer";
import { snapshot, changes, soundscape } from "./events";
import type { Windows } from "../OS/windows";
const windowState = (w: Windows) => ({
  id: w.active,
  count: w.stack.length,
  shown: w.stack.filter((x) => !x.hidden).length,
  max: w.stack.find((x) => x.id === w.active)?.max,
  menu: w.menu,
});
export class AudioManager extends Mixer {
  private lastFrame?: ReturnType<typeof snapshot>;
  private cable = "";
  private route = "";
  private error = "";
  private lastUpdate = -Infinity;
  private distance = 0;
  private step = 0;
  private x = 0;
  private z = 0;
  private height = 0;
  private grab = 0;
  private lockedScreen = false;
  bind(g: Game, camera: Camera) {
    this.x = g.position.x;
    this.z = g.position.z;
    const wake = (e: Event) => {
      if (!e.isTrusted) return;
      this.unlock();
      if (e.target instanceof Element && e.target.closest("[data-poor=true]"))
        this.play("poor");
      this.update(g, camera);
    };
    const click = (e: Event) => {
      if (
        e.target instanceof Element &&
        e.target.closest("button:not(:disabled)")
      )
        this.tap();
    };
    const hide = () => this.visibility();
    window.addEventListener("pointerdown", wake, true);
    window.addEventListener("keydown", wake, true);
    window.addEventListener("click", click, true);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("pointerdown", wake, true);
      window.removeEventListener("keydown", wake, true);
      window.removeEventListener("click", click, true);
      document.removeEventListener("visibilitychange", hide);
      this.dispose();
      this.lastFrame = undefined;
    };
  }
  observe(g: Game): void {
    const d = g.data,
      h = g.hands,
      b = snapshot(d);
    if (this.lastFrame)
      changes(
        this.lastFrame,
        b,
        (k, p, v, t) => this.play(k, p, v, undefined, t),
        h.jack?.at,
      );
    this.lastFrame = b;
    const error = g.bench.error || (g.supply.failed ? g.supply.message : "");
    if (error && error !== this.error)
      this.play(g.supply.failed ? "fault" : "warning");
    this.error = error;
    const wire = h.wire;
    if (wire) {
      const route = [wire.pc, wire.port, wire.via.length].join();
      if (this.cable !== String(wire.id)) this.play("handle");
      else if (route !== this.route)
        this.play(
          wire.via.length ? "waypoint" : "adjust",
          h.jack?.at ?? h.point,
        );
      this.route = route;
    }
    this.cable = wire ? String(wire.id) : "";
  }
  update(g: Game, camera: Camera): void {
    this.listen(camera, g.paused);
    if (g.paused && !this.lockedScreen && g.view.monitor) this.play("lock");
    this.lockedScreen = g.paused;
    const now = performance.now();
    if (now - this.lastUpdate >= 225) {
      this.lastUpdate = now;
      const { track, layers } = soundscape(
        g.data,
        camera.position,
        g.view.monitor && !g.os.bios && g.os.volume(g)?.percent === 100,
        g.supply.rpm,
      );
      this.scene(track, layers);
    }
    const delta = Math.hypot(this.x - g.position.x, this.z - g.position.z);
    this.x = g.position.x;
    this.z = g.position.z;
    if (g.paused || g.tab || g.view.focus || g.welcome) return;
    if (this.height && !g.movement.height) this.play("land", undefined, 0.31);
    this.height = g.movement.height;
    if (!this.height && delta < 1) this.distance += delta;
    const h = g.hands;
    if (this.distance > 0.84) {
      this.distance = 0;
      this.play(
        (["step1", "step2", "step3", "step4"] as const)[this.step++ % 4],
        undefined,
        0.21,
      );
      if (h.pc && this.step % 2) this.play("shift", undefined, 0.23);
    }
    if (h.wire && Math.abs(h.distance - this.grab) > 0.58) {
      this.grab = h.distance;
      this.play("drag", h.point, 0.26);
    }
    if (!h.wire) this.grab = 0;
  }
  action(w: Windows, x: number, y: number, run: () => void) {
    const a = windowState(w);
    run();
    const b = windowState(w);
    if (x < 142 && y > 60 && y < 682) this.play("icon", undefined, 0.23);
    if (y >= 684) this.play("dock", undefined, 0.23);
    if (b.count < a.count) this.play("close");
    else if (b.count > a.count) this.play("open");
    else if (b.shown < a.shown) this.play("minimize");
    else if (b.id !== a.id || b.shown > a.shown) this.play("focus");
    else if (a.max !== b.max) this.play(b.max ? "maximize" : "focus");
    else if (a.menu !== b.menu) this.play(b.menu ? "startOpen" : "startClose");
    else if (b.id === 6) this.play("settings", undefined, 0.28);
    else this.tap();
  }
}
