import {
  network,
  blocked,
  thermalFactor,
  capacity,
} from "../Infrastructure/room";
import type { Save } from "../Data/game";
import { epochs, capacity as labCapacity } from "../AI/training";
import { part } from "../Assembly/system";
import {
  acceleration,
  dissipation,
  ethernet,
  estimateWatts,
} from "../Assembly/performance";
import { current, desks, profile, type State } from "../Fleet/model";
import { hardware } from "../Power/diagnostic";
import { generations, balance as b } from "./config";
import type { PersonalAI } from "./statistics";
export { estimateWatts } from "../Assembly/performance";
function hardwareBudget(d: Save, id: string, s: State, a?: PersonalAI) {
  const { pc } = s,
    m = pc.mounted,
    boot = pc.boot,
    drive = boot.drive;
  const cpu = part(m.cpu),
    gpu = part(m.gpu),
    psu = part(m.power),
    disk = drive && part(m[drive]);
  const { memory } = hardware(pc),
    program = generations[a?.program ?? 0];
  const online = !!(
    boot.psu &&
    boot.stage === "ready" &&
    disk &&
    s.os.volumes[disk.id]?.percent === 100
  );
  const cpuW = cpu?.type === "CPU" ? cpu.watts : 0,
    gpuW = gpu?.type === "GPU" ? gpu.watts : 0;
  const watts = estimateWatts(pc),
    supply = psu?.type === "PSU" ? psu.watts : 0;
  const gb = disk && "tb" in disk ? disk.tb * 1000 - b.osGB : 0,
    vram = gpu?.type === "GPU" ? gpu.vram : 0;
  const job = disk && s.os.volumes[disk.id]?.lab?.job;
  const reserved = !!(
    job &&
    job.contract &&
    !job.paused &&
    job.scores.length < epochs
  );
  const contract = !!(
    reserved &&
    job &&
    online &&
    !blocked(d.rooms.garage, id) &&
    !labCapacity(pc, job.model, job.set).error
  );
  const net = network(
    d.rooms.garage,
    reserved && job ? job.model + 1 : (a?.program ?? 0),
    id,
  );
  const error =
    blocked(d.rooms.garage, id) ||
    (!net.internet ? "Mất Internet · H" : "") ||
    (reserved ? "AI Lab đang chạy hợp đồng" : "") ||
    (!online || !m.cooler
      ? "PC chưa vào Aurora OS"
      : supply < watts * b.safety
        ? "Cần PSU " + Math.ceil(watts * b.safety) + " W"
        : memory < program.ram
          ? "Cần " + program.ram + " GB RAM"
          : vram < program.vram
            ? "Cần " + program.vram + " GB VRAM"
            : gb < generations[a?.gen ?? 0].gb
              ? "Thiếu dung lượng ổ hệ thống"
              : "");
  const { compute, io } = acceleration(pc);
  const power = compute * (1 + (memory - 16) / b.ramScale);
  const hot =
    b.heatBase +
    gpuW * b.heatGPU +
    cpuW * b.heatCPU +
    (a?.program ?? 0) * b.load -
    dissipation(pc);
  net.demand = Math.round(net.demand * Math.max(1, power / 2.5));
  const nic = ethernet(pc);
  const demand = Math.min(nic, net.demand);
  const active = !!a?.running && !error;
  return {
    error,
    contract: contract && net.internet,
    contractFactor: 0,
    factor: 0,
    power: online ? power : 0,
    potential: power,
    io,
    hot,
    watts,
    supply,
    memory,
    vram,
    gb,
    online,
    net,
    active,
    nic,
    demand,
    allocated: 0,
  };
}
export type Budget = ReturnType<typeof hardwareBudget>;
// Constrain individual requests by the NIC, then share the uplink in proportion
// to eligible demand. A sleeping, disconnected or under-equipped host reserves 0.
export function allocate(d: Save, preview?: PersonalAI) {
  const r = d.rooms.garage,
    budgets: Record<string, Budget> = {};
  let demand = 0;
  const running = new Set<string>();
  for (const x of desks(d)) {
    const s = x.stored ?? d;
    const ai = preview && current(d) === x.id ? preview : profile(s);
    const rig = hardwareBudget(d, x.id, s, ai);
    budgets[x.id] = rig;
    if (rig.active || rig.contract) demand += rig.demand;
    if (rig.active) {
      running.add(x.id);
    }
  }
  const uplink =
    r.wan && r.breaker
      ? Math.min(capacity(r, "hub"), capacity(r, "router"), capacity(r, "plan"))
      : 0;
  const scale = demand ? Math.min(1, uplink / demand) : 1;
  for (const rig of Object.values(budgets)) {
    rig.allocated = rig.active || rig.contract ? rig.demand * scale : 0;
    rig.contractFactor = rig.contract ? rig.allocated / rig.net.demand : 0;
    rig.net.factor = rig.net.internet
      ? (rig.active ? rig.allocated : Math.min(rig.demand, uplink)) /
        rig.net.demand
      : 0;
    rig.factor = rig.net.factor * thermalFactor(r.temperature);
  }
  return { budgets, running, uplink, demand, used: Math.min(demand, uplink) };
}
export function compute(d: Save, a: PersonalAI) {
  return (
    allocate(d, a).budgets[current(d)] ?? hardwareBudget(d, current(d), d, a)
  );
}
export function efficiency(a: PersonalAI, pc: Budget) {
  return (
    pc.io *
    pc.factor *
    Math.max(
      b.minEfficiency,
      1 - Math.max(0, a.temperature - b.limit) * b.derate,
    )
  );
}
