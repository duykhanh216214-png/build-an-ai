import { attached } from "../Power/ports";
import {
  Vector3,
  Raycaster,
  Vector2,
  MathUtils,
  type PerspectiveCamera,
} from "three";
import { catalog } from "../Shop/catalog";
import {
  part,
  seats,
  issue,
  install,
  remove,
  destinations,
  labels,
  type ID,
  type Slot,
} from "./system";
import type { Game } from "../Core/Game";
export const origin = new Vector3(-1.63, 0.956, -3.168);
export const tray = -440;
export class Bench {
  held?: ID;
  selected?: ID;
  hover?: ID;
  turns = 0;
  hint = "";
  error = "";
  aimed?: Slot;
  overTray = false;
  busy = 0;
  inserting?: Slot;
  vector = new Vector3();
  pointer = new Vector2(0, 0);
  private ray = new Raycaster();
  private hit = new Vector3();
  onCanvas = false;
  reset() {
    this.held = this.selected = this.hover = this.aimed = undefined;
    this.hint = this.error = "";
    this.turns = 0;
    this.onCanvas = this.overTray = false;
  }
  staged(g: Game) {
    if (this.held) return;
    return part(
      this.selected ??
        catalog.find((p) => g.data.stock[p.id] && p.type !== "Case")?.id,
    );
  }
  choose(g: Game, id: ID) {
    if (this.busy > 0 || !g.data.stock[id]) return;
    if (g.data.pc.boot.psu) {
      this.error = "Tắt PSU trước khi lắp";
      g.refresh();
      return;
    }
    if (g.supply.panel) g.supply.open(g, false);
    const p = part(id)!;
    if (p.type === "Tản phụ" && g.data.pc.mounted.cooler) {
      this.error = "Tháo tản CPU trước khi gắn đệm";
      g.refresh();
      return;
    }
    const options = destinations(p);
    const reason = options.map((s) => issue(g.data.pc, p, s));
    if (reason.every(Boolean)) {
      this.error =
        reason.find((r) => r !== "Vị trí đã có linh kiện") ?? reason[0];
      g.refresh();
      return;
    }
    this.reset();
    this.held = id;
    this.vector.set(
      p.type === "Case" ? 0 : tray,
      p.type === "Case" ? 48 : 245,
      0,
    );
    g.refresh();
  }
  toggle(g: Game) {
    if (this.busy || !g.data.pc.mounted.frame) return;
    if(g.online){
      void g.submit({kind:"cover"},()=>{
        this.reset();g.studio.removed=false
        if(g.studio.solo)g.studio.focus(g)
        this.busy=.48
      })
      return
    }
    this.reset();
    g.data = { ...g.data, pc: { ...g.data.pc, open: !g.data.pc.open } };
    g.studio.removed = false;
    if (g.studio.solo) g.studio.focus(g);
    this.busy = 0.48;
    g.refresh();
  }
  detach(g: Game, s: Slot) {
    if (this.busy || this.held) return;
    if (g.data.pc.boot.psu || attached(g.data.pc, s)) {
      this.error = g.data.pc.boot.psu
        ? "Tắt PSU trước khi tháo"
        : "Tháo dây liên quan trong mục Dây & nguồn trước";
      g.refresh();
      return;
    }
    const next = remove(g.data, s);
    this.error =
      next === g.data
        ? !g.data.pc.open && s !== "frame"
          ? "Mở nắp case trước"
          : "Tháo các linh kiện phụ thuộc trước"
        : "";
    if(g.online&&next!==g.data){
      void g.submit({kind:"remove",slot:s},()=>{
        this.reset()
        if(g.studio.solo===s)g.studio.focus(g)
        this.hint="Đã trả "+labels[s]+" vào kho"
      })
      return
    }
    if (next !== g.data) {
      this.reset();
      g.data = next;
      if (g.studio.solo === s) g.studio.focus(g);
      this.hint = "Đã trả " + labels[s] + " vào kho";
    }
    g.refresh();
  }
  update(g: Game, camera: PerspectiveCamera) {
    const p = part(this.held),
      prior = this.aimed,
      prevTray = this.overTray;
    this.ray.setFromCamera(this.pointer, camera);
    const { origin: eye, direction } = this.ray.ray;
    const plane = (h: number) => {
      const length = (origin.y + h * 0.001 - eye.y) / direction.y;
      return this.hit
        .copy(eye)
        .addScaledVector(direction, length)
        .sub(origin)
        .multiplyScalar(1000);
    };
    this.aimed = undefined;
    const point = plane(0);
    const staged = this.staged(g);
    if (staged) {
      const [, , , w, d] = seats[destinations(staged)[0]];
      this.overTray =
        this.onCanvas &&
        Math.abs(point.x - tray) < Math.max(44, w / 2 + 8) &&
        Math.abs(point.z) < Math.max(44, d / 2 + 12);
    } else this.overTray = false;
    if (p) {
      let nearest = Infinity;
      for (const slot of destinations(p)) {
        const [x, y, z, w, d] = seats[slot];
        const v = plane(y);
        const dx = Math.abs(x - v.x),
          dz = Math.abs(z - v.z);
        if (
          !this.onCanvas ||
          dx > Math.max(19, w * 0.47) ||
          dz > Math.max(20, d * 0.47)
        )
          continue;
        if (dx + dz < nearest) {
          nearest = dx + dz;
          this.aimed = slot;
        }
      }
      const [, , , w, d] = seats[destinations(p)[0]];
      const r = Math.hypot(w, d) / 2;
      const hover = p.type === "Case" ? 48 : 244;
      const a = plane(hover);
      const isCase = p.type === "Case";
      this.vector.set(
        MathUtils.clamp(a.x, -603 + r, isCase ? 220 : 265 - r),
        hover,
        MathUtils.clamp(a.z, -396 + r, Math.max(30, 350 - r)),
      );
      if (this.aimed && this.turns % 4 === 0) {
        const [x, , z] = seats[this.aimed];
        this.vector.set(x, hover, z);
      }
    }
    if (prevTray !== this.overTray || prior !== this.aimed) {
      this.error = "";
      g.refresh();
    }
  }
  reason(g: Game) {
    const p = part(this.held);
    if (!p) return "";
    if (!this.aimed) return "Đưa đến vùng viền vàng";
    return (
      issue(g.data.pc, p, this.aimed) ||
      (this.turns % 4 ? "Nhấn R để xoay đúng hướng" : "")
    );
  }
  key(g: Game, code: string) {
    if (this.busy) return;
    if (code === "KeyC") {
      this.toggle(g);
      return;
    }
    if (code === "KeyX") {
      this.reset();
      g.refresh();
      return;
    }
    if (code === "KeyR" && this.held) {
      this.turns++;
      this.error = "";
      g.refresh();
      return;
    }
    if (code === "KeyL") {
      if(g.online){void g.submit({kind:"lamp"});return}
      g.data = { ...g.data, lamp: !g.data.lamp };
      g.refresh();
      return;
    }
    if (code !== "KeyE") return;
    const id = this.held;
    if (!id) {
      const item =
        this.hover ?? (this.overTray ? this.staged(g)?.id : undefined);
      if (item) this.choose(g, item);
      else if (this.onCanvas && g.data.pc.mounted.frame && this.overCase)
        this.toggle(g);
      else this.key(g, "KeyL");
      return;
    }
    const slot = this.aimed;
    if (!slot || this.reason(g)) {
      this.error = this.reason(g);
      g.refresh();
      return;
    }
    const next = install(g.data, id, slot);
    if (next === g.data) return;
    const insert=()=>{
    this.reset();
    this.inserting = slot;
    this.busy = 0.42;
    this.hint =
      slot === "frame"
        ? "Đã đặt case · C để mở nắp"
        : "Đã lắp " + part(id)!.name;
    g.refresh();
    }
    if(g.online){void g.submit({kind:"install",slot,part:id},insert);return}
    g.data=next
    insert()
  }
  get overCase() {
    return Math.abs(this.hit.x) < 275 && Math.abs(this.hit.z) < 245;
  }
}
