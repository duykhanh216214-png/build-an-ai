import { instance } from "./instances";
import { Cabling } from "../Power/Cabling";
import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { Game } from "../Core/Game";
import { part, seats, slots, destinations, type Slot, type ID } from "./system";
import { origin, tray } from "./bench";
function Piece({
  id,
  ghost = false,
  loose = false,
}: {
  id: ID | "mat" | "lid";
  ghost?: boolean;
  loose?: boolean;
}) {
  const mesh = useMemo(() => instance(id, ghost, loose), [id, ghost, loose]);
  // Geometry is shared with upright Garage PCs. Never mutate its draw range per camera.
  return <primitive object={mesh} />;
}
function Mounted({ slot, game: g, id }: { slot: Slot; game: Game; id: ID }) {
  const [x, y, z] = seats[slot];
  const root = useRef<Group>(null!);
  const rotors = useRef<Group[]>([]);
  useEffect(() => {
    rotors.current = [];
    root.current.traverse((o) => {
      if (o.name === "rotor") rotors.current.push(o as Group);
    });
  }, [id]);
  useFrame((_, dt) => {
    if (
      g.paused ||
      g.tab ||
      !root.current.visible ||
      g.data.pc.boot.stage === "off"
    )
      return;
    for (const rotor of rotors.current)
      rotor.rotateY((Math.min(dt, 0.08) * g.supply.rpm * Math.PI) / 30);
  });
  useFrame(() => {
    const t = g.bench.inserting === slot ? g.bench.busy / 0.42 : 0;
    root.current.position.y =
      y + (slot === "frame" ? 48 : 244 - y) * MathUtils.smootherstep(t, 0, 1);
  });
  return (
    <group
      ref={root}
      userData={{ slot }}
      visible={!g.studio.solo || g.studio.solo === slot}
      position={[x, y, z]}
    >
      <Piece id={id} />
    </group>
  );
}
function Held({ game: g, id }: { game: Game; id: ID }) {
  const ref = useRef<Group>(null!);
  const b = g.bench;
  useFrame((_, dt) => {
    const a = 1 - Math.exp(-25 * dt);
    ref.current.position.lerp(b.vector, a);
    const delta = (b.turns * Math.PI) / 2 - ref.current.rotation.y;
    ref.current.rotation.y += a * Math.atan2(Math.sin(delta), Math.cos(delta));
  });
  return (
    <group ref={ref} position={b.vector.clone()}>
      <Piece id={id} ghost />
    </group>
  );
}
function Guide({ slot, game: g }: { slot: Slot; game: Game }) {
  const [x, y, z, w, d] = seats[slot];
  const active = g.bench.aimed === slot;
  const color = active
    ? g.bench.reason(g)
      ? "#ff6a5d"
      : "#48ffbf"
    : "#ffbf43";
  const marker = useMemo(
    () => new Vector3(x, y, z).multiplyScalar(0.001).add(origin),
    [slot],
  );
  const v = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const el = document.getElementById("snap-" + slot);
    if (!el) return;
    v.copy(marker).project(camera);
    el.style.left = (1 + v.x) * 50 + "%";
    el.style.top = (1 - v.y) * 50 + "%";
  });
  return (
    <group position={[x, y + 2, z]}>
      {[
        [0, 0, w, d],
        [0, d / 2, w, 3],
        [0, -d / 2, w, 3],
        [-w / 2, 0, 3, d],
        [w / 2, 0, 3, d],
      ].map(([a, b, u, v], i) => (
        <mesh key={i} position={[a, 0, b]} renderOrder={10}>
          <boxGeometry args={[u, 0.6, v]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={i ? 1 : active ? 0.22 : 0.09}
            depthTest={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
export function Workbench({ game: g }: { game: Game }) {
  const {
    bench: b,
    data: { pc },
  } = g;
  const desk = g.view.focus === "desk" && g.tab !== "fleet";
  const cover = useRef<Group>(null!);
  const held = part(b.held);
  const staged = desk && !g.studio.active && !g.supply.panel && b.staged(g);
  useFrame(({ camera, gl }, delta) => {
    if (g.paused || g.tab) return;
    if (b.busy) {
      gl.shadowMap.needsUpdate = true;
      b.busy = Math.max(0, b.busy - Math.min(delta, 0.1));
      if (!b.busy) {
        b.inserting = undefined;
        g.refresh();
      }
    }
    if (cover.current) {
      const t = b.inserting ? 0 : MathUtils.smootherstep(b.busy, 0, 0.48);
      const open = pc.open ? 1 - t : t;
      cover.current.rotation.z = (g.studio.active ? -0.32 : -2.88) * open;
      cover.current.position.x = 275 + (g.studio.active ? open * 1000 : 0);
      cover.current.visible =
        !g.studio.solo && !g.studio.removed && (!g.studio.active || open < 1);
      cover.current.position.y =
        226 +
        (b.inserting === "frame"
          ? 48 * MathUtils.smootherstep(b.busy, 0, 0.42)
          : 0);
    }
    if (desk && !g.studio.active && !g.supply.panel)
      b.update(g, camera as PerspectiveCamera);
  });
  const product = g.catalogView.product;
  if (product) {
    const [x, y, z] = seats[destinations(product)[0]];
    return (
      <group key="product" position={origin} scale={0.001}>
        <group position={[x, y, z]}>
          <Piece id={product.id} loose />
        </group>
      </group>
    );
  }
  if (
    !desk &&
    (g.data.fleet.bays > 1 ||
      g.tab === "fleet" ||
      !!g.data.pc.mounted.frame ||
      g.data.workshop?.places.main?.support !== 0)
  )
    return (
      <group position={origin} scale={0.001}>
        <Piece id="mat" />
      </group>
    );
  return (
    <group
      key="assembly"
      ref={(o) => {
        g.studio.root = o ?? undefined;
      }}
      position={origin}
      scale={0.001}
    >
      <group visible={!g.studio.active}>
        <Piece id="mat" />
      </group>
      <group visible={!g.studio.solo}>
        <Cabling game={g} />
      </group>
      {slots.map(
        (s) =>
          pc.mounted[s] && (
            <Mounted key={s} slot={s} id={pc.mounted[s]!} game={g} />
          ),
      )}
      {pc.mounted.frame && (
        <group
          visible={!g.studio.solo && !g.studio.removed}
          ref={cover}
          position={[275, 226, 0]}
        >
          <Piece id="lid" />
        </group>
      )}
      {desk && !g.studio.active && (
        <pointLight
          position={[0, 540, 80]}
          intensity={0.76}
          distance={1.3}
          color="#e8faff"
        />
      )}
      {staged && (
        <group position={[tray, 1, 0]}>
          <Piece id={staged.id} loose />
        </group>
      )}
      {held && desk && (
        <>
          <Held game={g} id={held.id} key={held.id} />
          {destinations(held)
            .filter((s) => !pc.mounted[s])
            .map((s) => (
              <Guide key={s} slot={s} game={g} />
            ))}
        </>
      )}
    </group>
  );
}
