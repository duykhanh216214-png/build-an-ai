import { blocked } from "../Infrastructure/room";
import { primary } from "../Companion/manager";
import { bootSystem } from "../OS/session";
import type { Game } from "../Core/Game";
import type { PC } from "../Assembly/system";
import { check, connect, post, power, prepare, switchPSU } from "./diagnostic";
import { available, ports, type Wire, type Drive } from "./ports";

export class PowerController {
  panel = false;
  selected?: Wire;
  hover?: Wire;
  message = "";
  failed = false;
  seconds = 0;
  temperature = 26;
  rpm = 0;
  reset() {
    this.panel = false;
    this.selected = this.hover = undefined;
    this.message = "";
    this.failed = false;
  }
  open(g: Game, on = true) {
    if (g.bench.busy) return;
    this.reset();
    this.panel = on;
    g.view.monitor = false;
    g.bench.reset();
    g.refresh();
  }
  leave(g: Game) {
    this.reset();
    g.bench.reset();
    g.view.setFocus(null);
    g.lock();
    g.refresh();
  }
  report(g: Game, msg: string, failed = false) {
    this.message = msg;
    this.failed = failed;
    g.refresh();
  }
  apply(g: Game, pc: PC, msg: string, action?: import("../Online/protocol").Intent) {
    if (g.online) {
      if (action)
        void g.submit(action, () => {
          this.selected = undefined;
          this.report(g, msg);
        });
      return;
    }
    g.data = { ...g.data, pc };
    this.selected = undefined;
    this.report(g, msg);
  }
  verify(g: Game) {
    const { errors } = check(g.data.pc);
    this.report(
      g,
      errors.length
        ? errors.length + " mục cần xử lý · Xem bảng kiểm tra"
        : "Phần cứng và dây đã sẵn sàng",
      !!errors.length,
    );
  }
  choose(g: Game, k: Wire) {
    const pc = g.data.pc;
    if (pc.boot.psu) return this.report(g, "Tắt PSU trước khi thao tác dây", true);
    if (!pc.open || g.bench.busy) return this.report(g, "Mở nắp case bằng phím C", true);
    if (!available(pc).includes(k)) return;
    if (pc.boot.wires.includes(k)) {
      this.apply(g, connect(pc, k, k), "Đã tháo " + ports[k].label, { kind: "internal", wire: k });
      return;
    }
    this.selected = this.selected === k ? undefined : k;
    this.report(g, this.selected ? "Chọn cổng " + ports[k].name + " trên máy" : "Đã trả dây");
  }
  plug(g: Game, k: Wire) {
    if (g.bench.busy) return;
    if (!this.selected) return this.report(g, "Chọn dây bên trái trước", true);
    const next = connect(g.data.pc, this.selected, k);
    if (next === g.data.pc)
      return this.report(
        g,
        "Sai cổng · Cần " + ports[this.selected].name + ", không phải " + ports[k].name,
        true,
      );
    this.apply(g, next, "Đã nối " + ports[k].name, { kind: "internal", wire: k });
  }
  psu(g: Game) {
    const issue = g.data.rooms && blocked(g.data.rooms.garage, g.data.fleet?.activeId);
    if (issue) return this.report(g, issue + " · H để quản lý", true);
    if (g.bench.busy) return;
    const pc = switchPSU(g.data.pc);
    if (pc === g.data.pc)
      return this.report(g, "Không thể cấp nguồn · Xử lý các lỗi bên phải", true);
    this.seconds = 0;
    g.os.reset();
    g.view.monitor = false;
    this.apply(g, pc, pc.boot.psu ? "PSU đã bật · Nhấn Power trên case" : "PSU đã tắt", {
      kind: "psu",
    });
  }
  start(g: Game) {
    const issue = g.data.rooms && blocked(g.data.rooms.garage, g.data.fleet?.activeId);
    if (issue) return this.report(g, issue + " · H để quản lý", true);
    if (g.bench.busy) return;
    const pc = power(g.data.pc);
    if (pc === g.data.pc)
      return this.report(
        g,
        pc.boot.psu ? "Kiểm tra lại phần cứng" : "Hãy bật công tắc PSU trước",
        true,
      );
    this.seconds = 0;
    g.os.reset();
    g.view.monitor = false;
    this.apply(g, pc, pc.boot.stage === "post" ? "Đang khởi động · POST" : "Đã tắt máy", {
      kind: "power",
    });
  }
  screen(g: Game) {
    if (g.data.pc.boot.stage === "off") return this.report(g, "Máy chưa bật", true);
    g.view.monitor = !g.view.monitor;
    g.refresh();
  }
  selectDrive(g: Game, d: Drive) {
    const pc = prepare(g.data.pc, d);
    if (pc !== g.data.pc) {
      g.os.select(g, d);
      this.apply(g, pc, "Đã chọn ổ cài đặt", { kind: "drive", drive: d });
    }
  }
  tick(g: Game, dt: number) {
    if (!g.online) g.os.tick(g, dt);
    const pc = g.data.pc,
      stage = pc.boot.stage;
    const running = stage !== "off";
    this.seconds += dt;
    const ai = g.data.ai ? primary(g.data) : undefined;
    const f = g.data.fleet;
    const load = f?.byId[f.activeId]?.temperature ?? (ai?.rate ? ai.temperature : 0);
    const speed = stage === "post" ? 1750 : running ? 1120 + Math.max(0, load - 40) * 18 : 0;
    this.rpm += (speed - this.rpm) * (1 - Math.exp(-dt * 4));
    const target = load || (running ? 26 + 18 - this.rpm / 250 : 26);
    this.temperature += (target - this.temperature) * (1 - Math.exp(-dt * 0.32));
    if (!g.online && stage === "post" && this.seconds >= 3) {
      const next = bootSystem(post(pc), g.data.os);
      if (g.view.focus === "desk" && this.panel) g.view.monitor = true;
      this.apply(
        g,
        next,
        next.boot.stage !== "fault" ? "POST thành công" : "POST dừng · Kiểm tra ổ lưu trữ",
      );
    }
  }
  key(g: Game, code: string) {
    if (code === "F2" && !this.panel && g.data.pc.boot.stage !== "off") {
      this.open(g);
      if (this.panel) this.screen(g);
      return true;
    }
    if (code === "KeyV") {
      this.open(g, !this.panel);
      return true;
    }
    if (!this.panel) return false;
    if (code === "KeyP") this.start(g);
    if (code === "F2") this.screen(g);
    if (g.view.monitor) return true;
    if (code === "KeyC") {
      this.selected = undefined;
      this.message = "";
      g.bench.toggle(g);
    }
    if (code === "KeyE" && this.hover) this.plug(g, this.hover);
    if (code === "KeyX") {
      this.selected = undefined;
      this.report(g, "Đã trả dây");
    }
    return true;
  }
}
