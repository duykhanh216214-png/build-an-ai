import { AdditiveBlending, CanvasTexture, Group, Mesh } from "three";
import { telemetry } from "./parts/precision";
import { zones } from "./parts/finish";
import { mat, model, lid } from "./models";
import { part, type ID } from "./system";

const unpowered = new Map(
  zones.flatMap((z) => [z.blade, z.strip, z.halo]).map((m) => [m, m.clone()]),
);
const darkPump = telemetry.clone();

const offscreen = document.createElement("canvas");
offscreen.width = offscreen.height = 256;
offscreen
  .getContext("2d")!
  .drawImage(telemetry.map!.image as HTMLCanvasElement, 0, 0);

// Independent texture source keeps catalog and held pumps unpowered.
darkPump.map = new CanvasTexture(offscreen);
darkPump.map.colorSpace = telemetry.map!.colorSpace;
const cache = new Map<string, Group>();
export function instance(id: ID | "mat" | "lid", ghost = false, loose = false) {
  const key = id + (ghost ? "*" : loose ? "-" : "");
  if (!cache.has(key)) {
    const root =
      ghost || loose
        ? instance(id)
        : id === "mat"
          ? mat()
          : id === "lid"
            ? lid()
            : model(part(id)!);
    if (ghost || loose)
      root.traverse((o) => {
        if (o instanceof Mesh) {
          o.material =
            o.material === telemetry
              ? darkPump
              : (unpowered.get(o.material) ?? o.material);
          if (!ghost || o.material.blending === AdditiveBlending) return;
          o.material = o.material.clone();
          o.material.transparent = true;
          o.material.opacity = 0.45;
          o.castShadow = false;
        }
      });
    cache.set(key, root);
  }
  return cache.get(key)!.clone();
}
