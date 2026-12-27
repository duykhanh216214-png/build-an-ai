import { allocate } from "../Companion/compute";
import { Windows, appearance, type Glass } from "./windows";
import { thermalFactor } from "../Infrastructure/room";
import { capacity, epochs, restoreLab, train, type Lab } from "../AI/training";
import type { Game } from "../Core/Game";
import { type PC } from "../Assembly/system";
import { check, drives, prepare, power } from "../Power/diagnostic";
import type { Drive } from "../Power/ports";
import { catalog } from "../Shop/catalog";

export type Volume = {
  glass?: Glass;
  lab?: Lab;
  percent: number;
  theme: number;
};
export type System = { volumes: Record<string, Volume>; preferred: string };
export function restoreSystem(raw?: System): System {
  const volumes: Record<string, Volume> = {};
  for (const p of catalog) {
    if (!("tb" in p)) continue;
    const disk = raw?.volumes?.[p.id];
    if (
      disk &&
      Number.isInteger(disk.percent) &&
      disk.percent >= 0 &&
      disk.percent <= 100
    ) {
      volumes[p.id] = {
        percent: disk.percent,
        ...(disk.glass ? { glass: appearance(disk.glass) } : {}),
        lab: disk.lab ? restoreLab(disk.lab) : undefined,
        theme: [0, 1, 2].includes(disk.theme) ? disk.theme : 0,
      };
    }
  }
  return {
    volumes,
    preferred:
      raw && Object.hasOwn(volumes, raw.preferred) ? raw.preferred : "",
  };
}
export function bootSystem(pc: PC, os: System) {
  if (pc.boot.stage !== "bios") return pc;
  const d = drives.find((d) => pc.mounted[d] === os.preferred);
  return d ? prepare(pc, d) : pc;
}
export class Calculator {
  value = "0";
  op = "";
  previous = 0;
  fresh = false;
  press(k: string) {
    if (k === "C") {
      this.value = "0";
      this.previous = 0;
      this.op = "";
      this.fresh = false;
      return;
    }
    if (this.value === "Lỗi") this.press("C");
    if (/^[0-9.]$/.test(k)) {
      if (this.fresh) {
        this.value = "0";
        this.fresh = false;
      }
      if (k === "." && this.value.includes(".")) return;
      if (this.value.length < 12)
        this.value = this.value === "0" && k !== "." ? k : this.value + k;
      return;
    }
    if (k === "⌫") {
      this.value = this.value.slice(0, -1) || "0";
      if (!Number.isFinite(Number(this.value))) this.value = "0";
      return;
    }
    if (k === "±") {
      this.value = String(-Number(this.value));
      return;
    }
    const a = this.previous,
      b = Number(this.value);
    if (this.op && !this.fresh) {
      const r =
        this.op === "+"
          ? a + b
          : this.op === "−"
            ? a - b
            : this.op === "×"
              ? a * b
              : a / b;
      if (!Number.isFinite(r)) {
        this.press("C");
        this.value = "Lỗi";
        return;
      }
      this.value = String(Number(r.toPrecision(10)));
    }
    this.previous = Number(this.value);
    this.op = k === "=" ? "" : k;
    this.fresh = true;
  }
}
export class Session {
  labPage: "job" | "history" | "confirm" = "job";
  work = 0;
  saveLab(g: Game, lab: Lab) {
    const disk = this.volume(g);
    if (!disk || disk.percent !== 100 || this.bios) return;
    this.work = 0;
    this.labPage = "job";
    if (!lab.job && lab.set >= 3) lab = { ...lab, set: 0 };
    if(g.online){
      const action=lab.job ? (!disk.lab?.job?"start":lab.job.paused?"pause":"resume") : disk.lab?.job?"clear":"configure"
      void g.submit({kind:"lab",action,model:lab.model,set:lab.set})
      return
    }
    this.update(g, { ...disk, lab });
  }
  windows = new Windows();
  bios = false;
  elapsed = 0;
  revision = 0;
  calc = new Calculator();
  reset() {
    this.windows = new Windows();
    this.work = 0;
    this.labPage = "job";
    this.bios = false;
    this.elapsed = 0;

    this.calc = new Calculator();
    this.revision++;
  }
  volume(g: Game) {
    const { pc, os } = g.data;
    const id = pc.boot.drive && pc.mounted[pc.boot.drive];
    return id && pc.boot.stage === "ready" ? os.volumes[id] : undefined;
  }
  update(g: Game, volume: Volume) {
    const { pc, os } = g.data,
      d = pc.boot.drive,
      id = d && pc.mounted[d];
    if (
      !id ||
      !pc.boot.psu ||
      pc.boot.stage !== "ready" ||
      check(pc).errors.length
    )
      return;
    if(g.online){
      void g.submit({kind:"desktop",theme:volume.theme,glass:volume.glass})
      return
    }
    g.data = {
      ...g.data,
      os: { preferred: id, volumes: { ...os.volumes, [id]: volume } },
    };
    this.revision++;
    g.refresh();
  }
  install(g: Game) {
    if (this.volume(g)) return;
    if(g.online){void g.submit({kind:"os"});return}
    this.update(g, { percent: 0, theme: 0 });
  }
  advance(
    pc: PC,
    disk: Volume,
    temperature: number,
    dt: number,
    bandwidth = 1,
  ): Volume | undefined {
    if (disk.percent === 100) {
      const lab = disk.lab;
      if (
        !lab?.job ||
        lab.job.paused ||
        lab.job.scores.length >= epochs ||
        this.bios
      )
        return;
      const { seconds } = capacity(pc, lab.job.model, lab.job.set);
      if (!seconds) return;
      this.work += dt * thermalFactor(temperature) * bandwidth;
      if (this.work < seconds) return;
      let next = lab;
      while (
        this.work >= seconds &&
        next.job &&
        next.job.scores.length < epochs
      ) {
        next = train(next);
        this.work -= seconds;
      }
      return { ...disk, lab: next };
    }
    this.elapsed += dt;
    if (this.elapsed < 0.4) return;
    const steps = Math.floor(this.elapsed / 0.4);
    this.elapsed -= steps * 0.4;
    return { ...disk, percent: Math.min(100, disk.percent + 5 * steps) };
  }
  tick(g: Game, dt: number) {
    const disk = this.volume(g);
    if (!disk) return;
    const next = this.advance(
      g.data.pc,
      disk,
      g.data.rooms?.garage.temperature ?? 23,
      dt,
      disk.lab?.job?.contract
        ? allocate(g.data).budgets[g.data.fleet.activeId].contractFactor
        : 1,
    );
    if (!next) return;
    this.update(g, next);
    if (disk.percent < 100 && next.percent === 100) this.restart(g);
    else if (next.lab?.job?.scores.length === epochs) {
      g.notify("AI Lab · Huấn luyện hoàn tất");
      g.refresh();
    }
  }
  restart(g: Game) {
    if (this.volume(g)?.percent !== 100) return;
    this.reset();
    g.supply.seconds = 0;
    g.supply.apply(g, power(power(g.data.pc)), "Đang khởi động lại",{kind:"restart"});
  }
  change(g: Game) {
    const pc = g.data.pc;
    if (pc.boot.stage !== "ready" || (this.volume(g) && !this.bios)) return;
    this.reset();
    g.supply.apply(
      g,
      { ...pc, boot: { ...pc.boot, stage: "bios", drive: null } },
      "Chọn ổ cài đặt",{kind:"bios"},
    );
  }
  select(g: Game, d: Drive) {
    this.reset();
    const id = g.data.pc.mounted[d];
    if (!g.online&&id && g.data.os.volumes[id])
      g.data = { ...g.data, os: { ...g.data.os, preferred: id } };
  }
}
