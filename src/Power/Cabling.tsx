import { liquidCooler } from "../Assembly/system";
import { box, batch, group } from "../Core/shapes";
import { rgb } from "../Assembly/StudioLights";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  Color,
  Float32BufferAttribute,
  TubeGeometry,
  CylinderGeometry,
  Quaternion,
  PointLight,
} from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CatmullRomCurve3, Group, Vector3, Raycaster, MathUtils } from "three";
import { origin } from "../Assembly/bench";
import type { Game } from "../Core/Game";
import { available, ports, socket, type Wire, type Point } from "./ports";
export const switches = {
  psu: [-111, 150, 188],
  power: [206, 227, 238],
} as const;
function cableGeometry(id: Wire, aio: boolean) {
  const { path, color } = ports[id];
  // The ends still come from the keyed gameplay ports. Pass through chassis channels between them.
  const guide: Partial<Record<Wire, Point[]>> = {
    eps: [
      [-242, 107, 102],
      [-250, 32, 93],
      [-251, 22, 77],
      [-251, 22, -175],
      [-246, 27, -204],
      [-224, 52, -211],
    ],
    atx: [
      [-79, 119, 110],
      [-60, 60, 94],
      [42, 50, 89],
      [58, 27, 72],
      [55, 25, -97],
      [50, 40, -133],
      [32, 58, -137],
    ],
    pcie: [
      [-68, 127, 117],
      [-55, 165, 92],
      [-27, 191, 85],
      [0, 201, 66],
      [4, 195, 43],
    ],
    front: [
      [223, 165, 74],
      [223, 41, 79],
      [190, 27, 88],
      [21, 22, 93],
    ],
    usb: [
      [221, 27, 65],
      [77, 18, 65],
      [33, 21, 54],
      [31, 23, -14],
    ],
  };
  const middle = guide[id];
  const points = middle ? [path[0], ...middle, path[path.length - 1]] : path;
  const route = new CatmullRomCurve3(
    points.map((p, i) =>
      aio && id === "cpuFan" && i < 3
        ? [
            new Vector3(-143, 89, -205),
            new Vector3(-144, 63, -211),
            new Vector3(-89, 56, -211),
          ][i]
        : new Vector3(...p),
    ),
  );
  const ribbon = id === "pcie";
  const n = id === "atx" ? 6 : ribbon ? 6 : id === "eps" ? 4 : 2;
  const frames = route.computeFrenetFrames(48, false);
  const radius = n === 6 ? 3.04 : n === 4 ? 2.3 : 1.52;
  function dye(geometry: TubeGeometry | CylinderGeometry, shade: string) {
    const rgb = new Color(shade),
      a = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) rgb.toArray(a, i);
    geometry.setAttribute("color", new Float32BufferAttribute(a, 3));
    return geometry;
  }
  const strands = Array.from({ length: n }, (_, i) => {
    const t = (i * 2 * Math.PI) / n;
    const points = frames.normals.map((normal, k) =>
      route
        .getPointAt(k / 48)
        .addScaledVector(
          normal,
          ribbon ? (i - 2.5) * 2.85 : radius * Math.cos(t),
        )
        .addScaledVector(
          frames.binormals[k],
          ribbon ? 0 : radius * Math.sin(t),
        ),
    );
    return dye(
      new TubeGeometry(new CatmullRomCurve3(points), 56, 1.48, 7, false),
      ribbon
        ? i % 3 === 1
          ? "#b8baca"
          : "#303749"
        : !i
          ? color
          : i % 2
            ? "#161924"
            : "#3a414d",
    );
  });
  if (ribbon) {
    for (const k of [13, 30, 39]) {
      const comb = new CylinderGeometry(2.18, 2.18, 18, 8);
      comb.applyQuaternion(
        new Quaternion().setFromUnitVectors(
          new Vector3(0, 1, 0),
          frames.normals[k],
        ),
      );
      comb.translate(...route.getPointAt(k / 48).toArray());
      strands.push(dye(comb, "#171b21"));
    }
  } else
    for (const t of [0.23, 0.68]) {
      const ring = new CylinderGeometry(radius + 1.87, radius + 1.87, 4, 16);
      ring.applyQuaternion(
        new Quaternion().setFromUnitVectors(
          new Vector3(0, 1, 0),
          route.getTangentAt(t),
        ),
      );
      ring.translate(...route.getPointAt(t).toArray());
      strands.push(dye(ring, "#232530"));
    }
  return mergeGeometries(strands);
}
// Only rebuild buffers when a connector or its routing changes, never on a clock tick.
function Harness({
  sockets,
  wires,
  aio,
}: {
  sockets: string;
  wires: string;
  aio: boolean;
}) {
  const plugs = useMemo(() => {
    const root = new Group();
    const live = wires.split(",");
    for (const id of sockets.split(",").filter(Boolean) as Wire[]) {
      const wide = id === "atx";
      const p = group(root, ...socket(id));
      if (wide) p.rotation.y = Math.PI / 2;
      box(p, "#111824", 0, 0, 0, wide ? 52 : 23, 10, 12);
      if (live.includes(id)) {
        box(p, "#394250", 0, 8, 0, wide ? 49 : 20, 10, 11);
        box(p, ports[id].color, 0, 13, 0, wide ? 40 : 14, 1, 6);
        for (const s of [-1, 1])
          box(p, "#151b22", s * (wide ? 21 : 8), 8, 0, 3, 12, 13);
      } else
        for (let i = 0; i < (wide ? 12 : 4); i++)
          box(p, "#ffcd73", wide ? i * 4 - 22 : i * 5 - 7.5, 6, 0, 2, 2, 7);
    }
    return batch(root).children.find((o) => o.type === "Mesh") as
      import("three").Mesh | undefined;
  }, [sockets, wires]);
  const loom = useMemo(
    () =>
      wires
        ? mergeGeometries(
            (wires.split(",") as Wire[]).map((id) => cableGeometry(id, aio)),
          )
        : null,
    [wires, aio],
  );
  useEffect(() => () => plugs?.geometry.dispose(), [plugs]);
  useEffect(() => () => loom?.dispose(), [loom]);
  return (
    <>
      {plugs && (
        <mesh>
          <primitive object={plugs.geometry} attach="geometry" />
          <meshStandardMaterial vertexColors roughness={0.54} />
        </mesh>
      )}
      {loom && (
        <mesh>
          <primitive object={loom} attach="geometry" />
          <meshStandardMaterial
            vertexColors
            roughness={0.43}
            metalness={0.27}
          />
        </mesh>
      )}
    </>
  );
}
function LoosePlug({ game: g, id }: { game: Game; id: Wire }) {
  const plug = useRef<Group>(null!);
  const ray = useMemo(() => new Raycaster(), []);
  const v = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    ray.setFromCamera(g.bench.pointer, camera);
    const { origin: eye, direction } = ray.ray;
    v.copy(eye)
      .addScaledVector(direction, (origin.y + 0.241 - eye.y) / direction.y)
      .sub(origin)
      .multiplyScalar(1000);
    if (!g.bench.onCanvas) v.set(-351, 250, 0);
    v.x = MathUtils.clamp(v.x, -370, 252);
    v.z = MathUtils.clamp(v.z, -245, 245);
    plug.current.position.copy(v);
  });
  return (
    <group ref={plug}>
      <mesh>
        <boxGeometry args={[id === "atx" ? 53 : 28, 15, 16]} />
        <meshStandardMaterial color="#131e28" />
      </mesh>
      <mesh position={[0, 8, 0]}>
        <boxGeometry args={[17, 2, 9]} />
        <meshBasicMaterial color={ports[id].color} />
      </mesh>
      {[-1, 0, 1].map((n) => (
        <mesh key={n} position={[n * 6, 0, 20]}>
          <boxGeometry args={[4, 5, 29]} />
          <meshStandardMaterial color={n ? ports[id].color : "#131921"} />
        </mesh>
      ))}
    </group>
  );
}
export function Cabling({ game: g }: { game: Game }) {
  const { pc } = g.data,
    { boot, mounted: m } = pc;
  const accent = useRef<PointLight>(null);
  useFrame(() => {
    if (accent.current) accent.current.color.copy(rgb);
  });
  const running = boot.stage !== "off";
  const active = available(pc);
  const v = useMemo(() => new Vector3(), []);
  const wiring = g.view.focus === "desk" && g.supply.panel && !g.view.monitor;
  useFrame(({ camera }) => {
    if (!wiring || g.paused || g.tab) return;
    function position(id: string, p: Readonly<Point>) {
      const el = document.getElementById("pin-" + id);
      if (!el) return;
      v.set(...p)
        .multiplyScalar(0.001)
        .add(origin)
        .project(camera);
      el.style.left = (v.x + 1) * 50 + "%";
      el.style.top = (1 - v.y) * 50 + "%";
    }
    active.forEach((id) => position(id, socket(id)));
    position("psu", switches.psu);
    position("power", switches.power);
  });
  return (
    <>
      <Connections pc={pc} />
      {wiring && g.supply.selected && (
        <LoosePlug id={g.supply.selected} game={g} />
      )}
      {running && (
        <pointLight
          ref={accent}
          position={[83, 155, -62]}
          intensity={0.043}
          distance={0.47}
        />
      )}
    </>
  );
}

export function Connections({ pc }: { pc: import("../Assembly/system").PC }) {
  const { boot, mounted: m } = pc,
    running = boot.stage !== "off",
    active = available(pc);
  return (
    <>
      <Harness
        sockets={active.join(",")}
        wires={boot.wires.join(",")}
        aio={liquidCooler(m.cooler)}
      />
      {m.power && (
        <group position={switches.psu}>
          <mesh>
            <boxGeometry args={[25, 7, 32]} />
            <meshStandardMaterial color="#151c22" />
          </mesh>
          <mesh rotation-x={boot.psu ? 0.24 : -0.24} position={[0, 6, 0]}>
            <boxGeometry args={[18, 7, 25]} />
            <meshStandardMaterial color={boot.psu ? "#6de6bc" : "#8390a1"} />
          </mesh>
        </group>
      )}
      {m.frame && (
        <group position={switches.power}>
          <mesh>
            <cylinderGeometry args={[9, 9, 5, 24]} />
            <meshBasicMaterial
              color={running ? "#5affce" : boot.psu ? "#ffc24d" : "#63748a"}
            />
          </mesh>
          <mesh position={[0, 3, 0]}>
            <cylinderGeometry args={[6, 6, 2, 24]} />
            <meshStandardMaterial color="#111b22" />
          </mesh>
        </group>
      )}
    </>
  );
}
