import { meter, protect, step, thermalFactor } from "../Infrastructure/room";
import type { Save } from "../Data/game";
import type { Game } from "../Core/Game";
import { current, desks, profile } from "../Fleet/model";
import { createAI, roster } from "./storage";
import { balance, generations } from "./config";
import { cycles, type PersonalAI } from "./statistics";
import { compute, allocate } from "./compute";
import { advance, rate } from "./training";
import { evolve, ready } from "./generation";

export const primary = profile;
function put(d: Save, a: PersonalAI): Save {
  return { ...d, ai: roster(a) };
}

// All machines advance against ONE room clock. Each AI retains its own sub-second
// credit; switching the displayed machine cannot create or discard a paid tick.
export function settle(d: Save, now: number, freeze = false): Save {
  const r = { ...d.rooms.garage },
    last = r.stamp || primary(d)?.stamp || now;
  const diff = freeze
    ? 0
    : Math.min(balance.offlineSeconds * 1000, Math.max(0, now - last));
  const previous = r.carry;
  const ms = diff + previous,
    n = Math.floor(ms / 1000);
  r.stamp = Math.max(last, now);
  r.carry = ms % 1000;
  const next = { ...d, rooms: { ...d.rooms, garage: r } };
  let plan = allocate(next),
    m = meter(next, plan.running);
  function check() {
    if (protect(next, m)) {
      plan = allocate(next);
      m = meter(next, plan.running);
    }
  }
  check();
  const temps = desks(next).map((x) => ({
    id: x.id,
    value:
      x.temperature ??
      profile(x.stored ?? next)?.temperature ??
      ((x.stored ?? next).pc.boot.stage === "off"
        ? r.temperature
        : balance.ambient),
  }));
  const workers = desks(next).flatMap((x, i) => {
    const old = profile(x.stored ?? next);
    if (!old) return [];
    const a = { ...old, points: [...old.points], stamp: r.stamp };
    if (!plan.running.has(x.id)) a.carry = 0;
    a.temperature = temps[i].value;
    return [{ id: x.id, old, a, sensor: temps[i] }];
  });
  function accrue(dt: number, stepTime: boolean) {
    const thermal = thermalFactor(r.temperature);
    if (stepTime)
      for (const sensor of temps) {
        const unit = m.units[sensor.id];
        if (!plan.budgets[sensor.id].active) {
          const target = r.temperature + (unit.dc ? 10 + unit.dc * 0.06 : 0);
          sensor.value += (target - sensor.value) * balance.coolStep;
        }
      }
    for (const { a, id, sensor } of workers) {
      const rig = plan.budgets[id];
      if (!rig.active) {
        a.carry = 0;
        a.temperature = sensor.value;
        a.rate = 0;
      } else {
        a.carry += dt;
        if (a.carry >= 1000) {
          rig.factor = rig.net.factor * thermal;
          advance(a, rig, 1);
          sensor.value = a.temperature;
          a.carry -= 1000;
        }
      }
    }
  }
  let remaining = diff;
  for (let i = 0; i < n; i++) {
    const dt = i === 0 ? 1000 - previous : 1000;
    accrue(dt, true);
    remaining -= dt;
    step(r, m, m.running);
    if (r.thermal && m.running) check();
  }
  accrue(remaining, false);
  let credit = 0;
  // Batch state replacement so this path stays linear for large fleets.
  const byId = { ...next.fleet.byId };
  for (const { id, a, old } of workers) {
    const rig = plan.budgets[id];
    rig.factor = rig.net.factor * thermalFactor(r.temperature);
    a.rate = rate(a, rig);
    credit += a.earned - old.earned;
    const ai = roster(a);
    if (id === current(next)) next.ai = ai;
    else byId[id] = { ...byId[id], stored: { ...byId[id].stored!, ai } };
  }
  if (n || workers.length) {
    for (const { id, value } of temps)
      if (n || plan.running.has(id))
        byId[id] = { ...byId[id], temperature: value };
    next.fleet = { ...next.fleet, byId };
  }
  next.cash = (Math.round(d.cash * 100) + credit) / 100;
  return next;
}
type Action = "create" | "run" | "pause" | "evolve" | "select";
export function change(
  data: Save,
  action: Action,
  now: number,
  n = 0,
  name = "",
): Save {
  const d = settle(data, now),
    old = primary(d);
  const { boot, mounted } = d.pc;
  const id = boot.drive && mounted[boot.drive];
  if (boot.stage !== "ready" || !id || d.os.volumes[id]?.percent !== 100)
    return d;
  if (!old)
    return action === "create" && name.trim() && [0, 1, 2].includes(n)
      ? put(
          { ...d, fleet: { ...d.fleet, nextAI: d.fleet.nextAI + 1 } },
          {
            ...createAI(name, n, now),
            id: d.fleet.nextAI === 1 ? "main" : "ai-" + d.fleet.nextAI,
          },
        )
      : d;
  let a = { ...old };
  if (action === "evolve") a = evolve(a);
  if (
    action === "select" &&
    Number.isInteger(n) &&
    n >= 0 &&
    n <= a.gen &&
    n !== a.program
  ) {
    a.program = n;
    a.running = false;
  }
  if (action === "run" && !compute(d, a).error) a.running = true;
  if (action === "pause") a.running = false;
  if (!a.running) a.carry = 0;
  a.rate = rate(a, compute(d, a));
  return settle(put(d, a), now);
}
export class PersonalManager {
  tab = 0;

  draft = "";
  icon = 0;
  article = 0;
  message = "";
  until = 0;
  flash(g: Game, msg: string) {
    this.message = msg;
    this.until = Date.now() + 4000;
    g.notify(msg);
  }
  action(g: Game, action: Action, n = 0) {
    const old = primary(g.data);
    const notify=()=>{
    const a = primary(g.data);
    if (!a) {
      this.flash(g, "Hãy nhập tên AI");
    } else if (!old) {
      this.tab = 0;
      this.flash(g, "Đã tạo " + a.name + " · Gen 0");
    } else if (old.gen !== a.gen) {
      this.flash(g, "Đã mở Gen " + a.gen + " · " + generations[a.gen].name);
    } else if (action === "run")
      this.flash(
        g,
        compute(g.data, a).error ||
          "Đang huấn luyện " + generations[a.program].name,
      );
    else if (action === "pause") this.flash(g, "Đã tạm dừng AI");
    else this.message = "";
    g.os.revision++;
    g.refresh();
    }
    if(g.online){
      void g.submit({kind:"ai",action,n:action==="create"?this.icon:n,name:this.draft},notify,msg=>this.flash(g,msg))
      return
    }
    g.data = change(
      g.data,
      action,
      Date.now(),
      action === "create" ? this.icon : n,
      this.draft,
    );
    notify()
  }
  tick(g: Game, freeze = false) {
    const old = primary(g.data),
      now = Date.now();
    if (this.message && now >= this.until) {
      this.message = "";
      g.os.revision++;
    }
    g.data = settle(g.data, now, freeze);
    if (!old) {
      g.refresh();
      return;
    }
    const a = primary(g.data)!;
    if (!ready(old) && ready(a))
      this.flash(g, "Gen " + (a.gen + 1) + " đã sẵn sàng · EVOLVE");
    else if (cycles(a) > cycles(old))
      this.flash(
        g,
        "Hoàn thành chu kỳ " + cycles(a) + " · " + generations[a.program].name,
      );
    g.os.revision++;
    g.refresh();
  }
}
