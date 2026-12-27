import { pose, physical } from "../Workshop/geometry";
import { BuilderTower } from "./BuilderTower";
import { useEffect, useMemo, useState, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { box, tube, batch, group } from "../Core/shapes";
import { palette } from "../Assembly/StudioLights";
import { liquidCooler, part } from "../Assembly/system";
import type { Game } from "../Core/Game";
import { current, desks, profile } from "./model";
import { depth, spaces } from "./layout";

const carbon = "#17212e",
  black = "#090d13",
  slate = "#374253",
  steel = "#8799ae",
  amber = "#fe9630",
  white = "#ffffff",
  q = Math.PI / 2;
function prototype(draw: (g: T.Group) => void) {
  const g = new T.Group();
  draw(g);
  batch(g);
  return (g.children.find((x) => x instanceof T.Mesh) as T.Mesh).geometry;
}
// Reusable batches, local units in metres. The coloured electronics are populated
// by the actual slot map. We never instantiate full Builder assets per bay.
function geometry() {
  return {
    annex: prototype((g) => {
      box(g, "#636975", 0, -0.05, 0, 8, 0.1, 4);
      box(g, carbon, 0, 3.83, 0, 8, 0.08, 4);
      for (const s of [-1, 1]) {
        box(g, slate, 4 * s, 1.9, 0, 0.08, 3.8, 4);
        for (let j = 0; j < 8; j++)
          box(g, carbon, 3.92 * s, 1.6, -2 + 0.5 * j, 0.12, 3.2, 0.04);
        box(g, steel, 3.8 * s, 3.2, 0, 0.21, 0.24, 4);
        box(g, amber, 3.68 * s, 3.15, 0, 0.03, 0.04, 4);
        box(g, amber, 2.26 * s, 0.001, 0, 0.05, 0.002, 4);
        box(g, carbon, 1.97 * s, 0.001, 0, 0.25, 0.002, 4);
        for (let j = 0; j < 30; j++)
          box(
            g,
            steel,
            1.97 * s,
            0.003,
            -1.96 + j * 0.133,
            0.215,
            0.002,
            0.026,
          );
        box(g, slate, 0, 3.4, s, 7.9, 0.19, 0.34);
        box(g, white, 0, 3.3, s, 4, 0.04, 0.23);
      }
    }),
    base: prototype((g) => {
      box(g, carbon, 0, -0.47, 0, 0.69, 0.75, 0.44, 0.008);
      for (let j = 0; j < 4; j++) {
        box(g, slate, 0, -0.18 - j * 0.172, 0.224, 0.658, 0.155, 0.016, 0.003);
        box(g, black, 0, -0.147 - j * 0.172, 0.24, 0.535, 0.042, 0.021);
        box(g, steel, 0, -0.135 - j * 0.172, 0.253, 0.52, 0.012, 0.012);
      }
      for (const s of [-1, 1]) {
        box(g, black, 0.35 * s, -0.43, 0, 0.036, 0.87, 0.47);
        box(g, amber, 0.35 * s, -0.43, 0.239, 0.015, 0.87, 0.01);
        box(g, black, 0.35 * s, 0.01, 0, 0.035, 0.055, 0.47);
      }
      box(g, black, 0, -0.863, 0, 0.733, 0.032, 0.514);
    }),
    shelf: prototype((g) => {
      box(g, slate, 0, -0.043, 0, 0.735, 0.076, 0.51, 0.006);
      box(g, black, 0, -0.009, 0, 0.688, 0.019, 0.467);
      box(g, carbon, 0, -0.042, 0.257, 0.724, 0.057, 0.012);
      for (const s of [-1, 1]) {
        box(g, amber, 0.349 * s, -0.044, 0.265, 0.034, 0.058, 0.005);
        box(g, slate, 0.35 * s, 0.29, -0.23, 0.034, 0.69, 0.034);
        box(g, steel, 0.35 * s, 0.292, -0.209, 0.008, 0.685, 0.01);
        for (let i = 0; i < 4; i++)
          box(
            g,
            steel,
            (0.228 + i * 0.023) * s,
            -0.044,
            0.266,
            0.009,
            0.025,
            0.004,
          );
      }
      box(g, carbon, 0, 0.595, -0.228, 0.716, 0.04, 0.03);
    }),
    band: prototype((g) => box(g, white, 0, -0.041, 0.266, 0.4, 0.01, 0.005)),
    case: prototype((g) => {
      box(g, white, 0, 0.292, -0.142, 0.544, 0.531, 0.023, 0.004);
      box(g, white, -0.263, 0.29, 0, 0.018, 0.527, 0.297);
      for (const s of [-1, 1]) {
        box(g, white, 0, 0.29 + s * 0.268, 0, 0.557, 0.025, 0.313, 0.006);
        box(g, white, 0.266, 0.29, s * 0.144, 0.02, 0.523, 0.019);
        box(g, white, 0.192 * s, 0.012, 0, 0.098, 0.024, 0.266);
      }
    }),
    inner: prototype((g) => {
      box(g, carbon, 0, 0.29, -0.125, 0.508, 0.499, 0.009);
      box(g, slate, 0.099, 0.29, -0.113, 0.032, 0.496, 0.015);
      for (let i = 0; i < 12; i++) {
        box(g, black, -0.246, 0.102 + i * 0.019, 0, 0.012, 0.01, 0.248);
        box(g, black, -0.174 + i * 0.032, 0.563, 0, 0.012, 0.005, 0.214);
      }
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          tube(
            g,
            steel,
            0.26 * s,
            0.29 + 0.268 * t,
            0.158,
            0.005,
            0.003,
          ).rotation.x = q;
    }),
    board: prototype((g) => {
      box(g, "#1d343e", -0.069, 0.336, -0.092, 0.324, 0.34, 0.018);
      for (let k = 0; k < 6; k++) {
        box(g, steel, -0.135, 0.223 - k * 0.009, -0.08, 0.182, 0.004, 0.01);
        box(g, black, 0.002 + 0.013 * k, 0.38, -0.078, 0.01, 0.18, 0.01);
      }
      box(g, "#485666", -0.208, 0.41, -0.061, 0.053, 0.148, 0.047);
      for (let i = 0; i < 7; i++)
        box(g, steel, -0.225 + 0.006 * i, 0.409, -0.036, 0.003, 0.114, 0.004);
      box(g, black, -0.098, 0.385, -0.074, 0.084, 0.084, 0.019);
      box(g, steel, -0.098, 0.385, -0.06, 0.07, 0.07, 0.011);
      box(g, slate, -0.105, 0.472, -0.056, 0.14, 0.031, 0.036);
    }),
    unit: prototype((g) => box(g, white, 0, 0, 0, 1, 1, 1)),
    gpu: prototype((g) => {
      box(g, black, 0, 0, 0, 0.34, 0.067, 0.21, 0.005);
      for (let k = 0; k < 32; k++)
        box(g, steel, -0.154 + 0.01 * k, 0.004, 0.104, 0.004, 0.02, 0.007);
      box(g, slate, 0, 0.028, 0.104, 0.335, 0.014, 0.009);
      box(g, slate, 0, -0.027, 0.104, 0.335, 0.013, 0.009);
      for (let i = 0; i < 3; i++)
        tube(g, black, -0.11 + i * 0.11, -0.035, 0, 0.05, 0.005);
    }),
    fan: prototype((g) => {
      box(g, carbon, 0, 0, -0.016, 0.134, 0.134, 0.023, 0.008);
      tube(g, black, 0, 0, 0, 0.064, 0.011).rotation.x = q;
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          tube(g, steel, s * 0.059, t * 0.059, -0.001, 0.003, 0.01).rotation.x =
            q;
      tube(g, carbon, 0, 0, 0.012, 0.021, 0.015).rotation.x = q;
      tube(g, steel, 0, 0, 0.02, 0.011, 0.003).rotation.x = q;
    }),
    blade: prototype((g) => {
      for (let j = 0; j < 9; j++) {
        const h = group(g);
        h.rotation.z = (2 * Math.PI * j) / 9;
        const b = box(h, "#b3cbdd", 0.035, 0, 0.007, 0.043, 0.017, 0.005);
        b.rotation.z = 0.48;
        b.rotation.x = 0.28;
      }
    }),
    ring: new T.RingGeometry(0.056, 0.062, 40).translate(0, 0, 0.011),
    glass: new T.BoxGeometry(0.545, 0.514, 0.003).translate(0, 0.292, 0.154),
  };
}
type Shape = keyof ReturnType<typeof geometry>;
let objects: ReturnType<typeof geometry>;
const steelMat = new T.MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.37,
  roughness: 0.47,
});
const led = new T.MeshBasicMaterial({ side: T.DoubleSide });
const glass = new T.MeshStandardMaterial({
  transparent: true,
  opacity: 0.135,
  depthWrite: false,
  metalness: 0.56,
  roughness: 0.18,
  color: "#bbd8ff",
});
const time = { value: 0 };
const moving = new T.MeshBasicMaterial({ vertexColors: true });
moving.onBeforeCompile = (shader) => {
  shader.uniforms.fanTime = time;
  shader.vertexShader =
    "uniform float fanTime;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nfloat a=fanTime*6.;transformed.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;",
    );
};
function build(game: Game, visibleDesk: boolean, close: Set<number>) {
  const d = game.data,
    count = d.fleet.bays,
    all = spaces(count);
  const map = new Map(desks(d).map((x) => [x.bay, x]));
  const bins = new Map<
    string,
    {
      geo: T.BufferGeometry;
      mat: T.Material;
      transforms: T.Matrix4[];
      colors: T.Color[];
    }
  >();
  objects ??= geometry();
  const base = new T.Matrix4(),
    local = new T.Matrix4();
  function put(
    shape: Shape,
    c = white,
    x = 0,
    y = 0,
    z = 0,
    w = 1,
    h = w,
    l = w,
    mat: T.Material = steelMat,
  ) {
    const key = shape + mat.id;
    let v = bins.get(key);
    if (!v)
      bins.set(
        key,
        (v = { geo: objects[shape], mat, transforms: [], colors: [] }),
      );
    local.makeScale(w, h, l).setPosition(x, y, z);
    v.transforms.push(new T.Matrix4().multiplyMatrices(base, local));
    v.colors.push(new T.Color(c));
  }
  for (let k = 0; k < depth(count); k += 4) put("annex", white, 0, 0, k + 6);
  const focus = current(d);
  for (let i = 0; i < count; i++) {
    const b = all[i],
      x = map.get(i);
    base.makeRotationY(b.yaw).setPosition(b.x, b.y, b.z);
    if (i) {
      if ((i - 1) % 12 < 4) put("base");
      put("shelf");
    }
    if (x && pose(d, x).state === "held") continue;
    if (visibleDesk && (x?.id === focus || (x && pose(d, x).support === 0)))
      continue;
    const selected = x?.id === focus;
    if (i)
      put(
        "band",
        selected ? amber : x ? steel : "#52bca4",
        0,
        0,
        0,
        1,
        1,
        1,
        led,
      );
    if (x) {
      const p = pose(d, x);
      base.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z);
    }
    if (selected) {
      for (const s of [-1, 1]) {
        put("unit", amber, 0, 0.005, 0.201 * s, 0.638, 0.009, 0.009, led);
        put("unit", amber, 0.316 * s, 0.005, 0, 0.009, 0.009, 0.401, led);
      }
    }
    if (!x) continue;
    const state = x.stored ?? d,
      pc = state.pc,
      m = pc.mounted;
    const frame = part(m.frame);
    if (frame?.type !== "Case") {
      put("unit", slate, 0, 0.016, 0, 0.53, 0.025, 0.283);
      for (let k = 0; k < 2; k++)
        put(
          "unit",
          steel,
          0,
          0.031,
          0,
          k ? 0.009 : 0.094,
          0.005,
          k ? 0.094 : 0.009,
        );
      continue;
    }
    if (close.has(i)) continue;
    const size =
      frame.size === "Mini" ? 0.825 : frame.size === "Full" ? 1.065 : 1;
    base.scale(new T.Vector3(size, size, size));
    const on = pc.boot.stage !== "off",
      shade = x.graphite === false ? "#dce6ee" : "#394253";
    const color = (k = 0) =>
      !on
        ? "#40505d"
        : x.rgb !== undefined && x.rgb < 5
          ? palette[x.rgb]
          : ["#66edff", "#ad80ff", "#fb85c1", "#80f3b7"][k % 4];
    put("case", shade);
    put("inner");
    if (!pc.open) put("glass", white, 0, 0, 0, 1, 1, 1, glass);
    function rotor(x: number, y: number, z: number, f: number, k: number) {
      put("fan", white, x, y, z, f);
      put(
        "blade",
        on ? color(k) : "#6a717c",
        x,
        y,
        z,
        f,
        f,
        f,
        on ? moving : steelMat,
      );
      put("ring", color(k), x, y, z, f, f, f, led);
    }
    const fans = frame.included,
      n = Math.min(3, fans);
    for (let j = 0; j < n; j++)
      rotor(0.176, 0.292 + (j - (n - 1) / 2) * 0.15, -0.04, 1.04, j);
    for (let j = 3; j < fans; j++)
      rotor(-0.183 + 0.102 * (j - 3), 0.479, 0.056, 0.687, j);
    if (m.board) put("board");
    if (m.cpu) put("unit", steel, -0.097, 0.385, -0.048, 0.059, 0.059, 0.012);
    if (m.pad)
      put("unit", "#a2765b", -0.097, 0.385, -0.039, 0.051, 0.051, 0.004);
    if (m.cooler) {
      if (liquidCooler(m.cooler)) {
        put("unit", slate, -0.098, 0.385, -0.012, 0.101, 0.101, 0.126);
        put("ring", color(2), -0.098, 0.385, 0.05, 0.74, 0.74, 0.74, led);
      } else rotor(-0.098, 0.378, 0.052, 0.95, 3);
    }
    if (m.fan) rotor(-0.203, 0.39, 0.029, 0.59, 1);
    for (const [k, key] of [m.ram1, m.ram2].entries()) {
      const ram = part(key);
      if (ram?.type === "RAM")
        for (let j = 0; j < ram.sticks; j++) {
          const sx = 0.002 + (k * 2 + j) * 0.018;
          put("unit", slate, sx, 0.374, -0.033, 0.015, 0.167, 0.078);
          put("unit", color(k), sx, 0.374, 0.008, 0.008, 0.157, 0.004, led);
        }
    }
    const gpu = part(m.gpu);
    if (gpu?.type === "GPU") {
      const w = Math.min(1.25, 0.48 + gpu.length / 500);
      put("gpu", white, -0.245 + 0.17 * w, 0.225, 0.006, w, 1, 1);
      put(
        "unit",
        color(1),
        -0.245 + 0.17 * w,
        0.203,
        0.117,
        0.308 * w,
        0.006,
        0.004,
        led,
      );
    }
    if (m.power) {
      put("unit", carbon, -0.14, 0.089, 0, 0.215, 0.107, 0.254);
      put("unit", steel, -0.141, 0.092, 0.129, 0.172, 0.068, 0.004);
      put("unit", black, -0.141, 0.09, 0.132, 0.161, 0.055, 0.005);
      for (let k = 0; k < 5; k++)
        put(
          "unit",
          steel,
          -0.197,
          0.07 + k * 0.009,
          0.136,
          0.035,
          0.003,
          0.002,
        );
    }
    if (m.nic) put("unit", "#406677", -0.17, 0.168, 0.02, 0.145, 0.017, 0.135);
    if (m.m2)
      put("unit", "#c09971", -0.107, 0.292, -0.068, 0.118, 0.026, 0.012);
    if (m.sata) put("unit", steel, 0.15, 0.058, 0.05, 0.131, 0.022, 0.12);
    if (m.hdd) put("unit", slate, 0.15, 0.092, 0.05, 0.151, 0.035, 0.12);
    put(
      "unit",
      on
        ? (game.online?.visiting ? game.online.activity[x.id]?.online : profile(state)?.rate)
          ? "#67ffae"
          : "#62dcff"
        : pc.boot.psu
          ? amber
          : carbon,
      0.182,
      0.56,
      0.16,
      0.051,
      0.007,
      0.002,
      led,
    );
  }
  const root = new T.Group();
  for (const v of bins.values()) {
    const mesh = new T.InstancedMesh(v.geo, v.mat, v.colors.length);
    v.transforms.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, v.colors[i]);
    });
    mesh.castShadow = v.mat === steelMat && v.geo !== objects.annex;
    mesh.receiveShadow = v.mat === steelMat;
    root.add(mesh);
  }
  return root;
}
export function Racks({ game: g }: { game: Game }) {
  const desk = g.view.focus === "desk" && g.tab !== "fleet";
  const gl = useThree((s) => s.gl);
  const d = g.data;
  const key = [
    current(d),
    d.fleet.bays,
    ...desks(d).map((x) => {
      const state = x.stored ?? d,
        { mounted, open, boot } = state.pc;
      return [
        x.id,
        x.bay,
        JSON.stringify(pose(d, x)),
        x.graphite,
        x.rgb,
        JSON.stringify(mounted),
        open,
        boot.psu,
        boot.stage,
        g.online?.visiting ? g.online.activity[x.id]?.online : !!profile(state)?.rate,
      ].join("/");
    }),
  ].join("|");
  // Let the selected PC keep every detail even when zoomed out. Different
  // enter/exit radii prevent rapid swapping at the edge of a shelf.
  const [near, setNear] = useState<number[]>([]);
  const previous = useRef("");

  const focused = d.fleet.byId[current(d)]?.bay;
  const close = new Set(near);
  if (focused !== undefined) close.add(focused);
  useFrame(({ camera }) => {
    const next: number[] = [];
    for (const x of desks(g.data)) {
      if (!(x.stored ?? g.data).pc.mounted.frame) continue;
      const b = pose(g.data, x),
        p = camera.position;
      const dist =
        (p.x - b.x) ** 2 + (p.y - b.y - 0.28) ** 2 + (p.z - b.z) ** 2;
      if (dist < (near.includes(x.bay) ? 3.25 : 2.8) ** 2) next.push(x.bay);
    }
    const token = next.join(",");
    if (token !== previous.current) {
      previous.current = token;
      setNear(next);
    }
  });
  const group = useMemo(() => build(g, desk, close), [key, desk, near]);
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    return () => {
      for (const mesh of group.children) (mesh as T.InstancedMesh).dispose();
    };
  }, [gl, group]);
  useFrame(({ clock }) => {
    if (!g.paused) time.value = clock.elapsedTime;
  });
  return (
    <>
      <primitive object={group} dispose={null} />
      {desks(d).map((x) => {
        const pc = (x.stored ?? d).pc;
        if (
          pose(d, x).state === "held" ||
          !close.has(x.bay) ||
          !pc.mounted.frame ||
          (desk && (pose(d, x).support === 0 || x.id === current(d)))
        )
          return null;
        return (
          <BuilderTower
            key={x.id}
            game={g}
            desk={x}
            bay={physical(pose(d, x))}
            pc={pc}
          />
        );
      })}
    </>
  );
}
