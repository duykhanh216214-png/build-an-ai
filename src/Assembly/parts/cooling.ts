import { telemetry, tungsten, bronze, label } from "./precision";
import {
  T,
  type G,
  box,
  mesh,
  tube,
  group,
  pi,
  snow,
  enamel,
  ink,
  alloy,
  graphite,
  lights,
  chrome,
  copper,
  ring,
  fasten,
  pipe,
  stamp,
  zones,
  finish,
} from "./finish";
function blade() {
  const s = new T.Shape();
  s.moveTo(-5, 13);
  s.bezierCurveTo(-7, 25, -17, 38, -7, 51);
  s.quadraticCurveTo(7, 54, 20, 48);
  s.bezierCurveTo(6, 42, 5, 26, 4, 14);
  s.lineTo(-5, 13);
  const geo = new T.ExtrudeGeometry(s, {
    depth: 1.6,
    bevelEnabled: false,
    curveSegments: 7,
  });
  geo.rotateX(-pi / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(
      i,
      pos.getY(i) + pos.getX(i) * 0.31 + Math.sin(pos.getZ(i) * 0.088) * 1.2,
    );
  // Radial smoke tint moulded into the translucent fan blades.
  const dye = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const fade = T.MathUtils.smoothstep(
      Math.hypot(pos.getX(i), pos.getZ(i)),
      14,
      51,
    );
    const shade = 0.09 + 0.78 * fade;
    dye.set([shade * 0.87, shade * 0.93, shade], 3 * i);
  }
  geo.setAttribute("color", new T.BufferAttribute(dye, 3));
  geo.computeVertexNormals();
  return geo;
}
const wing = blade();
export function fan(
  g: G,
  x: number,
  y: number,
  z: number,
  size = 120,
  lit = true,
  zone = 0,
) {
  const f = group(g, x, y, z);
  const { strip: lights, blade: diffuser, halo } = zones[zone];
  if (lit)
    mesh(f, halo, new T.PlaneGeometry(169, 169), 0, 24, 0).rotation.x = -pi / 2;
  f.scale.setScalar(size / 120);
  const outer = new T.Shape();
  outer.moveTo(-52, -60);
  for (const [x, z] of [
    [52, -60],
    [60, -52],
    [60, 52],
    [52, 60],
    [-52, 60],
    [-60, 52],
    [-60, -52],
    [-52, -60],
  ])
    outer.lineTo(x, z);
  const bore = new T.Path();
  bore.absarc(0, 0, 55, 0, 2 * pi, true);
  outer.holes.push(bore);
  const plate = new T.ExtrudeGeometry(outer, {
    depth: 20,
    bevelSegments: 1,
    bevelThickness: 1,
    bevelSize: 0.65,
    curveSegments: 24,
  });
  mesh(f, snow, plate, 0, 1, 0).rotation.x = -pi / 2;
  for (let j = 0; j < 4; j++) {
    const post = group(f);
    post.rotation.y = (j * pi) / 2;
    box(post, alloy, 0, 2, 30, 5, 3, 56).rotation.y = 0.26;
    box(post, lit ? lights : graphite, 0, 12, 60.6, 79, 4, 1);
    for (let k = 0; k < 4; k++)
      box(
        post,
        k === 0 && lit ? lights : tungsten,
        30 + k * 4,
        21.9,
        54,
        2,
        1.2,
        9,
      ).rotation.y = 0.49;
    box(post, graphite, 50, 22, 50, 13, 1, 13).rotation.y = pi / 4;
  }
  fasten(f, 100, 100, 23, 3.8);
  ring(f, lit ? lights : chrome, 0, 22, 0, 58.8, 0.82);
  ring(f, graphite, 0, 21, 0, 55.7, 1.8);
  ring(f, lit ? lights : chrome, 0, 20, 0, 53.8, 1.55);
  const rotor = group(f, 0, 11, 0);
  rotor.name = "rotor";
  for (let j = 0; j < 9; j++)
    mesh(rotor, lit ? diffuser : graphite, wing.clone()).rotation.y =
      (j * pi * 2) / 9;
  finish(rotor);
  tube(f, snow, 0, 12, 0, 18, 20);
  tube(f, chrome, 0, 22, 0, 16, 1);
  tube(f, ink, 0, 23, 0, 14, 1);
  ring(f, lit ? lights : bronze, 0, 23.5, 0, 14, 0.72);
  box(f, enamel, -2.5, 23.8, 0, 2.7, 0.7, 12).rotation.y = 0.42;
  box(f, lit ? lights : alloy, 3, 23.8, 0, 2.7, 0.7, 12).rotation.y = -0.42;
  return f;
}
export function tower(g: G) {
  box(g, copper, 0, 5, 0, 49, 10, 48, 2);
  for (const s of [-1, 1])
    for (const z of [-30, -10, 10, 30]) {
      pipe(g, copper, 3.1, [
        [s * 7, 7, z * 0.58],
        [s * 31, 14, z],
        [s * 38, 28, z],
        [s * 38, 99, z],
      ]);
      tube(g, chrome, s * 38, 101, z, 3.4, 4);
    }
  for (let j = 0; j < 31; j++)
    box(g, j % 2 ? alloy : chrome, 0, 25 + j * 2.4, 0, 102, 1.05, 99);
  for (const x of [-50, 50]) box(g, snow, x, 62, 0, 3, 80, 101);
  fan(g, 0, 103, 0, 111, true, 4);
}
export function liquid(g: G, radiator = 240) {
  // The pump and roof radiator are one replaceable cooler, local to the CPU seat.
  box(g, copper, 0, 3, 0, 58, 6, 58, 2);
  box(g, graphite, 0, 9, 0, 81, 6, 81, 3);
  fasten(g, 72, 72, 13, 3);
  tube(g, snow, 0, 45, 0, 38, 66);
  ring(g, lights, 0, 75, 0, 37, 2);
  tube(g, graphite, 0, 79, 0, 35, 4);
  tube(g, ink, 0, 81, 0, 32, 2);
  ring(g, lights, 0, 82, 0, 30, 0.95);
  mesh(g, telemetry, new T.CircleGeometry(28.8, 48), 0, 82.45, 0).rotation.x =
    -pi / 2;
  for (let i = 0; i < 24; i++) {
    const a = group(g);
    a.rotation.y = (i * pi) / 12;
    box(a, tungsten, 0, 47, 37.9, 4, 52, 2);
  }
  for (const y of [22, 68, 71]) ring(g, bronze, 0, y, 0, 39, 0.75);

  const r = group(g, 123, 96, -89);
  r.rotation.x = pi / 2;
  box(r, graphite, 0, 8, 0, 268, 16, 122, 3);
  for (let j = -2; j <= 2; j++) {
    box(r, ink, j * 48, -0.6, 0, 44, 1.4, 107);
    for (let k = -6; k <= 6; k++)
      box(r, alloy, 48 * j + k * 3, -1.5, 0, 0.7, 0.8, 101);
  }
  for (const s of [-1, 1]) {
    const tag = group(r, 0, 9, s * 62);
    tag.rotation.x = (s * pi) / 2;
    box(tag, ink, 0, 0, 0, 191, 1.4, 16);
    stamp(tag, "A I O    /    " + radiator, 0, 1, 0, 110, 10, "#d5f6ff");
    for (let j = 0; j < 7; j++)
      box(tag, bronze, 61 + j * 4, 1, 0, 2, 0.9, 12).rotation.y = -0.25;
  }
  for (let j = 0; j < 99; j++)
    box(r, alloy, -121 + 2.45 * j, 16, 0, 0.65, 2, 112);
  for (const s of [-1, 1]) {
    box(r, snow, 130 * s, 10, 0, 12, 21, 122);
    box(r, snow, 0, 9, 60 * s, 255, 19, 3);
  }
  const count = Math.min(3, radiator / 120);
  const pitch = 244 / Math.floor(count);
  for (let i = 0; i < Math.floor(count); i++)
    fan(
      r,
      (i - (Math.floor(count) - 1) / 2) * pitch,
      17,
      0,
      Math.min(119, pitch - 3),
      true,
      4,
    );
  for (let i = 0; i < 2; i++) {
    const z = i * 18 - 9;
    tube(g, chrome, 42, 51, z, 6, 22).rotation.z = pi / 2;
    const path = [
      [49, 51, z],
      [67, 61, z + 2],
      [107, 102, z + 13],
      [165, 130 - i * 20, z + 17],
      [234, 136 - i * 20, z + 7],
      [252, 119 - i * 20, -27],
      [252, 111 - i * 20, -67],
    ];
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
    const up = new T.Vector3(0, 1, 0);
    for (const t of [0.021, 0.047, 0.08, 0.48, 0.89, 0.92, 0.95]) {
      const collar = tube(
        g,
        t === 0.047 || t === 0.92 ? bronze : tungsten,
        0,
        0,
        0,
        8,
        5,
      );
      collar.position.copy(curve.getPointAt(t));
      collar.quaternion.setFromUnitVectors(up, curve.getTangentAt(t));
    }
    pipe(g, alloy, 6, path);
    pipe(
      g,
      enamel,
      5.85,
      path.map(([x, y, z]) => [x, y + 1, z + 1]),
    );
    tube(g, graphite, 252, 111 - i * 20, -65, 7.8, 18).rotation.x = pi / 2;
  }
}
