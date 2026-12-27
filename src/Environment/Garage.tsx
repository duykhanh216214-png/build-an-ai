import { depth } from "../Fleet/layout";
import { Hardware } from "../Infrastructure/Hardware";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { T, bake, box, group, shadow, badge, cyan } from "./kit";
import { storage, carton, crate, flap } from "./props";
import { work } from "./detail";
import { shell } from "./shell";
function parcel(s: number) {
  const obj = new T.Group();
  carton(obj, 0, 0, 0, s);
  return bake(obj);
}
function garage() {
  const root = new T.Group();
  const rear = new T.Group();
  for (const populate of [shell, work, storage]) {
    const zone = group(root);
    populate(zone, rear);
    bake(zone);
  }
  return { root, rear: bake(rear) };
}
export function Delivery() {
  const item = useMemo(() => {
    const p = new T.Group();
    carton(p, 0, 0, 0, 1.04);
    shadow(p, 0, 0, 1.88, 1.66);
    box(p, cyan, 0, 0.789, 0, 1.042, 0.012, 0.106);
    badge(
      p,
      "AERA    /    EXPRESS",
      0,
      0.642,
      0.482,
      0.765,
      0.108,
      "#062a38",
      "#75eaff",
      true,
    );
    return bake(p);
  }, []);
  return <primitive object={item} position={[1.4, 0, -3.18]} />;
}
function Lid({ s, open }: { s: number; open: boolean }) {
  const obj = useMemo(flap, []),
    ref = useRef<T.Group>(null!);
  useFrame(({ gl }, dt) => {
    const r = ref.current.rotation,
      goal = open ? -s * 1.98 : 0;
    if (Math.abs(r.z - goal) < 0.001) return;
    r.z = T.MathUtils.damp(r.z, goal, 11, Math.min(0.13, dt));
    gl.shadowMap.needsUpdate = true;
  });
  return (
    <group ref={ref} position={[0.45 * s, 0.785, 0]}>
      <primitive
        object={obj}
        position={[-s * 0.223, 0, 0]}
        rotation-y={s > 0 ? Math.PI : 0}
      />
    </group>
  );
}
export function Garage({
  pc,
  fleet,
  rooms,
  lamp,
  open,
  taken,
}: typeof import("../Data/game").initial) {
  const spill = useRef<T.PointLight>(null!),
    task = useRef<T.PointLight>(null!);
  useFrame((_, dt) => {
    const stage = pc.boot.stage;
    spill.current.intensity = T.MathUtils.damp(
      spill.current.intensity,
      !rooms.garage.breaker || !rooms.garage.outlets.includes(fleet.activeId)
        ? 0
        : stage === "off"
          ? pc.mounted.frame
            ? 0
            : 0.34
          : stage === "post"
            ? 0.35
            : 0.85,
      6,
      dt,
    );
    task.current.intensity = T.MathUtils.damp(
      task.current.intensity,
      lamp && rooms.garage.breaker ? 2.75 : 0,
      15,
      dt,
    );
  });
  const scene = useMemo(garage, []),
    shelfItem = useMemo(() => parcel(0.859), []),
    little = useMemo(() => parcel(0.385), []),
    pack = useMemo(crate, []);
  return (
    <>
      <primitive object={scene.root} />
      <primitive object={scene.rear} position-z={depth(fleet.bays)} />
      <Hardware room={rooms.garage} />
      <primitive
        object={shelfItem}
        position={[3.489, 1.889, -2.401]}
        rotation-y={-Math.PI / 2}
        visible={!taken.shelf}
      />
      <group position={[2.56, 0, -1.06]}>
        <primitive object={pack} />
        <primitive
          object={little}
          position={[0, 0.442, 0]}
          visible={!taken.crate}
        />
        <Lid s={1} open={open} />
        <Lid s={-1} open={open} />
      </group>
      <hemisphereLight args={["#deecff", "#e4b493", 1.34]} />
      <directionalLight
        castShadow
        position={[-6, 3.55, 3.41]}
        intensity={7.75}
        color="#ffe1ac"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-5.97}
        shadow-camera-right={5.97}
        shadow-camera-top={5.8}
        shadow-camera-bottom={-5.8}
        shadow-radius={3}
        shadow-normalBias={0.009}
        shadow-bias={-0.00014}
      />
      <pointLight
        position={[-1.41, 1.61, -3.36]}
        ref={spill}
        intensity={0}
        color="#77afff"
        distance={1.52}
      />
      <pointLight
        position={[-1.41, 2.426, -3.324]}
        intensity={rooms.garage.breaker ? 4.17 : 0}
        color="#ffda98"
        distance={3.44}
      />
      <pointLight
        position={[-2.214, 1.699, -3.38]}
        color="#ffb965"
        ref={task}
        intensity={0}
        distance={2.5}
      />
      <pointLight
        position={[1.255, 2.95, -1.954]}
        intensity={rooms.garage.breaker ? 14.1 : 0}
        distance={5.96}
        color="#e7f3ff"
      />
      <pointLight
        position={[-0.547, 2.885, 2.08]}
        intensity={rooms.garage.breaker ? 14.2 : 0}
        distance={6.6}
        color="#e8f4ff"
      />
    </>
  );
}
