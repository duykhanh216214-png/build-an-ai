import {placeRequest,wireRequest} from "./requests"
import {
  Raycaster,
  Vector2,
  Vector3,
  Plane,
  MathUtils,
  type PerspectiveCamera,
} from "three";
import type { Game } from "../Core/Game";
import { settle } from "../Companion/manager";
import { depth } from "../Fleet/layout";
import { cable, type Kind } from "./items";
import { inspect, live, connect, disconnect, lift, place } from "./system";
import {
  targets,
  site,
  locationError,
  bounds,
  support,
  route,
  lengthOf,
  inlet,
  outlet,
  obstruction,
  type Pose,
  type Point,
  type Wire,
} from "./geometry";
import type { Save } from "../Data/game";
const up = new Vector3(0, 1, 0);
export function pickPC(d: Save, ray: Raycaster["ray"], distance = Infinity) {
  let bay = -1;
  const hit = new Vector3();
  for (const [id, p] of Object.entries(d.workshop!.places)) {
    if (p.state === "held" || !ray.intersectBox(bounds(p), hit)) continue;
    const n = hit.distanceTo(ray.origin);
    if (n < distance) {
      bay = d.fleet.byId[id].bay;
      distance = n;
    }
  }
  return bay;
}
export class Editor {
  active = false;
  mode: "select" | "confirm" | "move" | "start" | "route" | "end" = "select";
  target = new Vector3();
  zoom = 55;
  support = -1;
  height = 0.018;
  pointer = new Vector3();
  yaw = 0;
  ghost?: Pose;
  wire?: Wire;
  selected = 0;
  edit = -1;
  error = "";
  msg = "";
  preview: Vector3[] = [];
  length = 0;
  home(g: Game) {
    const p = g.data.workshop!.places[g.data.fleet.activeId];
    if (p) {
      this.target.set(p.x, 0, p.z);
      this.zoom = p.y > 1.8 ? 94 : 62;
    }
  }
  begin(g: Game, sku?: string) {
    this.active = true;
    g.overview.list = false;
    this.home(g);
    this.cancel(g);
    if (sku) this.take(g, sku);
  }
  update(g: Game, cam: PerspectiveCamera) {
    cam.clearViewOffset();
    cam.near = 0.02;
    cam.fov = this.zoom;
    cam.position.set(this.target.x, 3.04, this.target.z + 0.001);
    cam.up.set(0, 0, -1);
    cam.lookAt(this.target);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  commit(g: Game, d: Save) {
    g.data = settle(d, Date.now());
    g.os.revision++;
    g.refresh();
  }
  cancel(g: Game) {
    if(this.mode==="move"){
      if(g.online)void g.submit({kind:"place",id:g.data.fleet.activeId})
      else g.data = place(g.data,g.data.fleet.activeId)
    }
    this.mode = "select";
    this.ghost = undefined;
    this.wire = undefined;
    this.preview = [];
    this.msg = this.error = "";
    this.selected = 0;
    this.edit = -1;
    this.length = 0;
  }
  close(g: Game) {
    this.cancel(g);
    this.active = false;
    g.overview.home(g);
  }
  carry(g: Game) {
    const id = g.data.fleet.activeId,
      p = g.data.workshop!.places[id];
    if (!p) return;
    this.cancel(g);
    if (
      this.active &&
      g.data.workshop!.wires.some((w) => w.pc === id && w.connected)
    ) {
      this.mode = "confirm";
      return;
    }
    this.raise(g);
  }
  raise(g: Game) {
    const id = g.data.fleet.activeId,
      p = g.data.workshop!.places[id];
    this.yaw = p.yaw;
    this.pointer.set(p.x, p.y, p.z);
    this.support = p.support;
    this.mode = "move";
    if(g.online){
      void g.submit({kind:"lift",id},()=>this.calculate(g),msg=>{this.mode="select";this.msg=msg})
      return
    }
    this.commit(g, lift(g.data, id));
    this.calculate(g);
  }
  take(g: Game, sku: string) {
    if (cable(sku)?.kind === "power") return g.hands.power(g, sku);
    const d = g.data,
      id = d.fleet.activeId,
      w = d.workshop!.wires.find((w) => !w.connected && w.sku === sku);
    this.cancel(g);
    if (!w || !id) {
      this.msg = "Mua dây trong cửa hàng · B";
      return;
    }
    if (live(d, id, cable(sku)!.kind)) {
      this.msg = "Tháo dây cũ trước khi thay.";
      return;
    }
    this.mode = "start";
    this.wire = { ...w, pc: id, port: -1, via: [] };
  }
  choose(g: Game, w: Wire) {
    this.cancel(g);
    if (w.pc !== g.data.fleet.activeId) g.command({ type: "select", id: w.pc });
    this.selected = w.id;
  }
  revise(g: Game, w: Wire) {
    if (cable(w.sku)?.kind === "power") return g.hands.power(g, w.sku, w);
    this.wire = { ...w, via: w.via.slice() };
    this.mode = "end";
    this.selected = w.id;
    this.calculate(g);
  }
  remove(g: Game, w: Wire) {
    this.cancel(g);
    if(g.online){void g.submit({kind:"unplug",id:w.id});return}
    this.commit(g, disconnect(g.data, w.id));
  }
  calculate(g: Game) {
    const d = g.data,
      id = d.fleet.activeId;
    this.msg = "";
    this.error = "";
    if (this.mode === "move") {
      let { x, z } = this.pointer;
      if (this.support > 0) {
        const s = support(d, this.support).getCenter(new Vector3());
        if (Math.abs(x - s.x) < 0.026) x = s.x;
        if (Math.abs(z - s.z) < 0.08) z = s.z;
      }
      this.ghost = site(d, x, z, this.yaw, this.support);
      this.error = locationError(d, id, this.ghost, g.position);
    } else if (this.wire && this.mode !== "start") {
      const w = this.wire,
        l = cable(w.sku)!,
        p = d.workshop!.places[w.pc],
        via = w.via.slice();
      if (this.edit >= 0) via[this.edit] = this.pointer.toArray();
      const end = w.port !== -1 ? outlet(w.port, l.kind) : this.pointer.clone();
      this.preview = route(p, l.kind, via, end);
      this.length = lengthOf(this.preview);
      this.error =
        w.port !== -1
          ? inspect(d, { ...w, via }).error
          : this.length > l.length
            ? "Dây quá ngắn"
            : obstruction(d, this.preview);
    }
  }
  rotate(g: Game, dir = 1) {
    this.yaw += (dir * Math.PI) / 12;
    this.calculate(g);
  }
  confirm(g: Game) {
    if (this.error || this.edit >= 0) return;
    const d = g.data;
    if (this.mode === "move" && this.ghost) {
      if(g.online){
        void g.submit(placeRequest(d.fleet.activeId,this.ghost),()=>{this.mode="select";this.cancel(g)},msg=>{this.msg=msg})
        return
      }
      const next = place(d, d.fleet.activeId, this.ghost, g.position);
      if (next !== d) {
        this.mode = "select";
        this.cancel(g);
        this.commit(g, next);
      }
    } else if (this.mode === "end" && this.wire) {
      const w = this.wire,
        next = connect(d, w, cable(w.sku)!.kind);
      if (next === d) {
        this.msg = "Kiểm tra kho và cổng";
        return;
      }
      if(g.online){
        void g.submit(wireRequest(w),()=>{this.cancel(g);this.selected=w.id},msg=>{this.msg=msg})
        return
      }
      this.cancel(g);
      this.selected = w.id;
      this.commit(g, next);
    }
  }
  point(g: Game, ray: Raycaster["ray"], click: boolean) {
    const d = g.data,
      ws = d.workshop!,
      id = d.fleet.activeId;
    const h =
      this.mode === "move" ? support(d, this.support).min.y : this.height;
    if (!ray.intersectPlane(new Plane(up, -h), this.pointer)) return;
    if (this.mode === "move") {
      this.calculate(g);
      if (click) this.confirm(g);
      return;
    }
    if (this.mode === "select" && click) {
      let dist = 0.047,
        chosen: Wire | undefined;
      for (const w of ws.wires)
        if (w.connected) {
          const k = cable(w.sku)!.kind,
            path = route(ws.places[w.pc], k, w.via, outlet(w.port, k));
          for (let j = 1; j < path.length; j++) {
            const n = Math.sqrt(ray.distanceSqToSegment(path[j - 1], path[j]));
            if (n < dist) {
              dist = n;
              chosen = w;
            }
          }
        }
      if (chosen) {
        this.choose(g, chosen);
        return;
      }
      const bay = pickPC(d, ray),
        x = Object.values(d.fleet.byId).find((x) => x.bay === bay);
      if (x) {
        this.cancel(g);
        g.command({ type: "select", id: x.id });
      }
      return;
    }
    const w = this.wire;
    if (!w) return;
    const k = cable(w.sku)!.kind;
    if (click && this.edit < 0) {
      let hit: Kind | undefined,
        port = -1,
        best = 0.105;
      for (const kind of ["power", "lan"] as const) {
        const from = this.mode === "start";
        for (const i of from ? [0] : targets(d, kind)) {
          const dist = ray.distanceToPoint(
            from ? inlet(ws.places[id], kind) : outlet(i, kind),
          );
          if (dist < best) {
            best = dist;
            hit = kind;
            port = i;
          }
        }
      }
      if (hit && hit !== k) {
        this.msg = "Sai loại cổng";
        return;
      }
      if (this.mode === "start") {
        if (!hit) {
          this.msg = "Chọn cổng sáng trên PC";
          return;
        }
        this.mode = "route";
        this.pointer.copy(inlet(ws.places[id], k));
      } else if (hit) {
        w.port = port;
        this.mode = "end";
      } else if (this.mode === "route" && w.via.length < 48)
        w.via.push(this.pointer.toArray());
      else return;
    } else if (click && this.edit >= 0) {
      w.via[this.edit] = this.pointer.toArray();
      this.edit = -1;
    }
    if (this.mode === "route" || this.mode === "end") this.calculate(g);
  }
  bind(el: HTMLCanvasElement, g: Game, cam: PerspectiveCamera) {
    let drag = false;
    const can = () => this.active && g.tab === "fleet" && !g.paused;
    const pointer = (e: PointerEvent) => {
      if (!can()) return;
      if (e.type === "pointerdown" && e.button !== 0) {
        drag = true;
        el.setPointerCapture(e.pointerId);
        return;
      }
      if (e.type === "pointerup") {
        drag = false;
        return;
      }
      if (drag) {
        const m =
          (6.08 * Math.tan((this.zoom * Math.PI) / 360)) / el.clientHeight;
        this.target.x = MathUtils.clamp(
          this.target.x - e.movementX * m,
          -3.8,
          3.8,
        );
        this.target.z = MathUtils.clamp(
          this.target.z - e.movementY * m,
          -3.8,
          3.8 + depth(g.data.fleet.bays),
        );
        return;
      }
      const ray = new Raycaster();
      ray.setFromCamera(
        new Vector2(
          (e.clientX * 2) / el.clientWidth - 1,
          1 - (e.clientY * 2) / el.clientHeight,
        ),
        cam,
      );
      this.point(g, ray.ray, e.type === "pointerdown");
      if (
        e.type === "pointerdown" ||
        this.mode === "move" ||
        this.mode === "route" ||
        this.edit >= 0
      )
        g.refresh();
    };
    const wheel = (e: WheelEvent) => {
      if (can())
        this.zoom = MathUtils.clamp(
          this.zoom + Math.sign(e.deltaY) * 6,
          20,
          119,
        );
    };
    const context = (e: Event) => {
      if (can()) e.preventDefault();
    };
    const key = (e: KeyboardEvent) => {
      if (
        !can() ||
        (e.target instanceof HTMLInputElement && e.code !== "Escape")
      )
        return;
      if (e.code === "Escape") {
        if (this.mode === "select") this.close(g);
        else this.cancel(g);
      } else if (e.code === "KeyR" && this.mode === "move")
        this.rotate(g, e.shiftKey ? -1 : 1);
      else if (e.code === "Enter") this.confirm(g);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
      g.refresh();
    };
    for (const event of ["pointerdown", "pointerup", "pointermove"] as const)
      el.addEventListener(event, pointer);
    el.addEventListener("wheel", wheel);
    el.addEventListener("contextmenu", context);
    window.addEventListener("keydown", key, true);
    return () => {
      for (const event of ["pointerdown", "pointerup", "pointermove"] as const)
        el.removeEventListener(event, pointer);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("contextmenu", context);
      window.removeEventListener("keydown", key, true);
    };
  }
}
