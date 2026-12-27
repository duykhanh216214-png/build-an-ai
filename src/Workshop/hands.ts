import {placeRequest,wireRequest} from "./requests"
import { install, mounts, mount, price } from "./outlets";
import { Box3, Plane, Ray, Vector3, type Camera } from "three";
import type { Game } from "../Core/Game";
import { choose } from "../Fleet/model";
import { settle } from "../Companion/manager";
import { cable, leads, type Kind } from "./items";
import { connect, disconnect, lift, place, inspect, live } from "./system";
import {
  home,
  bounds,
  site,
  support,
  locationError,
  inlet,
  outlet,
  portName,
  targets,
  blocks,
  traceCable,
  route,
  lengthOf,
  type Pose,
  type Wire,
} from "./geometry";
import type { Save } from "../Data/game";

const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const up = v(0, 1, 0);
type Jack = { at: Vector3; k: Kind; pc: string; port: number };
export const tray = (i: number) => v(0.55 + 0.34 * i, 0.022, 0.38);
export function loose(d: Save, i: number) {
  const a = tray(i);
  if (
    Object.values(d.workshop!.places).some(
      (p) => bounds(p).distanceToPoint(a) < 0.22,
    )
  )
    return;
  return d.workshop!.wires.find((w) => !w.connected && w.sku === leads[i].id);
}
export class Hands {
  waiting=false;
  fitting = false;
  slot = 0;
  action?: {
    time: number;
    target: Vector3;
    type: "place" | "plug" | "install";
  };
  power(g: Game, sku?: string, revise?: Wire) {
    const w =
      revise ??
      g.data.workshop!.wires.find(
        (x) =>
          !x.connected &&
          (sku ? sku === x.sku : cable(x.sku)?.kind === "power"),
      );
    if (!w) {
      g.show("shop");
      g.notify("Cần mua dây điện");
      return;
    }
    g.view.setFocus(null);
    g.show(null);
    this.take(w);
    if (revise) this.wire = { ...revise, via: revise.via.slice(), port: -1 };
    g.refresh();
  }
  press(g: Game, force = false) {
    if (this.error) {
      g.audio?.play(/tiền/.test(this.error) ? "poor" : "error");
      return;
    }
    if (this.action||this.waiting) return;
    const target = this.fitting
      ? mount(this.slot)?.at
      : this.pc && this.ghost
        ? v(this.ghost.x, this.ghost.y, this.ghost.z)
        : this.wire
          ? this.jack?.at
          : undefined;
    if (target) {
      this.action = {
        time: 0,
        target,
        type: this.fitting ? "install" : this.pc ? "place" : "plug",
      };
      return;
    }
    this.use(g, force);
  }
  advance(g: Game, delta: number) {
    if (!this.action) return;
    this.action.time += Math.min(0.12, delta) / (this.pc ? 0.4 : 0.31);
    if (this.action.time >= 1) {
      this.action = undefined;
      this.use(g);
      g.refresh();
    }
  }
  ray = new Ray();
  pc = "";
  aim = "";
  confirm = "";
  wire?: Wire;
  jack?: Jack;
  pickup?: Wire;
  ghost?: Pose;
  yaw = 0;
  point?: Vector3;
  hint = "";
  error = "";
  distance = 0;
  dirty = "";
  get busy() {
    return !!(this.fitting || this.pc || this.wire || this.confirm);
  }
  cancel(g: Game) {
    this.fitting = false;
    this.slot = 0;
    this.action = undefined;
    if(this.pc){
      if(g.online)void g.submit({kind:"place",id:this.pc})
      else g.data = place(g.data, this.pc)
    }
    this.pc = this.confirm = this.aim = this.hint = this.error = "";
    this.wire = this.ghost = this.point = this.jack = this.pickup = undefined;
    this.distance = 0;
  }
  take(w: Wire) {
    this.wire = { ...w, pc: "", port: -1, via: [], length: 0 };
    this.jack = undefined;
  }
  commit(g: Game, d: Save) {
    g.data = settle(d, Date.now());
    g.os.revision++;
    g.refresh();
  }
  scan(g: Game, cam: Camera) {
    if (this.action||this.waiting) return;
    const d = g.data,
      ws = d.workshop!,
      r = this.ray;
    this.hint = this.error = this.aim = "";
    this.jack = this.pickup = this.point = this.ghost = undefined;
    if (g.welcome || g.tab || g.paused || g.view.movingToStation) return;
    cam.getWorldPosition(r.origin);
    cam.getWorldDirection(r.direction);
    const hit = v();
    let range = 2.65;
    for (const b of blocks(d))
      if (r.intersectBox(b, hit))
        range = Math.min(range, r.origin.distanceTo(hit) + 0.06);
    if (this.fitting) {
      this.slot = 0;
      const options = mounts.filter((m) => !ws.extra?.includes(m.id));
      this.hint = "Ngắm điểm cam · " + options.map((m) => m.name).join(" / ");
      for (const m of options)
        if (
          r.distanceToPoint(m.at) < 0.15 &&
          r.origin.distanceTo(m.at) < range + 0.08
        ) {
          this.slot = m.id;
          this.hint = "Gắn ổ điện · " + m.name + " · $" + price;
        }
      return;
    }
    if (this.pc || this.wire) {
      let best = range;
      for (let i = -1; i < d.fleet.bays; i++) {
        const s = support(d, i);
        if (!r.intersectPlane(new Plane(up, -s.min.y), hit)) continue;
        hit.y = s.min.y;
        const dist = hit.distanceTo(r.origin);
        if (!s.containsPoint(hit) || dist > best) continue;
        best = dist;
        if (this.pc) {
          const center = s.getCenter(v());
          this.ghost = site(
            d,
            i > 0 ? center.x : hit.x,
            i > 0 ? center.z : hit.z,
            i > 0
              ? home(i).yaw + Math.round(this.yaw / Math.PI) * Math.PI
              : this.yaw,
            i,
          );
        } else this.point = hit.clone().addScaledVector(up, 0.035);
      }
      if (this.pc) {
        const p = this.ghost;
        this.error = p
          ? locationError(d, this.pc, p, g.position)
          : "Nhìn xuống sàn, bàn hoặc kệ";
        this.hint =
          d.fleet.byId[this.pc].name +
          " · Đặt xuống · " +
          Math.round(
            (((((p?.yaw ?? this.yaw) * 180) / Math.PI) % 360) + 360) % 360,
          ) +
          "°";
        return;
      }
    }
    for (const [id, p] of Object.entries(ws.places)) {
      if (!(d.fleet.byId[id].stored ?? d).pc.mounted.frame) continue;
      if (r.intersectBox(bounds(p), hit) && hit.distanceTo(r.origin) < range) {
        range = r.origin.distanceTo(hit);
        this.aim = id;
      }
    }
    let best = 0.076;
    const test = (j: Jack) => {
      const s = r.distanceToPoint(j.at);
      if (s < best && j.at.distanceTo(r.origin) < range + 0.115) {
        best = s;
        this.jack = j;
      }
    };
    for (const k of ["power", "lan"] as const) {
      for (const [id, p] of Object.entries(ws.places))
        test({ at: inlet(p, k), pc: id, port: -1, k });
      for (const port of targets(d, k))
        test({ at: outlet(port, k), pc: "", port, k });
    }
    const j = this.jack as Jack | undefined,
      w = this.wire;
    if (w) {
      const l = cable(w.sku)!;
      this.hint =
        l.name +
        " · " +
        (w.pc ? "Tìm ổ cắm" : w.port !== -1 ? "Tìm PC" : "Cắm đầu thứ nhất");
      if (j) {
        this.hint = j.pc
          ? d.fleet.byId[j.pc].name + " · " + (j.k === "lan" ? "RJ45" : "Nguồn")
          : portName(j.port, j.k);
        if (j.k !== l.kind) this.error = "Sai loại cổng";
        else if ((j.pc && w.pc) || (!j.pc && w.port !== -1))
          this.error = "Chọn đầu còn lại";
        else if (this.attached(d, j) && this.attached(d, j)?.id !== w.id)
          this.error = "Cổng đã có dây";
        else if (w.pc || w.port !== -1) {
          const result = inspect(d, this.join(j));
          this.error = result.error;
          this.distance = result.length;
        }
      } else if (w.pc || w.port !== -1) {
        this.hint =
          w.via.length >= 48
            ? "Đã đủ 48 điểm rẽ"
            : this.point
              ? "Thêm điểm rẽ"
              : "Ngắm cổng còn lại";
        this.distance = lengthOf(this.path(g, this.point ?? r.at(0.45, hit)));
        if (this.distance > l.length) this.error = "Dây quá ngắn";
      }
      return;
    }
    if (this.confirm) {
      this.hint =
        "Tháo dây và tắt " + d.fleet.byId[this.confirm].name + " để cầm?";
      return;
    }
    for (let i = 0; i < leads.length; i++) {
      const a = tray(i);
      if (
        r.intersectBox(
          new Box3(
            a.clone().sub(v(0.135, 0.025, 0.2)),
            a.clone().add(v(0.135, 0.05, 0.2)),
          ),
          hit,
        ) &&
        hit.distanceTo(r.origin) < range &&
        (this.pickup = loose(d, i))
      ) {
        this.hint = leads[i].name + " · " + leads[i].length + " m · Nhặt";
        return;
      }
    }
    if (j && this.attached(d, j))
      this.hint = "Rút dây " + (j.k === "lan" ? "Ethernet" : "nguồn");
    else if (this.aim) this.hint = d.fleet.byId[this.aim].name + " · Cầm PC";
  }
  attached(d: Save, j: Jack) {
    return d.workshop!.wires.find(
      (a) =>
        a.connected &&
        cable(a.sku)?.kind === j.k &&
        (j.pc ? a.pc === j.pc : a.port === j.port),
    );
  }
  join(j: Jack) {
    const w = this.wire!;
    return w.pc
      ? { ...w, port: j.port }
      : { ...w, pc: j.pc, via: w.via.slice().reverse() };
  }
  path(g: Game, end: Vector3) {
    const w = this.wire!,
      k = cable(w.sku)!.kind,
      ws = g.data.workshop!;
    if (w.pc) return route(ws.places[w.pc], k, w.via, end);
    if (w.port !== -1) {
      return traceCable(end, w.via.slice().reverse(), outlet(w.port, k));
    }
    return [];
  }
  use(g: Game, forcePC = false) {
    const d = g.data,
      w = this.wire,
      j = this.jack;
    if (this.error||this.waiting) return;
    const submit=(a:import("../Online/protocol").Intent,done:()=>void)=>{
      this.waiting=true
      void g.submit(a,done,msg=>{this.error=msg}).finally(()=>{this.waiting=false})
    }
    if (this.fitting) {
      if(g.online)return submit({kind:"outlet",slot:this.slot},()=>{this.cancel(g);g.notify("Đã gắn ổ điện · −$"+price)})
      const next = install(d, this.slot);
      if (next !== d) {
        this.cancel(g);
        this.commit(g, next);
        g.notify("Đã gắn ổ điện · −$" + price);
      }
      return;
    }
    if (this.pc && this.ghost) {
      if(g.online)return submit(placeRequest(this.pc,this.ghost),()=>{this.pc="";this.cancel(g)})
      const next = place(d, this.pc, this.ghost, g.position);
      if (next !== d) {
        this.pc = "";
        this.cancel(g);
        this.commit(g, next);
      }
    } else if (w) {
      if (j) {
        if (!w.pc && w.port === -1) {
          w.pc = j.pc;
          w.port = j.port;
        } else {
          if(g.online)return submit(wireRequest(this.join(j)),()=>{this.cancel(g);g.notify("Đã kết nối")})
          const next = connect(d, this.join(j), j.k);
          if (next !== d) {
            this.cancel(g);
            this.commit(g, next);
            g.notify("Đã kết nối");
          }
        }
      } else if ((w.pc || w.port !== -1) && this.point && w.via.length < 48)
        w.via.push(this.point.toArray());
    } else if (this.pickup && !this.confirm) this.take(this.pickup);
    else {
      const a = j && this.attached(d, j);
      if (a && !this.confirm && (!forcePC || !this.aim)) {
        const take=()=>{
        this.take(a);
        if (j!.pc) this.wire!.port = a.port;
        else this.wire!.pc = a.pc;
        this.wire!.via = j!.pc ? a.via.slice().reverse() : a.via.slice();
        }
        if(g.online)return submit({kind:"unplug",id:a.id},take)
        take()
        this.commit(g, disconnect(d, a.id));
      } else {
        const id = this.confirm || this.aim;
        if (!id) return;
        if (!this.confirm && (live(d, id, "power") || live(d, id, "lan"))) {
          this.confirm = id;
          return;
        }
        const hold=()=>{
        this.pc = id;
        this.confirm = "";
        this.yaw = d.workshop!.places[id].yaw;
        }
        if(g.online)return submit({kind:"lift",id},hold)
        hold()
        this.commit(g, lift(choose(d, id), id));
      }
    }
  }
}
