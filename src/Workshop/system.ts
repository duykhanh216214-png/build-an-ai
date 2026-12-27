import { mounts } from "./outlets";
import type { Save } from "../Data/game";
import { portCount } from "../Infrastructure/room";
import { cable, type Kind, leads } from "./items";
import {
  targets,
  home,
  route,
  lengthOf,
  obstruction,
  outlet,
  locationError,
  type Point,
  type Pose,
  type Workshop,
  type Wire,
} from "./geometry";
import type { Vector3 } from "three";

export const live = (d: Save, id: string, k: Kind) =>
  d.workshop?.wires.find(
    (w) => w.connected && w.pc === id && cable(w.sku)?.kind === k,
  );
export function sync(d: Save): Save {
  const r = d.rooms.garage;
  const ids = (k: Kind) =>
    d
      .workshop!.wires.filter((w) => w.connected && cable(w.sku)!.kind === k)
      .map((w) => w.pc);
  return {
    ...d,
    rooms: { garage: { ...r, cables: ids("lan"), outlets: ids("power") } },
  };
}
const validVia = (via: Point[]) =>
  Array.isArray(via) &&
  via.length <= 48 &&
  via.every(
    (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite),
  );
export function inspect(d: Save, w: Wire) {
  const spec = cable(w.sku),
    ws = d.workshop!,
    p = ws.places[w.pc];
  if (
    !spec ||
    !Object.hasOwn(ws.places, w.pc) ||
    !p ||
    p.state === "held" ||
    !validVia(w.via) ||
    !Number.isInteger(w.port) ||
    !targets(d, spec.kind).includes(w.port)
  )
    return { error: "Sai cổng", length: 0 };
  const k = spec.kind,
    used = ws.wires.filter(
      (a) => a.connected && a.id !== w.id && cable(a.sku)?.kind === k,
    );
  const path = route(p, k, w.via, outlet(w.port, k)),
    length = lengthOf(path);
  const error = used.some((a) => a.pc === w.pc || a.port === w.port)
    ? "Cổng đang dùng"
    : k === "lan" && used.length >= portCount(d.rooms.garage)
      ? "Hết cổng Ethernet · nâng cấp Switch"
      : length > spec.length
        ? "Dây quá ngắn"
        : obstruction(d, path);
  return { error, length };
}
export function connect(d: Save, wire: Wire, kind: Kind) {
  const ws = d.workshop!,
    spec = cable(wire.sku),
    old = ws.wires.find((w) => w.id === wire.id);
  if (
    !old ||
    !spec ||
    spec.kind !== kind ||
    old.sku !== wire.sku ||
    (old.connected && old.pc !== wire.pc)
  )
    return d;
  const { error, length } = inspect(d, wire);
  if (error) return d;
  const stock = { ...d.stock };
  if (!old.connected) {
    const n = stock[wire.sku] ?? 0;
    if (!n) return d;
    if (n === 1) delete stock[wire.sku];
    else stock[wire.sku] = n - 1;
  }
  return sync({
    ...d,
    stock,
    workshop: {
      ...ws,
      wires: ws.wires.map((w) =>
        w !== old ? w : { ...wire, connected: true, length },
      ),
    },
  });
}
export function disconnect(d: Save, id: number, remember = false): Save {
  const ws = d.workshop!,
    w = ws.wires.find((x) => x.id === id && x.connected);
  if (!w) return d;
  const stock = { ...d.stock, [w.sku]: (d.stock[w.sku] ?? 0) + 1 };
  const wires = ws.wires.map((x) =>
    x !== w
      ? x
      : {
          ...w,
          connected: false,
          ...(remember ? {} : { pc: "", via: [], port: -1, length: 0 }),
        },
  );
  return sync({ ...d, stock, workshop: { ...ws, wires } });
}
export function unplug(d: Save, id: string) {
  for (const w of d.workshop!.wires)
    if (w.pc === id && w.connected) d = disconnect(d, w.id);
  const ws = d.workshop!;
  return {
    ...d,
    workshop: {
      ...ws,
      wires: ws.wires.map((w) =>
        w.pc === id ? { ...w, pc: "", port: -1, via: [], length: 0 } : w,
      ),
    },
  };
}
export function toggle(d: Save, id: string, kind: Kind) {
  const w = live(d, id, kind);
  if (w) return disconnect(d, w.id, true);
  const prev = d.workshop!.wires.find(
    (a) => !a.connected && a.pc === id && cable(a.sku)?.kind === kind,
  );
  return prev ? connect(d, prev, kind) : d;
}
function put(d: Save, id: string, p: Pose) {
  const ws = d.workshop!;
  return { ...d, workshop: { ...ws, places: { ...ws.places, [id]: p } } };
}
export function lift(d: Save, id: string) {
  const p = d.workshop!.places[id];
  if (!p || Object.values(d.workshop!.places).some((q) => q.state === "held"))
    return d;
  const next = unplug(d, id);
  return put(next, id, { ...p, state: "held" });
}
export function place(d: Save, id: string, p?: Pose, player?: Vector3) {
  const old = d.workshop!.places[id];
  if (old?.state !== "held" || (p && locationError(d, id, p, player))) return d;
  return put(d, id, { ...(p ?? old), state: "placed" });
}
export function supplies(d: Save) {
  if (!d.workshop) return d;
  const ws = { ...d.workshop, wires: [...d.workshop.wires] };
  for (const l of leads) {
    const free = ws.wires.filter((w) => !w.connected && w.sku === l.id),
      n = d.stock[l.id] ?? 0;
    if (n > 10000) continue;
    for (let i = free.length; i < n; i++)
      ws.wires.push({
        id: ws.next++,
        sku: l.id,
        pc: "",
        port: -1,
        via: [],
        length: 0,
        connected: false,
      });
    for (const x of free.slice(n)) ws.wires.splice(ws.wires.indexOf(x), 1);
  }
  return { ...d, workshop: ws };
}
export function restoreWorkshop(data: Save): Save {
  const raw = data.workshop,
    ws: Workshop = {
      places: {},
      next: Number.isSafeInteger(raw?.next) && raw!.next > 0 ? raw!.next : 1,
      wires: [],
    };
  if (Array.isArray(raw?.extra))
    ws.extra = Array.from(
      new Set(raw.extra.filter((id) => mounts.some((m) => m.id === id))),
    );
  const d = { ...data, stock: { ...data.stock }, workshop: ws };
  const desks = Object.values(d.fleet.byId);
  for (const x of desks) ws.places[x.id] = home(x.bay);
  if (!raw) {
    for (const x of desks)
      for (const kind of ["power", "lan"] as const) {
        if (
          !(
            kind === "lan" ? d.rooms.garage.cables : d.rooms.garage.outlets
          ).includes(x.id)
        )
          continue;
        const w = {
          id: ws.next++,
          sku: kind === "lan" ? "lan2" : "ac2",
          pc: x.id,
          port: x.bay,
          via: [],
          connected: true,
          length: 0,
        };
        const check = inspect(d, w);
        if (!check.error) ws.wires.push({ ...w, length: check.length });
      }
  } else {
    // Validate simultaneous placements as a set, including swapped shelf positions.
    const fallback = { ...ws.places };
    for (const x of desks) {
      const p = raw.places?.[x.id];
      if (p && [p.x, p.y, p.z, p.yaw, p.support].every(Number.isFinite))
        ws.places[x.id] = { ...p, state: "placed" };
    }
    // Keep undamaged placements. A restored home may displace another PC.
    for (let pass = 0; pass < desks.length; pass++) {
      let changed = false;
      for (const { id } of desks) {
        if (
          ws.places[id] !== fallback[id] &&
          locationError(d, id, ws.places[id])
        ) {
          ws.places[id] = fallback[id];
          changed = true;
        }
      }
      if (!changed) break;
    }
    const seen = new Set<number>();
    if (Array.isArray(raw.wires))
      for (const w of raw.wires) {
        if (
          !w ||
          !Number.isSafeInteger(w.id) ||
          w.id < 1 ||
          seen.has(w.id) ||
          !cable(w.sku)
        )
          continue;
        seen.add(w.id);
        ws.next = Math.max(ws.next, w.id + 1);
        const check = inspect(d, w);
        if (w.connected === true && !check.error)
          ws.wires.push({ ...w, length: check.length });
        else {
          if (w.connected === true) d.stock[w.sku] = (d.stock[w.sku] ?? 0) + 1;
          ws.wires.push({
            id: w.id,
            sku: w.sku,
            connected: false,
            pc: check.error ? "" : w.pc,
            via: check.error ? [] : w.via,
            port: check.error ? -1 : w.port,
            length: check.error ? 0 : check.length,
          });
        }
      }
  }
  return supplies(sync(d));
}
export function extend(d: Save, id?: string): Save | undefined {
  const ws = d.workshop;
  if (!ws) return d;
  const next = id ? put(d, id, home(d.fleet.byId[id].bay)) : d;
  const places = next.workshop!.places;
  if (Object.keys(places).some((key) => locationError(next, key, places[key])))
    return;
  if (ws.wires.some((w) => w.connected && inspect(next, w).error)) return;
  return next;
}
