import { liquidCooler } from "../Assembly/system";
import { updatePump } from "./parts/precision";
import { useEffect, useMemo } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  EquirectangularReflectionMapping,
  SRGBColorSpace,
  Color,
  MathUtils,
  Object3D,
} from "three";
import type { Game } from "../Core/Game";
import { zones, snow, enamel, glass } from "./parts/finish";
export const palette = [
  "#91e4ff",
  "#a289ff",
  "#ff779a",
  "#ffa745",
  "#73ffdb",
  "rainbow",
];
export const rgb = new Color();
export function StudioLights({ game: g }: { game: Game }) {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const keyTarget = useMemo(() => {
    const obj = new Object3D();
    obj.position.set(-1.63, 1.05, -3.168);
    obj.updateMatrixWorld();
    return obj;
  }, []);
  const env = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const c = canvas.getContext("2d")!;
    c.scale(2, 2);
    const grad = c.createLinearGradient(0, 0, 0, 256);
    ["#a0b5cc", "#364256", "#74899f", "#202834", "#485360"].forEach(
      (color, i) => grad.addColorStop(i / 4, color),
    );
    c.fillStyle = grad;
    c.fillRect(0, 0, 512, 256);
    for (const x of [30, 100, 254, 396]) {
      c.fillStyle = "#f9fcff";
      c.fillRect(x, 34, x === 100 ? 97 : 24, 70);
      c.fillStyle = "#c3d8ea";
      c.fillRect(x, 119, 86, 5);
    }
    // Low strip softboxes create moving highlights on chamfers when orbiting.
    for (const x of [5, 79, 291, 421]) {
      c.fillStyle = "#10161d";
      c.fillRect(x, 117, 31, 85);
      c.fillStyle = x === 291 ? "#ffe0bc" : "#cce4ff";
      c.fillRect(x + 4, 123, 7, 62);
      c.fillStyle = "#f6ffff";
      c.fillRect(x + 14, 121, 2, 60);
    }
    // Window lattice and the warm bench reflector break up broad glass highlights.
    c.fillStyle = "#384250";
    for (let i = 0; i <= 5; i++) c.fillRect(100 + i * 19, 34, 2, 71);
    for (let j = 0; j < 3; j++) c.fillRect(100, 45 + j * 24, 97, 2);
    const rim = c.createLinearGradient(304, 60, 304, 124);
    rim.addColorStop(0, "#f09b4600");
    rim.addColorStop(0.65, "#ffc17e");
    rim.addColorStop(1, "#462b19");
    c.fillStyle = rim;
    c.fillRect(304, 60, 69, 64);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = "#fff2cd";
      c.fillRect(20 + 118 * i, 16, 92, 4);
    }
    const map = new CanvasTexture(canvas);
    map.mapping = EquirectangularReflectionMapping;
    map.colorSpace = SRGBColorSpace;
    return map;
  }, []);
  useEffect(
    () => () => {
      env.dispose();
    },
    [env],
  );
  const dark = g.studio.graphite && !g.catalogView.active;
  useEffect(() => {
    snow.color.set(dark ? "#303b4b" : "#d7e1ed");
    enamel.color.set(dark ? "#202b39" : "#fafcff");
    zones.forEach(({ strip, blade }) => {
      strip.color.set(dark ? "#555869" : "#c0ccdc");
      blade.color.set(dark ? "#394355" : "#8392a6");
    });
    glass.opacity = dark ? 0.095 : 0.13;
  }, [dark]);
  const on = g.studio.active || g.catalogView.active;
  useEffect(() => {
    scene.environment = env;
    scene.environmentIntensity = on ? 0.86 : 0.47;
    gl.shadowMap.needsUpdate = true;
  }, [
    on,
    scene,
    gl,
    g.studio.solo,
    g.catalogView.product,
    g.view.focus,
    g.view.monitor,
    env,
  ]);
  useFrame(({ clock }) => {
    if (g.paused || g.tab) return;
    const { rpm, seconds } = g.supply,
      boot = g.data.pc.boot,
      n = g.studio.rgb;
    if (n === 5) rgb.setHSL((clock.elapsedTime * 0.029) % 1, 0.95, 0.55);
    else rgb.set(palette[n]);
    if (liquidCooler(g.data.pc.mounted.cooler))
      updatePump(boot.stage !== "off", g.supply.temperature, rpm);
    const power =
      boot.stage === "off"
        ? 0
        : MathUtils.clamp(rpm / 900, 0, 1) *
          (boot.stage === "post" ? 1 + 0.35 * Math.sin(seconds * 6) : 1);
    illuminate(zones, n, power, clock.elapsedTime);
  });
  if (!on) return null;
  return (
    <>
      <hemisphereLight args={["#edf5ff", "#aebacf", 0.57]} />
      <directionalLight
        target={keyTarget}
        castShadow
        shadow-camera-near={0.35}
        shadow-camera-far={4}
        shadow-normalBias={0.0008}
        shadow-bias={-0.00015}
        shadow-camera-left={-0.42}
        shadow-camera-right={0.42}
        shadow-camera-bottom={-0.42}
        shadow-camera-top={0.42}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={3}
        position={[-0.86, 2.8, -4.14]}
        intensity={2.08}
        color="#f4faff"
      />
      <directionalLight
        position={[-6, 2, -2]}
        color="#c1ddff"
        intensity={0.62}
      />
      <directionalLight
        position={[2, -4, 1]}
        intensity={1.55}
        color="#e9efff"
      />
    </>
  );
}

export function illuminate(
  channels: typeof zones,
  n: number,
  power: number,
  elapsed: number,
) {
  channels.forEach(({ strip, blade, halo }, i) => {
    const col = strip.emissive;
    if (n === 5) col.setHSL((elapsed * 0.029 + i * 0.19) % 1, 1, 0.505);
    else col.set(palette[n]);
    strip.emissiveIntensity = power * 1.85;
    blade.emissive.copy(col);
    blade.emissiveIntensity = power * 1.03;
    halo.color.copy(col);
    halo.opacity = power * 0.73;
  });
}
