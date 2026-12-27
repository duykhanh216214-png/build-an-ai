import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { instance } from "../Assembly/instances";
import { Connections } from "../Power/Cabling";
import { slots, seats, type PC, part, liquidCooler } from "../Assembly/system";
import { zones, enamel, snow, glass } from "../Assembly/parts/finish";
import { telemetry, updatePump } from "../Assembly/parts/precision";
import { illuminate } from "../Assembly/StudioLights";
import type { Game } from "../Core/Game";
import type { Desk } from "./model";
import type { Bay } from "./layout";

// The Builder tray uses millimetres, +Y out of the glass. Rotate the whole
// assembly (including the harness) in one operation, never individual parts.
function assemble(pc: PC, dark: boolean) {
  const root = new T.Group();
  const rotors: T.Object3D[] = [];
  const skins = new Map<T.Material, T.Material>();
  function own<M extends T.Material>(m: M): M {
    const local = m.clone() as M;
    skins.set(m, local);
    return local;
  }
  own(snow).color.set(dark ? "#303b4b" : "#d7e1ed");
  own(enamel).color.set(dark ? "#202b39" : "#fafcff");
  own(glass).opacity = dark ? 0.095 : 0.13;
  const channels = zones.map((z) => {
    const strip = own(z.strip),
      blade = own(z.blade);
    strip.color.set(dark ? "#555869" : "#c0ccdc");
    blade.color.set(dark ? "#394355" : "#8392a6");
    return { strip, blade, halo: own(z.halo) };
  });
  const display = liquidCooler(pc.mounted.cooler) ? own(telemetry) : null;
  if (display) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    display.map = new T.CanvasTexture(canvas);
    display.map.colorSpace = telemetry.map!.colorSpace;
  }
  for (const slot of slots) {
    const id = pc.mounted[slot];
    if (!id) continue;
    const piece = instance(id);
    const [x, y, z] = seats[slot];
    piece.position.set(x, y, z);
    piece.userData.slot = slot;
    root.add(piece);
  }
  if (!pc.open) {
    const lid = instance("lid");
    lid.position.set(275, 226, 0);
    root.add(lid);
  }
  root.traverse((o) => {
    if (o.name === "rotor") rotors.push(o);
    if (o instanceof T.Mesh) o.material = skins.get(o.material) ?? o.material;
  });
  return {
    root,
    rotors,
    channels,
    display,
    dispose() {
      display?.map?.dispose();
      skins.forEach((m) => m.dispose());
    },
  };
}
export function BuilderTower({
  game,
  desk,
  bay,
  pc,
}: {
  game: Game;
  desk: Desk;
  bay: Bay;
  pc: PC;
}) {
  const dark = desk.graphite ?? game.studio.graphite;
  const config = JSON.stringify(pc.mounted);
  const tower = useMemo(() => assemble(pc, dark), [config, pc.open, dark]);
  useEffect(() => () => tower.dispose(), [tower]);
  const frame = part(pc.mounted.frame);
  const size =
    frame?.type === "Case"
      ? frame.size === "Mini"
        ? 0.825
        : frame.size === "Full"
          ? 1.065
          : 1
      : 1;
  const scale = size * 0.00112;
  useFrame(({ clock }, dt) => {
    const d = game.data.fleet.byId[desk.id];
    if (!d) return;
    const state = d.stored ?? game.data;
    const stage = state.pc.boot.stage;
    const temp = d.temperature ?? (stage === "off" ? 26 : 40);
    const rpm =
      stage === "off"
        ? 0
        : stage === "post"
          ? 1750
          : 1120 + Math.max(0, temp - 40) * 18;
    if (!game.paused && rpm)
      for (const rotor of tower.rotors)
        rotor.rotateY((Math.min(dt, 0.08) * rpm * Math.PI) / 30);
    if (tower.display) updatePump(!!rpm, temp, rpm, tower.display);
    illuminate(
      tower.channels,
      d.rgb ?? game.studio.rgb,
      rpm ? 1 : 0,
      clock.elapsedTime,
    );
  });
  return (
    <group
      position={[bay.x, bay.y + 0.012, bay.z]}
      rotation-y={bay.yaw}
      name={"Builder:" + desk.id}
    >
      {game.tab === "fleet" && desk.id === game.data.fleet.activeId && (
        <pointLight
          position={[0.1, 0.74, 0.59]}
          intensity={0.36}
          distance={1.25}
          color="#edf5ff"
        />
      )}
      <group
        position={[0, 245 * scale, -113 * scale]}
        rotation-x={Math.PI / 2}
        scale={scale}
      >
        <primitive object={tower.root} dispose={null} />
        <Connections pc={pc} />
      </group>
    </group>
  );
}
