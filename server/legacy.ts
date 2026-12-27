import { createHash } from "node:crypto";
import { initial, restoreSave, type Save } from "../src/Data/game";
import { qualifies, terms, tier, task } from "../src/Business/contracts";
import { desks, profile } from "../src/Fleet/model";
import { total } from "../src/Shop/catalog";
import { restoreWorkshop } from "../src/Workshop/system";
import { checkMoney } from "./simulation";
import { ensure, Fault } from "./validation";

export function canonical(value: unknown) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
}
export const digest = (value: unknown) =>
  createHash("sha256").update(canonical(value)).digest("hex");
const equal = (a: unknown, b: unknown) => canonical(a) === canonical(b);
const safe = (n: number) => Number.isSafeInteger(n) && n >= 0;
const record = (value: unknown) => !!value && typeof value === "object" && !Array.isArray(value);
// Limit nesting before any canonicalization and reject keys that could shadow
// the prototype on copies made by old gameplay code.
function validateTree(value: unknown, depth = 0) {
  ensure(depth <= 24);
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      ensure(key !== "__proto__" && key !== "constructor" && key !== "prototype");
      validateTree(nested, depth + 1);
    }
  }
  if (typeof value === "number") ensure(Number.isFinite(value));
}
function validateDeals(d: Save) {
  let rep = 0;
  const b = d.business;
  for (const c of b.deals) {
    ensure(
      safe(c.id) &&
        c.id > 0 &&
        ["hub", "mail"].includes(c.source) &&
        typeof c.rare === "boolean" &&
        safe(c.difficulty) &&
        c.difficulty <= tier(b.rep) &&
        safe(c.due) &&
        safe(c.price) &&
        (!c.rare || (c.source === "mail" && c.difficulty >= 2)),
    );
    const get = (t: number, n: number) =>
      terms(c.kind, c.difficulty, c.customer, c.source, c.rare, t, n);
    const { min, accuracy, loss, duration, rep: bonus } = get(c.difficulty, 0);
    ensure(
      min === c.min &&
        accuracy === c.accuracy &&
        loss === c.loss &&
        duration === c.duration &&
        bonus === c.rep,
    );
    let price = false;
    for (let t = c.difficulty; t <= (c.rare ? c.difficulty : tier(b.rep)); t++) {
      if (c.price < get(t, 0).price || c.price > get(t, 99).price) continue;
      for (let n = 0; n < 100; n++)
        if (get(t, n).price === c.price) {
          price = true;
          break;
        }
    }
    ensure(price);
    if (c.status === "completed") {
      ensure(
        c.result && c.finished !== undefined && c.finished < c.due && c.result.contract === c.id,
      );
      const stars =
        3 +
        Number(c.result.accuracy >= c.accuracy + 0.035) +
        Number(c.due - c.finished >= c.duration / 2);
      ensure(c.stars === stars && c.paid === Math.round(c.price * (1 + 0.05 * (stars - 3))));
      rep += c.rep + stars - 3;
    } else ensure(c.paid === undefined && c.stars === undefined);
    if (c.status === "ready") ensure(qualifies(c));
    if (c.status === "running") ensure(task(d, c));
  }
  ensure(
    b.rep === rep &&
      b.mail.every(
        (m) => safe(m.id) && typeof m.read === "boolean" && typeof m.archive === "boolean",
      ) &&
      new Set(b.mail.map((m) => m.id)).size === b.mail.length,
  );
}
// The old save format is unsigned. Passing structural checks never grants assets.
// A separate operator verifies provenance and approves the exact archive digest.
export function validateLegacy(input: unknown): Save {
  try {
    validateTree(input);
    const raw = structuredClone(input) as Save;
    ensure(
      record(raw) && record(raw.stock) && record(raw.fleet?.byId) && record(raw.fleet?.library),
    );
    ensure(Array.isArray(raw.orders) && raw.orders.every((o) => record(o.items)));
    ensure(
      typeof raw.taken === "object" &&
        Object.keys(raw.taken).every((k) => k === "shelf" || k === "crate"),
    );
    ensure(
      raw &&
        typeof raw === "object" &&
        Object.keys(raw).every(
          (k) => Object.hasOwn(initial, k) || k === "workshop" || k === "runId",
        ),
    );
    ensure(
      raw.fleet &&
        safe(raw.fleet.bays) &&
        raw.fleet.bays <= 2048 &&
        Object.keys(raw.fleet.byId).length <= 512,
    );
    ensure(desks(raw).every((x) => safe(x.bay) && x.bay < raw.fleet.bays));
    ensure(
      raw.business.deals.length <= 10000 &&
        raw.business.mail.length <= 20000 &&
        (!raw.workshop || raw.workshop.wires.length <= 4096),
    );
    if (raw.workshop) {
      ensure(
        record(raw.workshop.places) &&
          Object.values(raw.workshop.places).every(
            (p) =>
              ["placed", "held"].includes(p.state) &&
              Object.keys(p).every((k) => ["state", "x", "y", "z", "yaw", "support"].includes(k)),
          ),
      );
      ensure(
        raw.workshop.wires.every((w) =>
          Object.keys(w).every((k) =>
            ["id", "sku", "pc", "port", "via", "length", "connected"].includes(k),
          ),
        ),
      );
    }
    ensure(
      raw.workshop?.wires.every((w) => w.via.length <= 48 && typeof w.connected === "boolean") ??
        true,
    );
    ensure(
      raw.orders.every(
        (o) => o.paid > 0 && o.paid === total(o.items) && (!o.received || o.seconds === 0),
      ),
    );
    ensure(Object.values(raw.stock).every((n) => n! <= 1000000));
    ensure(raw.runId === undefined || typeof raw.runId === "string");
    checkMoney(raw.cash);
    const d = restoreSave(structuredClone(raw));
    ensure(d);
    // v23 recomputes rates on load, and a PC carried during save is put back safely.
    for (const x of desks(raw)) {
      const a = profile(x.stored ?? raw);
      if (a) a.rate = 0;
      if (raw.workshop?.places[x.id]?.state === "held") raw.workshop.places[x.id].state = "placed";
    }
    for (const a of Object.values(raw.fleet.library)) a.rate = 0;
    ensure(equal(raw, d));
    validateDeals(d);
    return d.workshop ? d : restoreWorkshop(d);
  } catch {
    throw new Fault(
      422,
      "Save v23 không khớp dữ liệu linh kiện, tiền hoặc tiến trình. Bản gốc vẫn được giữ.",
    );
  }
}
