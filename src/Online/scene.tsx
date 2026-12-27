import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { PCFSoftShadowMap, PerspectiveCamera, Sprite, SpriteMaterial, type Vector3 } from "three";
import { Movement } from "../Player/movement";
import { avatar } from "../Player/avatar";
import { paint } from "../Core/shapes";
import { FirstPerson } from "../Camera/firstPerson";
import { entrance, spawn, walk } from "./space";
import { plazaModel, reflection } from "./plaza";
import { starter, type Appearance, type Member } from "./protocol";
import type { GameDataService } from "./GameDataService";

function Tag({ name }: { name: string }) {
  const tag = useMemo(() => {
    const label = paint(
      640,
      128,
      (c) => {
        c.font = "bold 58px sans-serif";
        const width = Math.min(626, c.measureText(name).width + 86);
        c.fillStyle = "#101722ee";
        c.beginPath();
        c.roundRect(320 - width / 2, 8, width, 111, 40);
        c.fill();
        c.fillStyle = "#ffffff";
        c.textAlign = "center";
        c.fillText(name, 320, 84, width - 44);
      },
      true,
    );
    const sprite = new Sprite(new SpriteMaterial({ map: label.map, depthWrite: false }));
    sprite.scale.set(1.6, 0.32, 1);
    sprite.position.y = 2.24;
    label.dispose();
    return sprite;
  }, [name]);
  useEffect(
    () => () => {
      tag.material.map?.dispose();
      tag.material.dispose();
    },
    [tag],
  );
  return <primitive object={tag} />;
}
function useAvatar(a: Appearance) {
  const model = useMemo(() => avatar(a), [a.hair, a.color, a.coat, a.face, a.skin, a.accessory]);
  useEffect(() => {
    // The room's static shadow map is baked once. Avatars use their moving contact shadow.
    model.root.traverse((node) => {
      node.castShadow = false;
    });
    return () => model.dispose();
  }, [model]);
  return model;
}
const noSubscription = () => () => {};
export function LocalAvatar({
  service,
  position,
  movement,
  view,
}: {
  service?: GameDataService;
  position: Vector3;
  movement: Movement;
  view: FirstPerson;
}) {
  const look = useSyncExternalStore(
    service?.subscribe ?? noSubscription,
    () => service?.profile.appearance ?? starter,
  );
  const model = useAvatar(look);
  const stride = useRef(0);
  useFrame(({ clock }, dt) => {
    const root = model.root;
    root.visible = view.follow.visible;
    if (!root.visible) return;
    // Use the same predicted transform as the camera, without a network round trip.
    root.position.copy(position);
    root.position.y += movement.height;
    root.rotation.y = view.yaw;
    const speed = movement.velocity.length();
    stride.current += Math.min(dt, 0.1) * speed * 3;
    const gesture = service?.gestures.get(service.profile.id);
    model.animate(
      clock.elapsedTime,
      stride.current,
      speed / 3.7,
      movement.height,
      gesture?.name,
      gesture ? (performance.now() - gesture.time) / 1000 : 2,
    );
  });
  return <primitive object={model.root} name="local-avatar" visible={false} />;
}
function Character({ member, service }: { member: Member; service: GameDataService }) {
  const model = useAvatar(member.appearance);
  const stride = useRef(0),
    first = useRef(true);
  useEffect(() => {
    first.current = true;
  }, [model]);
  useFrame(({ clock, camera }, dt) => {
    const pose = service.latest.get(member.id),
      m = model.root;
    if (!pose) {
      m.visible = false;
      return;
    }
    const t = first.current ? 1 : 1 - Math.exp(-dt * 15);
    first.current = false;
    m.position.x += (pose.x - m.position.x) * t;
    m.position.y += (pose.y - m.position.y) * t;
    m.position.z += (pose.z - m.position.z) * t;
    const angle = pose.yaw - m.rotation.y;
    m.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * t;
    m.visible =
      Math.hypot(camera.position.x - m.position.x, camera.position.z - m.position.z) > 0.68;
    const gesture = service.gestures.get(member.id);
    stride.current += Math.min(dt, 0.1) * pose.speed * 3;
    model.animate(
      clock.elapsedTime,
      stride.current,
      pose.speed / 3.7,
      m.position.y,
      gesture?.name,
      gesture ? (performance.now() - gesture.time) / 1000 : 2,
    );
  });
  return (
    <primitive object={model.root}>
      <Tag name={member.username} />
    </primitive>
  );
}
export function Peers({ service }: { service: GameDataService }) {
  useSyncExternalStore(service.subscribe, service.stamp);
  return (
    <>
      {service.info?.members
        .filter((m) => m.id !== service.profile.id)
        .map((m) => (
          <Character key={m.id} member={m} service={service} />
        ))}
    </>
  );
}
function Portrait({ look }: { look: Appearance }) {
  const model = useMemo(() => avatar(look), [look]);
  useEffect(() => () => model.dispose(), [model]);
  useFrame(({ clock, pointer }) => {
    model.root.rotation.y =
      Math.PI - 0.25 + pointer.x * 0.84 + Math.sin(clock.elapsedTime * 0.8) * 0.14;
    model.animate(clock.elapsedTime, 0, 0);
  });
  return <primitive object={model.root} position-y={-1.08} />;
}
export function AvatarPreview({ look }: { look: Appearance }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 3.7], fov: 36 }}
      gl={{ alpha: true, antialias: true }}
    >
      <hemisphereLight args={["#f4faff", "#d2b299", 1.75]} />
      <directionalLight position={[-2, 4, 4]} intensity={2.7} />
      <directionalLight position={[2, 3, -1]} intensity={4.4} color="#ffd3a3" />
      <Portrait look={look} />
    </Canvas>
  );
}
export function Explorer({ service: s }: { service: GameDataService }) {
  const canvas = useThree((r) => r.gl.domElement);
  const [{ p, m, v, keys }] = useMemo(() => {
    const p = spawn(!!s.owner),
      v = new FirstPerson();
    const me = s.latest.get(s.profile.id);
    if (me) p.set(me.x, 0, me.z);
    v.yaw = 0;
    v.pitch = -0.055;
    return [{ v, m: new Movement(), keys: new Set<string>(), p }];
  }, [s]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        s.overlay ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) m.jump();
      }
      if (e.code === "KeyE" && !s.owner && p.distanceTo(entrance) < 3.2 && !e.repeat) {
        s.navigate?.(s.profile.id);
        return;
      }
      keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const lock = () => {
      if (!s.overlay && document.pointerLockElement !== canvas)
        canvas.requestPointerLock?.()?.catch(() => {});
    };
    const move = (e: MouseEvent) => {
      if (
        !s.overlay &&
        (document.pointerLockElement === canvas || (e.target === canvas && e.buttons === 1))
      )
        v.look(e.movementX, e.movementY);
    };
    const wheel = (e: WheelEvent) => {
      if (!s.overlay) v.scroll(e);
    };
    const clear = () => {
      keys.clear();
      m.stop();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("mousemove", move);
    canvas.addEventListener("click", lock);
    canvas.addEventListener("wheel", wheel);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("mousemove", move);
      canvas.removeEventListener("click", lock);
      canvas.removeEventListener("wheel", wheel);
    };
  }, [s, keys, m, p, v, canvas]);
  useFrame(({ camera }, dt) => {
    dt = Math.min(dt, 0.1);
    if (s.overlay) {
      keys.clear();
      m.stop();
    }
    walk(m, p, keys, v.yaw, dt, s.visiting ? s.state : undefined, s.delivered);
    s.move(keys, v.yaw, p, m, dt);
    v.update(camera as PerspectiveCamera, p, m.height, dt);
    v.follow.update(camera as PerspectiveCamera, dt, s.visiting ? s.state : undefined, s.delivered);
    const near = !s.owner && p.distanceTo(entrance) < 3.2;
    if (near !== s.near) {
      s.near = near;
      s.changed();
    }
  }, -1);
  return <LocalAvatar service={s} position={p} movement={m} view={v} />;
}
function Hall() {
  const root = useMemo(plazaModel, []);
  useFrame(({ scene }) => {
    if (!scene.environment && reflection.image?.height) {
      reflection.needsUpdate = true;
      scene.environment = reflection;
      scene.environmentIntensity = 0.51;
    }
  });
  useEffect(
    () => () => {
      root.traverse((o) => {
        if ("geometry" in o) (o.geometry as import("three").BufferGeometry).dispose();
      });
    },
    [root],
  );
  return <primitive object={root} />;
}
export function World({ service }: { service: GameDataService }) {
  return (
    <main className="exchange">
      <Canvas
        shadows={{ type: PCFSoftShadowMap }}
        camera={{ near: 0.035, far: 48, fov: 68 }}
        dpr={[0.7, service.settings.quality || 1.25]}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.needsUpdate = true;
        }}
      >
        <color attach="background" args={["#bfdded"]} />
        <fog attach="fog" args={["#9eb4bd", 14, 44]} />
        <hemisphereLight args={["#d2e5ff", "#f6dcba", 1.94]} />
        <directionalLight
          castShadow
          color="#ffe4bc"
          position={[-4, 10, 5]}
          intensity={3.25}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-13}
          shadow-camera-right={13}
          shadow-camera-bottom={-12}
          shadow-camera-top={12}
          shadow-bias={-0.0002}
          shadow-normalBias={0.012}
        />
        <directionalLight color="#e7f5ff" position={[7, 4, -3]} intensity={0.89} />
        <pointLight color="#ffab5a" intensity={31} distance={7} position={[0, 3.3, -6.3]} />
        <Hall />
        <Explorer service={service} />
        <Peers service={service} />
      </Canvas>
    </main>
  );
}
