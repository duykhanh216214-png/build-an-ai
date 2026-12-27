import { useMemo } from "react";
import {
  T,
  bake,
  box,
  tube,
  coal,
  slate,
  black,
  blue,
  orange,
  al,
  ivory,
  badge,
  cable,
  q,
} from "../Environment/kit";
import { network, ports, type Room } from "./room";
function climateUnit(level: number) {
  const g = new T.Group();
  box(g, level === 2 ? slate : ivory, 0, 0, 0, 1.4, 0.36, 0.226, 0.037);
  box(g, black, 0, -0.081, 0.112, 1.32, 0.117, 0.028, 0.009);
  for (let i = 0; i < 4; i++)
    box(g, al, 0, -0.127 + 0.03 * i, 0.132, 1.28, 0.009, 0.032).rotation.x =
      0.28;
  for (let i = 0; i < 32; i++)
    box(g, coal, -0.608 + i * 0.024, 0.081, 0.114, 0.012, 0.091, 0.01);
  badge(
    g,
    ["THÔNG GIÓ", "ĐIỀU HÒA", "LÀM MÁT"][level],
    0.391,
    0.072,
    0.115,
    0.43,
    0.082,
  );
  return bake(g);
}
function devices(hub: number, router: number) {
  const g = new T.Group();
  for (const y of [-0.17, -0.365]) {
    box(g, black, -0.225, y, 0.28, 0.766, 0.161, 0.154, 0.012);
    box(g, slate, -0.225, y, 0.36, 0.75, 0.14, 0.012);
    for (let i = 0; i < 6; i++)
      box(g, coal, -0.573 + 0.014 * i, y, 0.367, 0.006, 0.08, 0.003);
  }
  badge(g, "MẠNG  /  0" + (router + 1), -0.36, -0.17, 0.369, 0.21, 0.064);
  badge(g, "CỔNG", -0.4, -0.365, 0.369, 0.126, 0.052);
  for (let i = 0; i < ports[hub]; i++) {
    const x = -0.29 + 0.052 * i;
    box(g, al, x, -0.365, 0.37, 0.046, 0.043, 0.012);
    box(g, black, x, -0.362, 0.379, 0.039, 0.034, 0.012);
  }
  for (const x of [-0.18, -0.11]) {
    box(g, black, x, -0.17, 0.369, 0.052, 0.04, 0.012);
    box(g, orange, x, -0.17, 0.388, 0.035, 0.025, 0.04);
  }
  cable(
    g,
    orange,
    0.011,
    [-0.18, -0.17, 0.4],
    [-0.16, -0.255, 0.45],
    [-0.235, -0.3, 0.44],
    [-0.29, -0.365, 0.393],
  );
  for (const x of [0.32, 0.48]) {
    tube(g, ivory, x, -0.27, 0.22, 0.068, 0.036).rotation.x = q;
    for (const dx of [-0.023, 0.023])
      tube(g, black, x + dx, -0.27, 0.24, 0.01, 0.012).rotation.x = q;
  }
  box(g, slate, 0.4, -0.44, 0.223, 0.165, 0.085, 0.039);
  box(g, black, 0.4, -0.44, 0.248, 0.052, 0.04, 0.014);
  return bake(g);
}
function wiring(power: boolean, lan: boolean) {
  const g = new T.Group();
  if (power) {
    tube(g, black, 0.32, -0.27, 0.276, 0.057, 0.09).rotation.x = q;
    cable(
      g,
      black,
      0.017,
      [0.32, -0.27, 0.31],
      [0.29, -0.38, 0.36],
      [0.22, -0.51, 0.33],
      [0.02, -0.56, 0.18],
      [0, -0.5, 0.12],
    );
  }
  if (lan) {
    cable(
      g,
      blue,
      0.012,
      [-0.11, -0.17, 0.4],
      [0.07, -0.218, 0.442],
      [0.207, -0.39, 0.404],
      [0.39, -0.44, 0.263],
    );
    box(g, blue, 0.4, -0.44, 0.27, 0.044, 0.031, 0.047);
  }
  return bake(g);
}
export function Hardware({ room: r }: { room: Room }) {
  const power = !!r.outlets.length,
    lan = !!r.cables.length;
  const ac = useMemo(() => climateUnit(r.cooling), [r.cooling]);
  const rig = useMemo(() => devices(r.hub, r.router), [r.hub, r.router]);
  const cables = useMemo(() => wiring(power, lan), [power, lan]);
  return (
    <group position={[3.992, 1.98, 2.56]} rotation-y={-q}>
      <primitive object={ac} position={[-2.18, 1.16, 0.198]} />
      <mesh position={[-2.04, 1.23, 0.316]}>
        <boxGeometry args={[0.04, 0.035, 0.009]} />
        <meshBasicMaterial
          color={r.breaker && r.mode >= 0 ? "#28d7ab" : "#202733"}
        />
      </mesh>
      <primitive object={rig} />
      <primitive object={cables} />
      <mesh position={[0, 0.342, 0.303]}>
        <boxGeometry args={[1.083, 0.021, 0.009]} />
        <meshBasicMaterial color={r.breaker ? "#57ffbc" : "#ff5329"} />
      </mesh>
      <mesh position={[0.067, -0.17, 0.369]}>
        <boxGeometry args={[0.08, 0.025, 0.006]} />
        <meshBasicMaterial
          color={network(r, 0, r.cables[0]).internet ? "#58caff" : "#ff6727"}
        />
      </mesh>
    </group>
  );
}
