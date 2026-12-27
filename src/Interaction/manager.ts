import { pickPC } from "../Workshop/editor";
import { pick } from "../Fleet/layout";
import { Box3, Camera, Ray, Vector3 } from "three";
import {
  layout,
  obstacles,
  drop,
  deskProps,
  towerBounds,
} from "../Environment/layout";
import type { Save } from "../Data/game";
export type Target = "desk" | "shelf" | "crate";
type Data = Save;
const targets = new Set<string>(["desk", "shelf", "crate"]);
const parts = Object.keys(layout).flatMap((id, i) => {
  const target = targets.has(id) ? (id as Target) : null;
  const bounds = obstacles[i];
  if (id !== "desk") return [{ target, bounds }];
  // The workspace, monitor and lamp have separate sight lines.
  return [bounds, ...deskProps, towerBounds].map((bounds) => ({
    target,
    bounds,
  }));
});
const service = new Box3(
  new Vector3(3.53, 1.39, 1.87),
  new Vector3(4, 2.56, 3.25),
);
export class InteractionManager {
  bay = -1;
  active: "machine" | "service" | Target | "delivery" | null = null;
  private ray = new Ray();
  private hit = new Vector3();
  scan(
    camera: Camera,
    delivered = false,
    hasCase = false,
    bays = 1,
    data?: Data,
  ) {
    camera.getWorldPosition(this.ray.origin);
    camera.getWorldDirection(this.ray.direction);
    let range = 2.55;
    this.active = null;
    for (const { target, bounds } of parts) {
      if (bounds === towerBounds && !hasCase) continue;
      if (!this.ray.intersectBox(bounds, this.hit)) continue;
      const d = this.hit.distanceTo(this.ray.origin);
      if (d < range && (target === "desk" || d < 2.4)) {
        range = d;
        this.active = target;
      }
    }
    if (
      delivered &&
      this.ray.intersectBox(drop, this.hit) &&
      this.hit.distanceTo(this.ray.origin) < Math.min(2.4, range)
    ) {
      this.active = "delivery";
      range = this.hit.distanceTo(this.ray.origin);
    }
    if (
      this.ray.intersectBox(service, this.hit) &&
      this.hit.distanceTo(this.ray.origin) < range
    ) {
      this.active = "service";
      range = this.hit.distanceTo(this.ray.origin);
    }
    this.bay =
      data?.workshop &&
      (bays > 1 ||
        Object.values(data.workshop.places).some((p) => p.support !== 0))
        ? pickPC(data, this.ray, range)
        : bays > 1
          ? pick(this.ray, bays, range)
          : -1;
    if (this.bay >= 0) this.active = "machine";
    return this.active;
  }
  interact(data: Data, focus: Target | null): [Data, Target | null] {
    const id = focus ?? this.active;
    if (id === "machine") return [data, null];
    if (id === "service") return [data, null];
    if (id === "delivery") return [data, null];
    if (id === "desk") return [{ ...data, lamp: !data.lamp }, id];
    if (id === "crate") {
      if (!focus && data.open) return [data, id];
      return [{ ...data, open: !data.open }, data.open ? null : id];
    }
    return [data, focus ? null : id];
  }
  take(data: Data, id: Target | null) {
    if (!id || id === "desk" || (id === "crate" && !data.open)) return data;
    return { ...data, taken: { ...data.taken, [id]: !data.taken[id] } };
  }
}
