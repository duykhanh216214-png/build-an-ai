import { extend, unplug, supplies } from "../Workshop/system";
import { cable } from "../Workshop/items";
import type { Save } from "../Data/game";
import {
  choose,
  current,
  desks,
  selected,
  profile,
  stateOf,
  replace,
  vacant,
  at,
  type Desk,
} from "./model";
import { settle, change } from "../Companion/manager";
import { compute } from "../Companion/compute";
import { roster } from "../Companion/storage";
import { blocked, link } from "../Infrastructure/room";
import { check, switchPSU, power } from "../Power/diagnostic";
import { part, slots } from "../Assembly/system";
import { rewire } from "../Power/ports";
import { type Items, total } from "../Shop/catalog";

export const bayCost = 35,
  machineCost = 65;
type Command =
  | { type: "create" | "copy"; name: string; frame?: string; bay?: number }
  | { type: "bay" | "power" | "run" | "pause" | "store" }
  | { type: "sell"; part: string }
  | { type: "rename"; name: string }
  | { type: "select" | "transfer" | "assign"; id: string }
  | { type: "move"; bay: number }
  | { type: "delete"; confirm: string };

export function quote(d: Save, copy: boolean, frame = "case") {
  const mounted = copy ? { ...d.pc.mounted } : { frame };
  const stock = { ...d.stock },
    missing: Items = {},
    used: Items = {};
  for (const id of Object.values(mounted))
    if (id) {
      const n = stock[id] ?? 0;
      const list = n ? used : missing;
      list[id] = (list[id] ?? 0) + 1;
      if (n === 1) delete stock[id];
      else if (n) stock[id] = n - 1;
    }
  const taken = new Set(desks(d).map((x) => x.bay));
  let bay = 0;
  while (taken.has(bay)) bay++;
  const extra = bay >= d.fleet.bays ? bayCost : 0;
  return {
    mounted,
    stock,
    missing,
    used,
    bay,
    extra,
    cost: machineCost + extra + total(missing),
  };
}
export const salePrice = (id: string) =>
  Math.floor((part(id)?.price ?? cable(id)?.price ?? 0) * 0.6);
export function operate(data: Save, cmd: Command, now = Date.now()) {
  let d = settle(data, now);
  const r = d.rooms.garage,
    f = d.fleet,
    x = selected(d),
    id = current(d),
    a = profile(d);
  const fail = (error: string) => ({ data: d, error });
  const done = (v: Save) => ({ data: settle(v, now), error: "" });
  const update = (patch: Partial<Desk>) => ({
    ...f.byId,
    [id]: { ...f.byId[id], ...patch },
  });
  const pay = (cost: number) => (Math.round(d.cash * 100) - cost * 100) / 100;
  if (cmd.type === "sell") {
    const stock = { ...d.stock },
      n = stock[cmd.part] ?? 0;
    if (!n || (!part(cmd.part) && !cable(cmd.part)))
      return fail("Không còn hàng trong kho");
    if (n === 1) delete stock[cmd.part];
    else stock[cmd.part] = n - 1;
    return done(supplies({ ...d, stock, cash: pay(-salePrice(cmd.part)) }));
  }
  if (cmd.type === "bay") {
    if (d.cash < bayCost) return fail("Không đủ tiền mở vị trí");
    const expanded = extend({
      ...d,
      cash: pay(bayCost),
      fleet: { ...f, bays: f.bays + 1 },
    });
    return expanded ? done(expanded) : fail("Vướng PC hoặc đường dây");
  }
  if ("name" in cmd) {
    const name = cmd.name.trim();
    if (!name || name.length > 32) return fail("Tên máy cần từ 1 đến 32 ký tự");
    if (
      desks(d).some(
        (x) =>
          (cmd.type !== "rename" || x.id !== id) &&
          x.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return fail("Tên máy đã được sử dụng");
    if (cmd.type === "rename")
      return x
        ? done({ ...d, fleet: { ...f, byId: update({ name }) } })
        : fail("Chưa chọn máy");
    const copy = cmd.type === "copy";
    const q = quote(d, copy, cmd.frame);
    if (part(q.mounted.frame)?.type !== "Case")
      return fail("Cần có case để tạo máy");
    if (q.cost > d.cash) return fail("Không đủ tiền để mua cấu hình này");
    const bay = cmd.bay ?? q.bay;
    if (
      !Number.isSafeInteger(bay) ||
      bay < 0 ||
      bay >= f.bays + Number(!!q.extra) ||
      at(d, bay)
    )
      return fail("Vị trí không còn trống");
    const key = "pc-" + f.next;
    const stored = vacant();
    stored.pc = copy
      ? rewire({ ...d.pc, mounted: q.mounted, open: false }, d.pc.boot.wires)
      : { ...stored.pc, mounted: q.mounted };
    const desk: Desk = {
      id: key,
      name,
      bay,
      stored,
      graphite: copy ? (x?.graphite ?? true) : true,
      rgb: copy ? (x?.rgb ?? 5) : f.next % 5,
    };
    if (!d.workshop) {
      r.outlets = [...r.outlets, key];
      r.cables = link(r, key)?.cables ?? r.cables;
    }
    const next = extend(
      choose(
        {
          ...d,
          cash: pay(q.cost),
          stock: q.stock,
          fleet: {
            ...f,
            next: f.next + 1,
            bays: Math.max(f.bays, bay + 1),
            byId: { ...f.byId, [key]: desk },
          },
        },
        key,
      ),
      key,
    );
    return next ? done(next) : fail("Vướng PC hoặc đường dây");
  }
  if (cmd.type === "select")
    return stateOf(d, cmd.id)
      ? done(choose(d, cmd.id))
      : fail("Không tìm thấy máy");
  if (!x) return fail("Hãy tạo PC trước");
  if (cmd.type === "move") {
    if (d.workshop) return fail("Dùng Cầm PC trong Bố trí");
    if (!Number.isSafeInteger(cmd.bay) || cmd.bay < 0 || cmd.bay >= f.bays)
      return fail("Vị trí không hợp lệ");
    const other = at(d, cmd.bay),
      byId = update({ bay: cmd.bay });
    if (other) byId[other.id] = { ...other, bay: x.bay };
    return done({ ...d, fleet: { ...f, byId } });
  }
  if (cmd.type === "power") {
    const on = d.pc.boot.stage !== "off";
    if (!on) {
      const issue = blocked(r, id) || check(d.pc).faults[0];
      if (issue) return fail(issue);
    }
    const pc = on
      ? switchPSU(d.pc)
      : power(d.pc.boot.psu ? d.pc : switchPSU(d.pc));
    return done({ ...d, pc });
  }
  if (cmd.type === "run") {
    if (!a) return fail("Tạo AI trên Aurora OS hoặc chuyển AI từ máy khác");
    const reason = compute(d, a).error;
    return reason ? fail(reason) : done(change(d, "run", now));
  }
  if (cmd.type === "assign") {
    if (a || !Object.hasOwn(f.library, cmd.id))
      return fail("Kiểm tra AI và vị trí trống");
    const library = { ...f.library },
      ai = roster(library[cmd.id]);
    delete library[cmd.id];
    return done({ ...d, ai, fleet: { ...f, library } });
  }
  if (cmd.type === "delete") {
    if (cmd.confirm !== id) return fail("Cần xác nhận đúng máy");
    if (d.workshop) {
      d = unplug(d, id);
      const places = { ...d.workshop!.places };
      delete places[id];
      d = { ...d, workshop: { ...d.workshop!, places } };
    }
    const stock = { ...d.stock },
      library = { ...f.library };
    for (const k of slots) {
      const item = d.pc.mounted[k];
      if (item) stock[item] = (stock[item] ?? 0) + 1;
    }
    if (a) library[a.id] = { ...a, running: false, rate: 0, carry: 0 };
    r.cables = r.cables.filter((k) => k !== id);
    r.outlets = r.outlets.filter((k) => k !== id);
    const byId = { ...f.byId };
    delete byId[id];
    d = {
      ...d,
      ...vacant(),
      stock,
      fleet: { ...f, activeId: "", byId, library },
    };
    return done(choose(d, Object.keys(byId)[0] ?? ""));
  }
  if (!a) return fail("Máy chưa có AI");
  if (cmd.type === "pause")
    return done({
      ...d,
      ai: roster({ ...a, running: false, rate: 0, carry: 0 }),
    });
  if (a.running) return fail("Dừng AI trước khi di chuyển");
  if (cmd.type === "store")
    return done({
      ...d,
      ai: roster(),
      fleet: { ...f, library: { ...f.library, [a.id]: a } },
    });
  if (cmd.type === "transfer") {
    const dest = stateOf(d, cmd.id);
    if (!dest || profile(dest)) return fail("Chọn máy chưa có AI");
    return done(replace({ ...d, ai: roster() }, cmd.id, { ai: roster(a) }));
  }
  return fail("Thao tác không hợp lệ");
}
