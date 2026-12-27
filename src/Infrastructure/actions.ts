import { toggle } from "../Workshop/system";
import type { Save } from "../Data/game";
import { current } from "../Fleet/model";
import { settle } from "../Companion/manager";
import { link, upgradePrice, type Device } from "./room";
export type Action = Device | "breaker" | "wan" | "cable" | "socket" | number;
export function manage(
  data: Save,
  action: Action,
  now: number,
  id = current(data),
) {
  const d = settle(data, now),
    r = d.rooms.garage;
  if (action === "breaker") {
    r.breaker = !r.breaker;
    r.trip = 0;
  } else if (action === "wan") r.wan = !r.wan;
  else if (action === "socket" || action === "cable") {
    if (!Object.hasOwn(d.fleet.byId, id)) return d;
    if (d.workshop)
      return settle(toggle(d, id, action === "socket" ? "power" : "lan"), now);
    if (action === "socket")
      r.outlets = r.outlets.includes(id)
        ? r.outlets.filter((x) => x !== id)
        : [...r.outlets, id];
    else if (r.cables.includes(id)) r.cables = r.cables.filter((x) => x !== id);
    else r.cables = link(r, id)?.cables ?? r.cables;
  } else if (typeof action === "number") {
    if (Number.isInteger(action) && action >= -1 && action <= r.cooling)
      r.mode = action;
  } else {
    const price = upgradePrice(r, action);
    if (!price || d.cash < price) return d;
    d.cash = (Math.round(d.cash * 100) - price * 100) / 100;
    if (r[action] < 2) r[action]++;
    else r.extensions = { ...r.extensions, [action]: r.extensions[action] + 1 };
  }
  return settle(d, now);
}
