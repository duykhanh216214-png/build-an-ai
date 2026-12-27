import type { Save } from "../Data/game";
import { ready } from "../Shop/orders";
import { desks, profile, type State } from "../Fleet/model";
import { epochs } from "../AI/training";

// Public hardware activity has no access to a visitor's or owner's desktop.
export function activity(state: State) {
  const { stage, drive } = state.pc.boot;
  const key = drive && state.pc.mounted[drive];
  const volume = key && state.os.volumes[key];
  const job = volume && volume.lab?.job;
  const ready = stage === "ready";
  return {
    stage,
    online: ready && !!profile(state)?.rate,
    aurora: ready && volume ? volume.percent : null,
    progress:
      ready && job && job.scores.length < epochs
        ? Math.floor((100 * job.scores.length) / epochs)
        : null,
    paused: !!job && job.paused,
  };
}
export type Activity = ReturnType<typeof activity>;
export function status(a: Activity) {
  if (a.stage === "off") return "Đã tắt";
  if (a.stage === "post") return "Đang POST";
  if (a.stage === "fault") return "Lỗi POST";
  if (a.stage === "bios") return "BIOS";
  if (a.aurora !== null && a.aurora < 100) return "Cài Aurora OS · " + Math.floor(a.aurora) + "%";
  if (a.progress !== null) return (a.paused ? "Tạm dừng" : "AI Lab") + " · " + a.progress + "%";
  return a.online ? "AI Core đang chạy" : a.aurora === 100 ? "Aurora OS" : "Chờ cài đặt";
}

// Public render projection. Never send the owner's disk, AI, order lines, ledger or inventory.
export function view(d: Save) {
  const { fleet, pc, open, taken, lamp, workshop } = d;
  const {
    grid,
    router,
    hub,
    plan,
    cooling,
    mode,
    breaker,
    cables,
    outlets,
    wan,
    thermal,
    extensions,
  } = d.rooms.garage;
  return {
    open,
    taken,
    lamp,
    pc,
    activity: Object.fromEntries(desks(d).map((x) => [x.id, activity(x.stored ?? d)])),
    delivered: d.orders.some(ready),
    room: {
      grid,
      router,
      hub,
      plan,
      cooling,
      mode,
      breaker,
      cables,
      outlets,
      wan,
      thermal,
      extensions,
    },
    workshop: {
      places: workshop!.places,
      wires: workshop!.wires.filter((x) => x.connected),
      extra: workshop!.extra,
    },
    activeId: fleet.activeId,
    bays: fleet.bays,
    desks: desks(d).map(({ id, bay, name, graphite, rgb, stored }) => ({
      id,
      bay,
      name,
      graphite,
      rgb,
      pc: stored?.pc,
    })),
  };
}
