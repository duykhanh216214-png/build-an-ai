import { freshBusiness, restoreBusiness } from "../Business/contracts";
import { fresh, restore } from "../Infrastructure/room";
import { firstFleet, vacant, restoreFleet, cleanState } from "../Fleet/model";
import { startingCash } from "../Economy/wallet";
import type { Workshop } from "../Workshop/geometry";
import { restoreWorkshop } from "../Workshop/system";
import { goods as catalog, type Items } from "../Shop/catalog";
import { transit, type Order } from "../Shop/orders";
export const initial = {
  business: freshBusiness(),
  rooms: { garage: fresh() },
  ...vacant(),
  fleet: firstFleet(),
  cash: startingCash,
  minutes: 480,
  lamp: false,
  open: false,
  taken: { shelf: false, crate: false },
  orders: [] as Order[],
  stock: {} as Items,
};
export type Save = typeof initial & { runId?: string; workshop?: Workshop };
const key = "build-an-ai.garage.v2";
function validItems(items: Items) {
  return (
    items &&
    typeof items === "object" &&
    Object.entries(items).every(
      ([id, n]) => catalog.some((p) => p.id === id) && Number.isSafeInteger(n) && n! > 0,
    )
  );
}
export function load(): Save {
  if (import.meta.env?.PROD && import.meta.env.MODE !== "legacy-test")
    throw Error("Cloud session required");
  try {
    return restoreSave(JSON.parse(localStorage.getItem(key) ?? "null")) ?? initial;
  } catch {
    return initial;
  }
}
export function restoreSave(input: unknown): Save | undefined {
  try {
    const d = input as Save;
    if (
      d &&
      Number.isFinite(d.cash) &&
      Number.isSafeInteger(Math.round(d.cash * 100)) &&
      d.cash >= 0 &&
      Number.isSafeInteger(d.minutes) &&
      d.minutes >= 480 &&
      typeof d.lamp === "boolean" &&
      typeof d.open === "boolean" &&
      typeof d.taken.shelf === "boolean" &&
      typeof d.taken.crate === "boolean" &&
      validItems(d.stock) &&
      Array.isArray(d.orders) &&
      d.orders.every(
        (o, i) =>
          o.id === i + 1 &&
          Number.isInteger(o.seconds) &&
          o.seconds >= 0 &&
          o.seconds <= transit &&
          typeof o.received === "boolean" &&
          Number.isSafeInteger(o.paid) &&
          validItems(o.items),
      )
    ) {
      const migrated = restoreFleet({ ...d, ...cleanState(d) });
      const garage = restore(d.rooms?.garage, Object.keys(migrated.fleet.byId));
      const result = {
        ...migrated,
        business: restoreBusiness(d.business),
        rooms: { garage },
      };
      return d.workshop ? restoreWorkshop(result) : result;
    }
  } catch {}
  return undefined;
}
// Older v13/v14 saves have no runId. Reject stale pagehide saves after a reset.
function currentRun() {
  const raw = localStorage.getItem(key);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw)?.runId;
  } catch {
    return undefined;
  }
}
export function startOver(data: Save) {
  if (import.meta.env?.PROD && import.meta.env.MODE !== "legacy-test") return false;
  try {
    if (currentRun() !== data.runId) return false;
    const runId = crypto.randomUUID();
    localStorage.setItem(key, JSON.stringify({ ...initial, runId }));
    return true;
  } catch {
    return false;
  }
}
export function save(data: Save) {
  if (import.meta.env?.PROD && import.meta.env.MODE !== "legacy-test") return false;
  try {
    if (currentRun() !== data.runId) return false;
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
