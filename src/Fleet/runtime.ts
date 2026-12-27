import { allocate } from "../Companion/compute";
import { Session, bootSystem } from "../OS/session";
import { PersonalManager, settle } from "../Companion/manager";
import { PowerController } from "../Power/controller";
import { post, power } from "../Power/diagnostic";
import { current, desks, replace } from "./model";
import type { Save } from "../Data/game";

function terminal() {
  return {
    os: new Session(),
    supply: new PowerController(),
    personal: new PersonalManager(),
    stamp: performance.now(),
    boot: "off",
  };
}
// Per-PC transient UI, installation and POST timers. The active workstation uses
// the frame clock for display. Other machines use the one-second garage timer.
// No economy, room tick or offline training runs on this path.
export class Terminals {
  private sessions = new Map<string, ReturnType<typeof terminal>>();
  at(id: string) {
    let found = this.sessions.get(id);
    if (!found) this.sessions.set(id, (found = terminal()));
    return found;
  }
  sync(d: Save) {
    for (const [id, t] of this.sessions) {
      const desk = d.fleet.byId[id];
      if (!desk) {
        this.sessions.delete(id);
        continue;
      }
      const stage = (desk.stored ?? d).pc.boot.stage;
      if (stage !== t.boot) {
        t.stamp = performance.now();
        if (stage === "off" || stage === "post") {
          t.os.reset();
          t.supply.seconds = 0;
        }
        t.boot = stage;
      }
    }
  }
  background(d: Save, menu: boolean, now = performance.now()) {
    let result = d;
    let plan: ReturnType<typeof allocate> | undefined;
    for (const x of desks(d)) {
      const { pc, os } = x.stored ?? d;
      if ((!menu && x.id === current(d)) || pc.boot.stage === "off") continue;
      const t = this.at(x.id),
        dt = Math.max(0, Math.min(1.5, (now - t.stamp) / 1000));
      t.stamp = now;
      if (pc.boot.stage === "post") {
        t.supply.seconds += dt;
        if (t.supply.seconds >= 3) {
          result = replace(result, x.id, { pc: bootSystem(post(pc), os) });
          t.os.revision++;
        }
      } else if (pc.boot.stage === "ready" && pc.boot.drive) {
        const key = pc.mounted[pc.boot.drive],
          disk = key && os.volumes[key];
        if (!disk || !key) continue;
        const updated = t.os.advance(
          pc,
          disk,
          d.rooms.garage.temperature,
          dt,
          disk.lab?.job?.contract
            ? (plan ??= allocate(d)).budgets[x.id].contractFactor
            : 1,
        );
        if (!updated) continue;
        const restart = disk.percent < 100 && updated.percent === 100;
        result = replace(result, x.id, {
          pc: restart ? power(power(pc)) : pc,
          os: { ...os, volumes: { ...os.volumes, [key]: updated } },
        });
        t.os.revision++;
      }
    }
    return result === d ? d : settle(result, d.rooms.garage.stamp);
  }
}
