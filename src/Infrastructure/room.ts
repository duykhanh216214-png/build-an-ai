import { current, desks, profile, replace } from "../Fleet/model";
import type { Save } from "../Data/game";
import { part, type PC } from "../Assembly/system";
import { hardware, switchPSU } from "../Power/diagnostic";
import { epochs } from "../AI/training";
export const limits = {
  good: 25,
  warm: 30,
  hot: 35,
  danger: 40,
  delay: 15,
  resume: 32,
  warning: 0.85,
};
export const equipment = {
  grid: {
    label: "Tủ điện",
    values: [500, 1000, 1800],
    prices: [0, 180, 390],
    unit: "W",
  },
  router: {
    label: "Bộ định tuyến",
    values: [100, 300, 1000],
    prices: [0, 90, 180],
    unit: "Mbps",
  },
  hub: {
    label: "Bộ chuyển mạch",
    values: [100, 250, 1000],
    prices: [0, 70, 150],
    unit: "Mbps",
  },
  plan: {
    label: "Gói Internet",
    values: [50, 150, 500],
    prices: [0, 100, 200],
    unit: "Mbps",
  },
  cooling: {
    label: "Làm mát",
    values: [24, 280, 460],
    prices: [0, 160, 320],
    unit: "W",
  },
};
export const coolers = ["Quạt thông gió", "Điều hòa", "Làm mát chuyên dụng"];
export type Device = keyof typeof equipment;
export const ports = [1, 4, 8];
export function fresh() {
  return {
    extensions: { grid: 0, router: 0, hub: 0, plan: 0, cooling: 0 },
    grid: 0,
    router: 0,
    hub: 0,
    plan: 0,
    cooling: 0,
    mode: 0,
    breaker: true,
    trip: 0,
    cables: ["main"],
    outlets: ["main"],
    wan: true,
    ambient: 23,
    temperature: 23,
    hotSeconds: 0,
    thermal: false,
    stamp: 0,
    carry: 0,
  };
}
export type Room = ReturnType<typeof fresh>;
// Beyond the original three tiers, modular circuits, switches and cooling banks
// keep physical capacity expandable without a machine cap.
export function capacity(r: Room, k: Device) {
  return (
    equipment[k].values[r[k]] +
    (r.extensions?.[k] ?? 0) * equipment[k].values[2]
  );
}
export const portCount = (r: Room) =>
  ports[r.hub] + (r.extensions?.hub ?? 0) * ports[2];
export const upgradePrice = (r: Room, k: Device) =>
  equipment[k].prices[Math.min(2, r[k] + 1)];
export function restore(value?: Partial<Room>, ids = ["main"]) {
  const r = fresh();
  if (!value) return r;
  for (const k of ["grid", "router", "hub", "plan", "cooling", "mode"] as const)
    if ([0, 1, 2].includes(value[k]!) || (k === "mode" && value[k] === -1))
      r[k] = value[k]!;
  r.mode = Math.min(r.mode, r.cooling);
  for (const k of Object.keys(equipment) as Device[]) {
    const n = value.extensions?.[k];
    if (r[k] === 2 && Number.isSafeInteger(n) && n! > 0) r.extensions[k] = n!;
  }
  for (const k of ["breaker", "wan", "thermal"] as const)
    if (typeof value[k] === "boolean") r[k] = value[k];
  for (const k of [
    "temperature",
    "ambient",
    "trip",
    "stamp",
    "carry",
    "hotSeconds",
  ] as const) {
    const n = value[k];
    if (
      typeof n === "number" &&
      Number.isFinite(n) &&
      n >= 0 &&
      n <=
        {
          temperature: 120,
          ambient: 45,
          trip: Number.MAX_SAFE_INTEGER,
          stamp: Number.MAX_SAFE_INTEGER,
          carry: 999,
          hotSeconds: limits.delay,
        }[k]
    )
      r[k] = n;
  }
  for (const k of ["outlets", "cables"] as const)
    if (Array.isArray(value[k]))
      r[k] = [...new Set(value[k])]
        .filter((x) => ids.includes(x))
        .slice(0, k === "cables" ? portCount(r) : ids.length);
  return r;
}
export function link(r: Room, id: string) {
  if (r.cables.includes(id)) return r;
  return r.cables.length >= portCount(r)
    ? null
    : { ...r, cables: [...r.cables, id] };
}
const capacityFor = capacity;
export function network(r: Room, program: number, id = "main") {
  const lan = capacityFor(r, "hub"),
    router = capacityFor(r, "router"),
    plan = capacityFor(r, "plan");
  const connected = r.breaker && r.cables.includes(id),
    internet = connected && r.wan;
  const demand = [16, 42, 80, 110, 240][program] ?? 16;
  const capacity = internet ? Math.min(lan, router, plan) : 0;
  return {
    lan,
    router,
    plan,
    connected,
    internet,
    capacity,
    demand,
    factor: Math.min(1, capacity / demand),
  };
}
export const climate = (t: number) =>
  t > limits.danger
    ? 4
    : t >= limits.hot
      ? 3
      : t >= limits.warm
        ? 2
        : t >= limits.good
          ? 1
          : 0;
export const thermalFactor = (t: number) => [1, 1, 0.85, 0.6, 0.4][climate(t)];
export const blocked = (r: Room, id = "main") =>
  !r.breaker
    ? "Cầu dao đang ngắt"
    : !r.outlets.includes(id)
      ? "Chưa cắm điện"
      : r.thermal
        ? "Chờ phòng hạ nhiệt"
        : "";
export function draw(pc: PC, load: number) {
  const m = pc.mounted,
    cpu = part(m.cpu),
    gpu = part(m.gpu),
    psu = part(m.power),
    sink = part(m.cooler),
    nic = part(m.nic);
  const max = psu?.type === "PSU" ? psu.watts : 0;
  const cpuW = cpu?.type === "CPU" ? cpu.watts : 0,
    gpuW = gpu?.type === "GPU" ? gpu.watts : 0;
  const fixed =
    32 +
    hardware(pc).fans * 3 +
    (+!!m.ram1 + +!!m.ram2) * 4 +
    (m.m2 ? 5 : 0) +
    (m.sata ? 4 : 0) +
    (m.hdd ? 9 : 0) +
    (sink?.type === "Tản nhiệt" && sink.radiator ? 10 : 3) +
    (nic?.type === "Card mạng" ? nic.watts : 0);
  const dc =
    pc.boot.stage === "off"
      ? 0
      : Math.round(
          fixed + cpuW * (0.17 + 0.83 * load) + gpuW * (0.08 + 0.92 * load),
        );
  return {
    max,
    dc,
    wall: !pc.boot.psu
      ? 0
      : dc
        ? Math.ceil(dc / (psu?.type === "PSU" ? psu.efficiency : 0.9))
        : 3,
  };
}
export function meter(d: Save, training?: boolean | Set<string>) {
  const r = d.rooms.garage;
  let watts = 0,
    dc = 0,
    max = 0,
    displays = 0,
    running = false;
  const units: Record<string, ReturnType<typeof draw> & { load: number }> = {};
  for (const x of desks(d)) {
    const state = x.stored ?? d,
      { pc } = state,
      drive = pc.boot.drive,
      disk = drive && pc.mounted[drive];
    const job = disk ? state.os.volumes[disk]?.lab?.job : null;
    const lab = job && !job.paused && job.scores.length < epochs;
    const busy =
      training instanceof Set
        ? training.has(x.id)
        : training !== undefined && x.id === current(d)
          ? training
          : !!profile(state)?.rate;
    const load = busy ? 1 : lab ? 0.85 : pc.boot.stage === "post" ? 0.7 : 0;
    const unit = { ...draw(pc, load), load };
    if (blocked(r, x.id)) {
      unit.wall = 0;
      unit.dc = 0;
    }
    units[x.id] = unit;
    watts += unit.wall;
    dc += unit.dc;
    max += unit.max;
    if (unit.wall > 3) displays += 24;
    if (pc.boot.stage !== "off") running = true;
  }
  const limit = capacity(r, "grid");
  const banks = 1 + (r.mode === 2 ? r.extensions.cooling : 0);
  const cooling =
    r.breaker && r.mode >= 0 ? equipment.cooling.values[r.mode] * banks : 0;
  const devices = r.breaker
    ? 14 +
      r.hub * 2 +
      r.router * 3 +
      8 * r.extensions.hub +
      12 * r.extensions.router +
      (d.lamp ? 12 : 0) +
      displays
    : 0;
  const total = watts + devices + cooling;
  const heat = watts + devices + (r.mode === 0 ? cooling : 0);
  const vent = 9 + (cooling ? [64, 40, 70][r.mode] * banks : 0);
  const removal = cooling ? [0, 590, 1100][r.mode] * banks : 0;
  return {
    units,
    running,
    watts,
    dc,
    max,
    limit,
    total,
    spare: limit - total,
    warning: total >= limit * limits.warning,
    heat,
    vent,
    removal,
    cooling,
    devices,
  };
}
// One simulation second. Air exchange depends on the indoor/outdoor temperature difference.
export function step(r: Room, m: ReturnType<typeof meter>, running: boolean) {
  const target = Math.max(
    r.ambient - (r.mode === 2 ? 5 : 3),
    r.ambient + (m.heat - m.removal) / m.vent,
  );
  r.temperature += (target - r.temperature) * (1 - Math.exp(-m.vent / 970));
  r.hotSeconds =
    running && r.temperature > limits.danger ? r.hotSeconds + 1 : 0;
  if (r.hotSeconds >= limits.delay) r.thermal = true;
  if (r.temperature <= limits.resume) r.thermal = false;
}
// Called only on a working copy, before credit and on the exact cut-off tick.
export function protect(d: Save, m: ReturnType<typeof meter>) {
  const r = d.rooms.garage;
  let changed = false;
  if (m.total > m.limit) {
    r.trip = m.total;
    r.breaker = false;
    changed = true;
  }
  for (const x of desks(d)) {
    const { pc } = x.stored ?? d;
    if (blocked(r, x.id) && pc.boot.psu) {
      Object.assign(d, replace(d, x.id, { pc: switchPSU(pc) }));
      changed = true;
    }
  }
  return changed;
}
