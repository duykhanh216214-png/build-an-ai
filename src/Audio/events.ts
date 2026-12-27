import type { Save } from "../Data/game";
import { seats, type Slot } from "../Assembly/system";
import { epochs } from "../AI/training";
import { profile } from "../Fleet/model";
import { network, blocked, meter } from "../Infrastructure/room";
import { inlet, outlet } from "../Workshop/geometry";
import { ready } from "../Shop/orders";
import type { Clip } from "./library";
import type { Layer, Point } from "./mixer";
const bench = { x: -1.63, y: 1.25, z: -3.17 },
  cabinet = { x: 3.5, y: 1.6, z: 2.6 },
  vent = { x: -3.4, y: 2.8, z: -1 };
const clicks: Partial<Record<Slot, [Clip, Clip]>> = {
  cpu: ["cpuIn", "cpuOut"],
  board: ["boardIn", "boardOut"],
  ram1: ["ramIn", "ramOut"],
  ram2: ["ramIn", "ramOut"],
  gpu: ["gpuIn", "gpuOut"],
  m2: ["ssdIn", "ssdOut"],
  sata: ["ssdIn", "ssdOut"],
  fan: ["coolerIn", "coolerOut"],
  cooler: ["coolerIn", "coolerOut"],
  frame: ["panelIn", "panelOut"],
};
function machines(d: Save) {
  const r = d.rooms.garage;
  return Object.values(d.fleet.byId).map((x) => {
    const state = x.stored ?? d,
      { pc } = state,
      { boot } = pc,
      ai = profile(state);
    const key = boot.drive && pc.mounted[boot.drive],
      disk = key ? state.os.volumes[key] : undefined,
      job = disk?.lab?.job;
    const p = d.workshop?.places[x.id],
      at = p ? { x: p.x, y: p.y + 0.32, z: p.z } : bench;
    const internet = network(r, 0, x.id).internet;
    const powered = boot.stage !== "off" && !blocked(r, x.id);
    const desktop = powered && boot.stage === "ready" && disk?.percent === 100;
    return {
      id: x.id,
      at,
      temperature: x.temperature ?? ai?.temperature ?? 40,
      powered,
      desktop,
      stage: boot.stage,
      psu: boot.psu,
      wires: boot.wires.length,
      mounted: { ...pc.mounted },
      open: pc.open,
      complete: pc.complete,
      held: p?.state === "held",
      support: p?.support,
      internet,
      epoch: job?.scores.length,
      paused: job?.paused,
      model: disk?.lab?.model,

      gen: ai?.gen,
      seconds: ai?.seconds ?? 0,
      active: !!ai?.rate,
      training:
        desktop &&
        !!(
          (ai?.rate && internet) ||
          (job &&
            (!job.contract || internet) &&
            !job.paused &&
            job.scores.length < epochs)
        ),
    };
  });
}
export function snapshot(d: Save) {
  const r = d.rooms.garage,
    b = d.business;
  return {
    pcs: new Map(machines(d).map((x) => [x.id, x])),
    cash: d.cash,
    mail: b.mail.find((m) => !m.sent)?.id,
    rep: b.rep,
    deals: new Map(
      b.deals.map((v) => [v.id, { status: v.status, rare: v.rare }]),
    ),
    orders: d.orders.filter(ready).map((o) => o.id),
    breaker: r.breaker,
    trip: r.trip,
    hot: r.thermal || r.hotSeconds > 0,
    ac: r.breaker && r.mode > 0,
    router: r.router + r.extensions.router,
    hub: r.hub + r.extensions.hub,
    strips: d.workshop?.extra?.length ?? 0,
    wires: new Map(
      d.workshop?.wires
        .filter((w) => w.connected)
        .map((w) => {
          const lan = w.sku.startsWith("lan"),
            p = d.workshop!.places[w.pc],
            kind = lan ? "lan" : "power";
          return [
            w.id,
            {
              lan,
              at: p ? inlet(p, kind) : outlet(w.port, kind),
              path: [w.pc, w.port, ...w.via].join(),
            },
          ];
        }),
    ),
  };
}
type Frame = ReturnType<typeof snapshot>;
type Emit = (clip: Clip, at?: Point, volume?: number, delay?: number) => void;
export function changes(a: Frame, b: Frame, emit: Emit, jack?: Point) {
  for (const [id, p] of b.pcs) {
    const old = a.pcs.get(id);
    if (!old) continue;
    const at = p.at;
    for (const slot of Object.keys(seats) as Slot[]) {
      if (p.mounted[slot] === old.mounted[slot]) continue;
      const added = !!p.mounted[slot];
      emit((clicks[slot] ?? ["partIn", "partOut"])[added ? 0 : 1], at);
      if (added && ["board", "fan", "power", "m2", "cooler"].includes(slot))
        emit("screw", at, 0.29, 0.17);
    }
    if (old.open !== p.open && old.mounted.frame && p.mounted.frame) {
      emit(p.open ? "panelOut" : "panelIn", at);
      if (!p.open) emit("caseClose", at, 0.42, 0.15);
    }
    if (!old.complete && p.complete) emit("success");
    if (old.wires !== p.wires) emit(old.wires < p.wires ? "acIn" : "acOut", at);
    if (old.psu !== p.psu) emit("switch", at);
    if (old.powered !== p.powered) {
      emit(p.powered ? "on" : "off", at);
      emit(p.powered ? "spinUp" : "spinDown", at, 0.39, 0.07);
    }
    if (p.stage !== old.stage && p.stage === "fault") emit("fault", at);
    if (old.stage === "post" && ["bios", "ready"].includes(p.stage))
      emit("post", at);
    if (old.desktop !== p.desktop)
      emit(p.desktop ? "login" : "logout", at, 0.5, p.desktop ? 0.35 : 0);
    if (old.internet !== p.internet)
      emit(p.internet ? "online" : "offline", at, 0.34, 0.16);
    if (old.held !== p.held)
      emit(p.held ? "lift" : p.support === -1 ? "floor" : "desk", at);
    if (!p.desktop && old.training) emit("pause");
    if (!p.desktop || !old.desktop) continue;
    if (p.epoch === epochs) {
      if (old.epoch !== epochs) emit("complete");
    } else if (p.epoch !== undefined) {
      if (old.epoch === undefined || old.epoch === epochs) emit("train");
      else if (old.paused !== p.paused) emit(p.paused ? "pause" : "resume");
      else if (Math.floor(old.epoch / 10) < Math.floor(p.epoch / 10))
        emit("progress", undefined, 0.21);
    } else if (old.epoch !== undefined && old.epoch < epochs) emit("fail");
    if (p.model !== undefined && old.model !== undefined && p.model > old.model)
      emit("upgrade");
    if (p.gen !== undefined && old.gen !== undefined && p.gen > old.gen)
      emit("generation");
    else if (old.active !== p.active)
      emit(p.active ? (p.seconds ? "resume" : "train") : "pause");
    else if (Math.floor(p.seconds / 120) > Math.floor(old.seconds / 120))
      emit("progress", undefined, 0.2);
  }
  for (const [id, w] of b.wires) {
    const old = a.wires.get(id);
    if (!old) {
      emit(w.lan ? "lanIn" : "acIn", jack ?? w.at);
      if (!w.lan && b.breaker) emit("relay", jack ?? w.at, 0.29, 0.14);
    } else if (old.path !== w.path) emit("adjust", jack ?? w.at);
  }
  for (const [id, w] of a.wires)
    if (!b.wires.has(id)) emit(w.lan ? "lanOut" : "acOut", jack ?? w.at);
  const restart = !a.breaker && b.breaker;
  if (b.trip > a.trip) emit("trip", cabinet);
  else if (a.breaker !== b.breaker) emit("breaker", cabinet);
  if (b.hot && !a.hot) emit("alarm", cabinet);
  if (b.ac && !a.ac) emit("acStart", vent);
  if (b.breaker && (restart || b.router > a.router))
    emit("router", cabinet, 0.33, 0.15);
  if (b.breaker && (restart || b.hub > a.hub)) emit("hub", cabinet, 0.3, 0.37);
  if (b.strips > a.strips) emit("strip", jack ?? cabinet);
  if (b.orders.some((id) => !a.orders.includes(id)))
    emit("shutter", { x: 1.35, y: 0.7, z: -3.2 });
  if (b.cash < a.cash) emit("purchase");
  if (b.mail && b.mail !== a.mail) emit("mail", undefined, 0.32);
  if (b.rep > a.rep) emit("rep", undefined, 0.34, 0.6);
  for (const [id, v] of b.deals) {
    const prior = a.deals.get(id);
    if (prior?.status === v.status) continue;
    switch (v.status) {
      case "available":
        emit(v.rare ? "opportunity" : "offer", undefined, 0.37, 0.25);
        break;
      case "accepted":
        emit(prior?.status === "running" ? "fail" : "accept");
        break;
      case "ready":
        emit("ready", undefined, 0.37, 0.36);
        break;
      case "completed":
        emit("deliver");
        if (b.cash > a.cash) emit("cash", undefined, 0.42, 0.31);
        break;
      case "declined":
        emit("decline");
        break;
      case "failed":
        emit("failed");
        break;
      case "expired":
        emit("expired");
        break;
    }
  }
}
export function fan(rpm: number, temp: number, load: number, offset: number) {
  const speed = Math.min(1.5, Math.max(0, rpm / 1750)),
    heat = Math.max(0, Math.min(1, (temp - 38) / 54));
  return {
    pitch: 0.51 + 0.57 * speed + 0.12 * load + offset,
    rotor: 0.046 + 0.16 * speed + 0.065 * load,
    air: 0.025 + 0.09 * speed + 0.155 * heat + 0.09 * load,
  };
}
export function soundscape(d: Save, eye: Point, desktop: boolean, rpm: number) {
  const r = d.rooms.garage,
    pcs = machines(d),
    layers = new Map<string, Layer>();
  layers.set("room", { clip: "room", volume: 0.18 });
  if (r.breaker) {
    layers.set("current", { clip: "current", volume: 0.115, at: cabinet });
    if (r.mode >= 0)
      layers.set("vent", { clip: "vent", volume: 0.31, at: vent });
    if (r.mode > 0)
      layers.set("ac", {
        clip: "ac",
        volume: 0.31,
        pitch: r.mode === 2 ? 1.1 : 1,
        at: vent,
      });
  }
  const distance = (p: Point) =>
    Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z);
  const near = pcs
    .filter((p) => p.powered)
    .sort((a, b) => distance(a.at) - distance(b.at))
    .slice(0, 8);
  const units = near.length ? meter(d).units : {};
  for (const p of near) {
    const speed =
      p.id === d.fleet.activeId && rpm > 0
        ? rpm
        : p.stage === "post"
          ? 1750
          : 1120 + Math.max(0, p.temperature - 40) * 18;
    const f = fan(
      speed,
      p.temperature,
      units[p.id]?.load ?? 0,
      ((d.fleet.byId[p.id].bay * 7) % 13) / 140,
    );
    const scale = 1 / Math.sqrt(Math.max(1, near.length / 2));
    layers.set("fan/" + p.id, {
      clip: "rotor",
      at: p.at,
      volume: f.rotor * scale,
      pitch: f.pitch,
    });
    layers.set("air/" + p.id, {
      clip: "airflow",
      at: p.at,
      volume: f.air * scale,
      pitch: f.pitch * 0.89,
    });
  }
  const track: Clip = pcs.some((p) => p.training)
    ? "training"
    : desktop
      ? "aurora"
      : "garage";
  return { layers, track };
}
