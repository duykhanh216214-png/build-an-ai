import { Flex } from "./flex";
import { Face } from "./Sockets";
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Group,
  Vector3,
  CatmullRomCurve3,
  MathUtils,
  Quaternion,
  Euler,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Game } from "../Core/Game";
import { BuilderTower } from "../Fleet/BuilderTower";
import { physical, home, inlet, outlet, targets } from "./geometry";
import { cable, leads } from "./items";
import { loose, tray } from "./hands";
const tail = new CatmullRomCurve3(
  [
    [0, 0, 0.035],
    [0, -0.03, 0.092],
    [-0.03, -0.14, 0.105],
    [-0.058, -0.19, 0.097],
  ].map((a) => new Vector3(...a)),
);
const origin = physical({ ...home(0), x: 0, y: 0, z: 0 });
const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.19);
function Glove({ game: g, side = 1 }: { game: Game; side?: number }) {
  const sleeve = useRef<Group>(null),
    cuff = useRef<Group>(null);
  const grip = useRef<Group>(null);
  const age = useRef(0);
  useFrame(({ camera }, delta) => {
    if (sleeve.current && cuff.current) {
      const arm = sleeve.current;
      const wrist = cuff.current.position;
      const elbow = arm.parent!.worldToLocal(
        camera.localToWorld(new Vector3(0.3 * side, -0.34, -0.01)),
      );
      const axis = elbow.clone().sub(wrist);
      arm.position.lerpVectors(wrist, elbow, 0.5);
      arm.scale.y = axis.length() + 0.018;
      arm.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize());
    }

    if (!grip.current || g.paused) return;
    age.current += delta;
    const grab = MathUtils.smoothstep(age.current, 0.03, 0.31);
    const squeeze =
      grab * (1 - MathUtils.smoothstep(g.hands.action?.time ?? 0, 0.72, 1));
    grip.current.children.forEach((bone, i) => {
      bone.rotation.y = -0.12 - (1 - squeeze) * 0.78;
      bone.rotation.z = (i - 1.5) * 0.07 * (1 - squeeze);
      bone.children[1].rotation.y = -0.15 - 0.88 * squeeze;
    });
  });

  return (
    <group>
      <group ref={sleeve}>
        <mesh>
          <cylinderGeometry args={[0.078, 0.055, 1, 16]} />
          <meshStandardMaterial color="#d9771e" roughness={0.84} />
        </mesh>
        <mesh position-y={-0.39}>
          <cylinderGeometry args={[0.059, 0.058, 0.034, 16]} />
          <meshStandardMaterial color="#f2ac49" />
        </mesh>
      </group>
      <group ref={cuff} position={[0.013, -0.026, 0.058]} />
      <mesh
        position={[0.013, -0.026, 0.058]}
        rotation={[0.42, 0.32, 0]}
        geometry={round}
        scale={[0.115, 0.116, 0.052]}
      >
        <meshStandardMaterial color="#262d37" />
      </mesh>
      <mesh geometry={round} scale={[0.092, 0.096, 0.1]}>
        <meshStandardMaterial color="#aeb9c6" />
      </mesh>
      <group ref={grip}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[0.012, 0.034 - i * 0.022, -0.04]}>
            <mesh
              position-x={-0.024}
              geometry={round}
              scale={[0.053, 0.021, 0.032]}
            >
              <meshStandardMaterial color="#435568" />
            </mesh>
            <group position-x={-0.045}>
              <mesh
                position-x={-0.016}
                geometry={round}
                scale={[0.04, 0.019, 0.026]}
              >
                <meshStandardMaterial color="#1b2737" />
              </mesh>
            </group>
          </group>
        ))}
      </group>
      <mesh
        geometry={round}
        position={[0.047, 0.004, 0.008]}
        scale={[0.009, 0.068, 0.063]}
      >
        <meshStandardMaterial color="#243448" />
      </mesh>
      <mesh
        geometry={round}
        position={[0.055, 0.004, 0.008]}
        scale={[0.006, 0.041, 0.009]}
      >
        <meshStandardMaterial color="#ffa64c" />
      </mesh>
      <mesh
        geometry={round}
        position={[-0.04, 0.038, 0.007]}
        rotation-z={0.45}
        scale={[0.037, 0.061, 0.043]}
      >
        <meshStandardMaterial color="#dde2e3" />
      </mesh>
    </group>
  );
}
function Plug({ lan }: { lan: boolean }) {
  return (
    <group>
      <mesh geometry={round} scale={[0.054, 0.044, 0.088]}>
        <meshStandardMaterial color={lan ? "#187dc2" : "#191d27"} />
      </mesh>
      <mesh position-z={-0.057} scale={[0.039, 0.028, 0.035]}>
        <boxGeometry />
        <meshStandardMaterial color={lan ? "#c0e9ff" : "#444953"} />
      </mesh>
      {Array.from({ length: lan ? 8 : 2 }, (_, i) => (
        <mesh
          key={i}
          position={[
            (i - (lan ? 3.5 : 0.5)) * (lan ? 0.0045 : 0.022),
            lan ? 0.014 : 0,
            -0.085,
          ]}
          scale={[lan ? 0.003 : 0.006, 0.006, 0.027]}
        >
          <boxGeometry />
          <meshStandardMaterial color="#efc888" metalness={0.55} />
        </mesh>
      ))}
    </group>
  );
}
function Loop({ i }: { i: number }) {
  const lan = i >= 2;
  const path = useMemo(
    () =>
      new CatmullRomCurve3(
        [
          [-0.09, 0, -0.09],
          [-0.095, 0, 0.09],
          [0, 0, 0.17],
          [0.095, 0, 0.09],
          [0.09, 0, -0.09],
        ].map((a) => new Vector3(...a)),
      ),
    [],
  );
  return (
    <group position={tray(i)}>
      <mesh>
        <tubeGeometry args={[path, 24, 0.012, 8, false]} />
        <meshStandardMaterial color={lan ? "#128ddc" : "#151a24"} />
      </mesh>
      {[-0.09, 0.09].map((x) => (
        <group key={x} position={[x, 0, -0.12]}>
          <Plug lan={lan} />
        </group>
      ))}
    </group>
  );
}
export function Carry({ game: g }: { game: Game }) {
  const h = g.hands,
    d = g.data,
    rig = useRef<Group>(null),
    ghost = useRef<Group>(null),
    tool = useRef<Group>(null),
    box = useRef<Group>(null);
  const flex = useMemo(() => new Flex(), []);
  useEffect(() => () => flex.dispose(), [flex]);
  const motion = useRef({
    key: "",
    age: 0,
    step: 0,
    speed: 0,
    yaw: 0,
    pitch: 0,
    lean: 0,
    nod: 0,
    plugged: false,
    returning: 0,
  });
  const w = h.wire,
    k = w && cable(w.sku)!.kind,
    lan = k === "lan",
    tint = lan ? "#22cdff" : "#ff972c",
    held = d.fleet.byId[h.pc];
  useFrame(({ camera, clock }, delta) => {
    const obj = rig.current;
    if (!obj || g.paused) return;
    const dt = Math.min(0.1, delta),
      m = motion.current;
    const key = h.pc || (w ? "wire" + w.id : h.fitting ? "fit" : "");
    if (key !== m.key) {
      m.key = key;
      m.age = 0;
      m.yaw = g.view.yaw;
      m.pitch = g.view.pitch;
      m.lean = m.nod = m.returning = 0;
      m.plugged = false;
    }
    m.age += dt;
    const walking = Math.min(1.5, g.movement.velocity.length() / 2.65);
    m.speed = MathUtils.damp(m.speed, walking, 9, dt);
    m.step += dt * (8 + walking * 2);
    const sway = Math.sin(m.step) * m.speed;
    m.lean = MathUtils.damp(
      m.lean,
      MathUtils.clamp((g.view.yaw - m.yaw) / dt, -3, 3) * 0.013,
      10,
      dt,
    );
    m.nod = MathUtils.damp(
      m.nod,
      MathUtils.clamp((g.view.pitch - m.pitch) / dt, -3, 3) * 0.01,
      10,
      dt,
    );
    m.yaw = g.view.yaw;
    m.pitch = g.view.pitch;
    obj.position.copy(camera.position);
    obj.quaternion.copy(camera.quaternion);
    obj.translateX(0.009 * sway + m.lean);
    obj.translateY(
      0.0017 * Math.sin(clock.elapsedTime * 2.6) +
        Math.cos(2 * m.step) * m.speed * 0.005 -
        m.nod,
    );
    const reach = MathUtils.smootherstep(h.action?.time ?? 0, 0, 0.96);
    const settle = MathUtils.smootherstep(m.age, 0, 0.4);
    if (box.current && held) {
      const a = box.current;
      a.position.set(0, -0.32 - 0.15 * (1 - settle), -0.39);
      a.rotation.set(0.08 + m.nod, -0.14 + m.lean, 0.018 * sway - m.lean);
      a.scale.setScalar(0.46);
      const p = h.action && h.ghost ? h.ghost : d.workshop!.places[h.pc];
      if (p) {
        const t = h.action ? reach : 1 - settle;
        a.position.lerp(obj.worldToLocal(new Vector3(p.x, p.y, p.z)), t);
        a.position.y += 0.09 * Math.sin(Math.PI * t);
        a.scale.setScalar(0.46 + 0.54 * t);
        a.quaternion.slerp(
          obj.quaternion
            .clone()
            .invert()
            .multiply(new Quaternion().setFromEuler(new Euler(0, p.yaw, 0))),
          t,
        );
      }
    }
    if (tool.current) {
      const arm = tool.current;
      const plugged = !!w && (w.pc !== "" || w.port !== -1);
      if (plugged && !m.plugged) m.returning = 1;
      m.plugged = plugged;
      m.returning = Math.max(0, m.returning - dt * 3.8);
      const low = 1 - settle + m.returning;
      arm.position.set(0.177 - 0.019 * sway, -0.123 - 0.22 * low, -0.309);
      arm.rotation.set(
        0.18 + 0.4 * low + m.nod,
        0.45 + m.lean,
        -0.09 - 0.08 * sway,
      );
      if (h.action) {
        const tip = obj.worldToLocal(h.action.target.clone());
        const orientation = new Quaternion().setFromUnitVectors(
          new Vector3(0, 0, -1),
          tip.clone().normalize(),
        );
        if (w) tip.add(new Vector3(0, 0, 0.097).applyQuaternion(orientation));
        arm.position.lerp(tip, reach);
        arm.position.y += 0.033 * Math.sin(Math.PI * reach);
        arm.quaternion.slerp(orientation, reach);
      }
    }
    if (ghost.current) {
      const p = h.ghost;
      ghost.current.visible = !!p;
      if (p) {
        ghost.current.position.set(p.x, p.y + 0.305, p.z);
        ghost.current.rotation.y = p.yaw;
      }
    }
    if (tool.current && w && (w.pc || w.port !== -1) && h.wire) {
      const end = tool.current.localToWorld(new Vector3(0, 0, 0.038));
      const path = h.path(g, end);
      if (!w.pc) path.reverse();
      if (path.length > 1) {
        const anchor = w.via.length ? new Vector3(...w.via.at(-1)!) : path[0];
        flex.update(path, anchor, cable(w.sku)!.length, dt);
      } else flex.setDrawRange(0, 0);
    }
  });
  if (
    g.tab ||
    g.view.focus ||
    g.welcome ||
    g.studio.active ||
    g.catalogView.active
  )
    return null;
  const color = h.error ? "#ff4864" : "#52ffd0";
  return (
    <>
      {leads.map((_, i) => {
        const a = loose(d, i);
        return a && a.id !== w?.id ? <Loop key={i} i={i} /> : null;
      })}
      <group ref={rig}>
        {held && (
          <group
            ref={box}
            position={[0, -0.32, -0.39]}
            scale={0.46}
            rotation={[0.08, -0.14, 0]}
          >
            <BuilderTower game={g} desk={held} pc={d.pc} bay={origin} />
            {[-1, 1].map((s) => (
              <group
                key={s}
                scale={[s * 1.45, 1.45, 1.45]}
                position={[s * 0.348, 0.28, 0.064]}
              >
                <Glove game={g} side={s} />
              </group>
            ))}
          </group>
        )}
        {(w || h.fitting) && (
          <group
            ref={tool}
            position={[0.177, -0.123, -0.309]}
            rotation={[0.18, 0.45, 0]}
          >
            {w ? <Plug lan={lan} /> : <Face />}
            {w && !w.pc && w.port === -1 && (
              <mesh>
                <tubeGeometry args={[tail, 16, 0.009, 7, false]} />
                <meshStandardMaterial color={lan ? "#1477bd" : "#171c23"} />
              </mesh>
            )}
            <group position={[0.033, -0.021, 0.044]}>
              <Glove game={g} />
            </group>
          </group>
        )}
      </group>
      {held && (
        <group ref={ghost}>
          <mesh>
            <boxGeometry args={[0.664, 0.602, 0.36]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.21}
              depthWrite={false}
            />
          </mesh>
          <lineSegments>
            <edgesGeometry args={[unit]} />
            <lineBasicMaterial color={color} />
          </lineSegments>
          <mesh position={[0, -0.285, 0.17]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.064, 3]} />
            <meshBasicMaterial color={color} />
          </mesh>
        </group>
      )}
      {w && (w.pc || w.port !== -1) && (
        <mesh geometry={flex} frustumCulled={false}>
          <meshStandardMaterial
            color={h.error ? "#ff345e" : lan ? "#1c99da" : "#262733"}
          />
        </mesh>
      )}
      {w &&
        k &&
        [
          ...(!w.pc
            ? Object.values(d.workshop!.places).map((p) => inlet(p, k))
            : []),
          ...(w.port === -1 ? targets(d, k).map((n) => outlet(n, k)) : []),
        ].map((a, i) => (
          <mesh key={i} position={a} renderOrder={8}>
            <sphereGeometry args={[0.035, 12, 8]} />
            <meshBasicMaterial
              color={h.jack?.at.equals(a) ? color : tint}
              transparent
              opacity={0.8}
              depthTest={false}
            />
          </mesh>
        ))}
    </>
  );
}
import { BoxGeometry } from "three";
const unit = new BoxGeometry(0.664, 0.602, 0.36);
