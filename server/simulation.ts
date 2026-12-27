import { randomUUID } from "node:crypto";
import type { Vector3 } from "three";
import { initial, type Save } from "../src/Data/game";
import { choose, current, desks, profile, selected } from "../src/Fleet/model";
import { Terminals } from "../src/Fleet/runtime";
import { operate } from "../src/Fleet/actions";
import { change, settle } from "../src/Companion/manager";
import { manage } from "../src/Infrastructure/actions";
import { blocked } from "../src/Infrastructure/room";
import { act, reconcile } from "../src/Business/contracts";
import { install, remove, type PC } from "../src/Assembly/system";
import { checkout, collect, tick } from "../src/Shop/orders";
import { connect, power, prepare, switchPSU, check } from "../src/Power/diagnostic";
import { emptyLab, start } from "../src/AI/training";
import { install as outlet } from "../src/Workshop/outlets";
import { site } from "../src/Workshop/geometry";
import { cable } from "../src/Workshop/items";
import * as workshop from "../src/Workshop/system";
import { drop } from "../src/Environment/layout";
import type { Intent } from "../src/Online/protocol";
import { ensure } from "./validation";

type Clock = { post: number; elapsed: number; work: number; stage: string };
export type Timers = {
  updated?: number;
  paused?: boolean;
  menu?: boolean;
  bios?: boolean;
  room?: string;
  game?: number;
  delivery?: number;
  machines?: Record<string, Clock>;
};
export const cents = (n: number) => Math.round(100 * n);
export function checkMoney(n: number) {
  ensure(
    n >= 0 && Number.isSafeInteger(cents(n)) && cents(n) / 100 === n,
    422,
    "Số dư không hợp lệ",
  );
}
export function fresh(now: number): Save {
  return reconcile(
    settle(workshop.restoreWorkshop({ ...structuredClone(initial), runId: randomUUID() }), now),
  );
}
function withPC(d: Save, pc: PC): Save {
  ensure(pc !== d.pc, 422, "Kiểm tra nguồn, cổng kết nối và phần cứng");
  return { ...d, pc };
}
function apply(d: Save, a: Intent, now: number, player: Vector3): Save {
  const pc = d.pc,
    id = current(d),
    desk = selected(d),
    key = pc.boot.drive && pc.mounted[pc.boot.drive];
  const disk = pc.boot.stage === "ready" && key ? d.os.volumes[key] : undefined;
  const desktop = !!disk && disk.percent === 100;
  const changed = (result: Save, msg?: string) => {
    ensure(result !== d, 422, msg);
    return result;
  };
  switch (a.kind) {
    case "pulse":
      return d;
    case "reset":
      return fresh(now);
    case "buy":
      return changed(checkout(d, a.cart), "Kiểm tra giỏ hàng và số dư");
    case "collect":
      return changed(collect(d), "Chưa có đơn đã đến");
    case "lamp":
      return { ...d, lamp: !d.lamp };
    case "crate":
      return { ...d, open: !d.open };
    case "take":
      ensure(a.target === "shelf" || d.open);
      return { ...d, taken: { ...d.taken, [a.target]: !d.taken[a.target] } };
    case "fleet": {
      const result = operate(d, a.cmd, now);
      ensure(!result.error, 422, result.error);
      return result.data;
    }
    case "infrastructure": {
      const result = manage(d, a.action, now);
      ensure(
        JSON.stringify(result.rooms.garage) !== JSON.stringify(d.rooms.garage) ||
          result.cash !== d.cash,
        422,
        "Kiểm tra ngân sách, giới hạn và các đầu cắm",
      );
      return result;
    }
    case "lighting":
      ensure(desk);
      return {
        ...d,
        fleet: {
          ...d.fleet,
          byId: { ...d.fleet.byId, [id]: { ...desk, rgb: a.rgb, graphite: a.graphite } },
        },
      };
    case "outlet":
      return changed(outlet(d, a.slot), "Kiểm tra vị trí ổ điện và số dư");
    case "lift": {
      const lifted = changed(workshop.lift(d, a.id));
      return choose(lifted, a.id);
    }
    case "place": {
      const p = a.pose;
      ensure(!p || p.support < d.fleet.bays);
      return changed(
        workshop.place(d, a.id, p ? site(d, p.x, p.z, p.yaw, p.support) : undefined, player),
        "Chọn vị trí khác",
      );
    }
    case "unplug":
      return changed(workshop.disconnect(d, a.id));
    case "plug": {
      const w = d.workshop!.wires.find((w) => w.id === a.wire.id);
      ensure(w && Object.hasOwn(d.fleet.byId, a.wire.pc));
      const k = cable(w.sku)!.kind;
      return changed(
        workshop.connect(d, { ...w, ...a.wire }, k),
        "Kiểm tra độ dài, cổng và đường dây",
      );
    }
    case "cover":
      ensure(desk && pc.mounted.frame);
      return withPC(d, { ...pc, open: !pc.open });
    case "install":
      ensure(desk);
      return changed(install(d, a.part, a.slot), "Kiểm tra kho đồ và vị trí lắp");
    case "remove":
      ensure(desk);
      return changed(remove(d, a.slot));
    case "internal":
      return withPC(d, connect(pc, a.wire, a.wire));
    case "psu":
    case "power": {
      const issue = blocked(d.rooms.garage, id);
      ensure(!issue, 422, issue);
      return withPC(d, a.kind === "power" ? power(pc) : switchPSU(pc));
    }
    case "drive": {
      const v = withPC(d, prepare(pc, a.drive)),
        slot = pc.mounted[a.drive]!;
      return d.os.volumes[slot] ? { ...v, os: { ...d.os, preferred: slot } } : v;
    }
    case "restart":
      ensure(desktop);
      return withPC(d, power(power(pc)));
    case "bios":
      ensure(pc.boot.stage === "ready");
      return withPC(d, { ...pc, boot: { ...pc.boot, stage: "bios", drive: null } });
    case "os":
    case "desktop":
    case "lab": {
      ensure(key && pc.boot.psu && pc.boot.stage === "ready" && !check(pc).errors.length);
      let volume = disk;
      if (a.kind === "os") {
        ensure(!disk);
        volume = { theme: 0, percent: 0 };
      } else {
        ensure(disk && desktop);
        if (a.kind === "desktop")
          volume = { ...disk, theme: a.theme, glass: a.glass ?? disk.glass };
        else {
          let lab = disk.lab ?? emptyLab();
          const job = lab.job;
          if (a.action === "clear") {
            ensure(job);
            lab = { ...lab, job: undefined, set: lab.set >= 3 ? 0 : lab.set };
          } else if (a.action === "configure" || a.action === "start") {
            ensure(!job && a.set < 3);
            lab = { ...lab, model: a.model, set: a.set };
            if (a.action === "start") {
              lab = start(pc, lab);
              ensure(lab.job, 422, "Cấu hình chưa đủ để huấn luyện");
            }
          } else {
            ensure(job);
            lab = { ...lab, job: { ...job, paused: a.action === "pause" } };
          }
          volume = { ...disk, lab };
        }
      }
      return { ...d, os: { preferred: key, volumes: { ...d.os.volumes, [key]: volume } } };
    }
    case "ai": {
      ensure(desktop);
      const result = change(d, a.action, now, a.n, a.name);
      const ai = profile(result);
      ensure(ai, 422, "Kiểm tra tên AI và ổ cài đặt");
      if (a.action === "evolve") ensure(ai.gen !== profile(d)?.gen, 422, "AI chưa đủ điều kiện");
      if (a.action === "create") ensure(!profile(d));
      if (a.action === "run") ensure(ai.running, 422, "Kiểm tra tài nguyên máy và đường truyền");
      return result;
    }
    case "mail":
      ensure(desktop && d.business.mail.some((x) => x.id === a.id));
      return {
        ...d,
        business: {
          ...d.business,
          mail: d.business.mail.map((m) =>
            m.id === a.id ? { ...m, read: true, archive: a.archive ? !m.archive : m.archive } : m,
          ),
        },
      };
    case "contract":
      ensure(desktop);
      return changed(
        act(d, a.id, a.action, a.pc, a.model),
        "Kiểm tra hợp đồng, thời hạn và tài nguyên máy",
      );
  }
}

// Only the server clock generates credit. Use v23's capped catch-up for personal AI.
// POST, orders and interactive lab work only advance with an active garage connection.
export function simulate(
  state: Save,
  t: Timers,
  action: Intent,
  now: number,
  room: string,
  player: Vector3,
) {
  const delta = t.room === room ? Math.min(1500, Math.max(0, now - (t.updated ?? now))) : 0;
  const paused = !!t.paused && delta > 0;
  const ms = paused ? 0 : delta;
  let d = settle(state, now, paused);
  const delivery = (t.delivery ?? 0) + ms,
    game = (t.game ?? 0) + (t.menu ? 0 : ms);
  if (game >= 6000) d = { ...d, minutes: d.minutes + Math.floor(game / 6000) };
  for (let i = 1000; i <= delivery; i += 1000) d = tick(d, drop.distanceToPoint(player) < 0.43);
  const terminals = new Terminals();
  for (const x of desks(d)) {
    const c = t.machines?.[x.id],
      v = terminals.at(x.id),
      s = x.stored ?? d;
    v.stamp = now - ms;
    if (c?.stage === s.pc.boot.stage) {
      v.supply.seconds = c.post;
      v.os.elapsed = c.elapsed;
      v.os.work = c.work;
    }
    v.os.bios = !!t.bios && x.id === current(d);
  }
  d = reconcile(terminals.background(d, true, now));
  const next = apply(d, action, now, player);
  d = reconcile(settle(next, now));
  checkMoney(d.cash);
  if (action.kind === "reset") return { state: d, timers: {} };
  const machines: Record<string, Clock> = {};
  for (const x of desks(d)) {
    const v = terminals.at(x.id),
      s = x.stored ?? d;
    const stage = s.pc.boot.stage,
      reset = stage !== t.machines?.[x.id]?.stage;
    const restart =
      (action.kind === "lab" && x.id === current(d)) ||
      (action.kind === "contract" && action.action === "train" && action.pc === x.id);
    machines[x.id] = {
      stage,
      post: reset ? 0 : v.supply.seconds,
      elapsed: reset ? 0 : v.os.elapsed,
      work: reset || restart ? 0 : v.os.work,
    };
  }
  const flags = action.kind === "pulse" ? action : t;
  const timers: Timers = {
    machines,
    room,
    game: game % 6000,
    delivery: delivery % 1000,
    updated: now,
    paused: flags.paused,
    menu: flags.menu,
    bios: flags.bios,
  };
  return { state: d, timers };
}
