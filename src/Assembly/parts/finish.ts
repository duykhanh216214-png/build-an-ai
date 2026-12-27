import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, group, tube, paint, panel } from "../../Core/shapes";
export { box, group, tube, paint, panel, T };
export type G = T.Group;
export const pi = Math.PI;
const standard = (color: string, metalness: number, roughness: number) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
export const snow = standard("#d7e1ed", 0.32, 0.34),
  enamel = standard("#fafcff", 0.16, 0.39),
  alloy = standard("#93a4ba", 0.74, 0.32),
  chrome = standard("#c4d5e7", 0.9, 0.23),
  graphite = standard("#293442", 0.54, 0.42),
  ink = standard("#0c131d", 0.09, 0.67),
  pcb = standard("#172b36", 0.35, 0.62),
  brass = standard("#e5a754", 0.75, 0.32),
  copper = standard("#b96135", 0.74, 0.38),
  rubber = standard("#303948", 0, 0.86);
// Reuse a seamless brushed grain tile. R,G are the normal slopes.
function surfaceGrain() {
  const n = 256,
    bytes = new Uint8Array(n * n * 4);
  let seed = 1789;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let y = 0; y < n; y++) {
    const grain = random() - 0.5;
    for (let x = 0; x < n; x++) {
      const k = 4 * (y * n + x),
        v = grain * 0.7 + (random() - 0.5) * 0.3;
      bytes.set([128 + 12 * (random() - 0.5), 128 + 79 * v, 255, 255], k);
    }
  }
  function tile() {
    const m = new T.DataTexture(bytes, n, n);
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.generateMipmaps = true;
    m.minFilter = T.LinearMipMapLinearFilter;
    m.magFilter = T.LinearFilter;
    m.needsUpdate = true;
    return m;
  }
  const normal = tile();
  const rough = tile();
  rough.image.data = bytes.slice();
  for (let k = 1; k < bytes.length; k += 4) rough.image.data[k] = bytes[k] + 92;
  for (const m of [alloy, graphite, snow, enamel]) {
    if (m !== snow) {
      m.normalMap = normal;
      m.normalScale.setScalar(m === alloy ? 0.28 : 0.11);
    }
    if (m === snow || m === enamel) {
      m.roughnessMap = rough;
      m.roughness *= 1.16;
    }
  }
}
surfaceGrain();
export const lights = standard("#b6c5d3", 0.1, 0.45),
  diffuser = standard("#bdcee5", 0.26, 0.3);
diffuser.vertexColors = true;
// Separate addressable zones, shared by all fans on the same controller.
const wash = paint(
  128,
  128,
  (c) => {
    const r = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [k, v] of [
      [0, "#ffffff00"],
      [0.22, "#ffffff09"],
      [0.45, "#ffffff70"],
      [0.61, "#ffffff91"],
      [0.65, "#ffffff45"],
      [1, "#ffffff00"],
    ] as const)
      r.addColorStop(k, v);
    c.fillStyle = r;
    c.fillRect(0, 0, 128, 128);
  },
  true,
) as T.MeshBasicMaterial;
wash.depthWrite = false;
wash.blending = T.AdditiveBlending;
wash.opacity = 0;
wash.side = T.DoubleSide;
wash.forceSinglePass = true;
export const zones = Array.from({ length: 5 }, (_, i) => ({
  strip: i ? lights.clone() : lights,
  blade: i ? diffuser.clone() : diffuser,
  halo: wash.clone(),
}));
lights.name = "strip";
diffuser.name = "blade";
export const glass = new T.MeshPhysicalMaterial({
  transparent: true,
  color: "#94c1df",
  metalness: 0.1,
  roughness: 0.11,
  opacity: 0.13,
  depthWrite: false,
  side: T.DoubleSide,
  clearcoat: 1,
  envMapIntensity: 1.7,
});
glass.forceSinglePass = true;
// Shared micrograin normal map for satin powder coat.
const bytes = new Uint8Array(128 * 128 * 4);
for (let i = 0; i < bytes.length; i += 4) {
  bytes[i] = 122 + ((i * 13) % 17);
  bytes[i + 1] = 121 + ((i * i) % 19);
  bytes[i + 2] = 255;
  bytes[i + 3] = 255;
}
const normal = new T.DataTexture(bytes, 128, 128);
normal.needsUpdate = true;
normal.wrapS = normal.wrapT = T.RepeatWrapping;
normal.repeat.set(4, 4);
snow.normalMap = normal;
snow.normalScale.set(0.32, 0.32);
const brushed = paint(256, 256, (c) => {
  let seed = 42;
  function noise() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  for (let y = 0; y < 256; y++) {
    const k = Math.round(187 + noise() * 65);
    c.fillStyle = "rgb(" + k + "," + k + "," + k + ")";
    c.fillRect(0, y, 256, 1);
  }
}) as T.MeshStandardMaterial;
brushed.map!.colorSpace = T.NoColorSpace;
brushed.map!.wrapS = brushed.map!.wrapT = T.RepeatWrapping;
brushed.map!.repeat.set(1, 2);
for (const m of [alloy, graphite, chrome]) m.roughnessMap = brushed.map;

export function mesh(
  g: G,
  m: T.Material,
  geo: T.BufferGeometry,
  x = 0,
  y = 0,
  z = 0,
) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
export function ring(
  g: G,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
) {
  const o = mesh(g, m, new T.TorusGeometry(r, t, 6, 48), x, y, z);
  o.rotation.x = pi / 2;
  return o;
}
export function pipe(g: G, m: T.Material, r: number, path: number[][]) {
  return mesh(
    g,
    m,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z))),
      30,
      r,
      9,
      false,
    ),
  );
}
export function bolt(g: G, x: number, y: number, z: number, r = 2.4) {
  mesh(g, alloy, new T.CylinderGeometry(r * 0.86, r, 1.2, 10), x, y, z);
  mesh(
    g,
    ink,
    new T.CylinderGeometry(r * 0.42, r * 0.42, 0.35, 6),
    x,
    y + 0.61,
    z,
  );
}
export function fasten(g: G, w: number, d: number, y: number, r = 2.4) {
  for (const x of [-w / 2, w / 2])
    for (const z of [-d / 2, d / 2]) bolt(g, x, y, z, r);
}
const prints = new Map<string, T.Material>();
export function stamp(
  g: G,
  t: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  color = "#253246",
) {
  const k = t + color;
  if (!prints.has(k)) {
    const m = paint(
      512,
      96,
      (c) => {
        c.fillStyle = color;
        c.font = "900 76px sans-serif";
        c.textAlign = "center";
        c.fillText(t, 256, 76, 506);
      },
      true,
    );
    m.depthWrite = false;
    prints.set(k, m);
  }
  const o = panel(g, prints.get(k)!, x, y, z, w, d);
  o.rotation.x = -pi / 2;
  return o;
}
export function meshSheet() {
  const m = paint(512, 512, (c) => {
    c.fillStyle = "#bac6d5";
    c.fillRect(0, 0, 512, 512);
    c.globalCompositeOperation = "destination-out";
    for (let j = 0; j <= 32; j++)
      for (let i = 0; i <= 32; i++) {
        c.beginPath();
        c.arc(i * 16 + (j % 2) * 8, j * 16, 6.7, 0, pi * 2);
        c.fill();
      }
  }) as T.MeshStandardMaterial;
  m.alphaTest = 0.48;
  m.side = T.DoubleSide;
  m.metalness = 0.44;
  m.roughness = 0.48;
  return m;
}
export const grille = meshSheet();
// Flatten static groups by finish, but preserve independent rotating fan assemblies.
export function finish(g: G) {
  const groups = new Map<T.Material, T.BufferGeometry[]>(),
    moving: T.Group[] = [];
  g.updateWorldMatrix(true, true);
  const inverse = g.matrixWorld.clone().invert();
  const visit = (obj: T.Object3D) => {
    if (obj.name === "rotor") {
      moving.push(obj as G);
      return;
    }
    if (obj instanceof T.Mesh) {
      const m = obj.material as T.Material;
      const geo = obj.geometry.index
        ? obj.geometry.toNonIndexed()
        : obj.geometry;
      geo.applyMatrix4(
        new T.Matrix4().multiplyMatrices(inverse, obj.matrixWorld),
      );
      if (!groups.has(m)) groups.set(m, []);
      groups.get(m)!.push(geo);
    }
    obj.children.forEach(visit);
  };
  g.children.forEach(visit);
  for (const rotor of moving)
    inverse
      .clone()
      .multiply(rotor.matrixWorld)
      .decompose(rotor.position, rotor.quaternion, rotor.scale);
  g.clear();
  for (const [material, geos] of groups) {
    // Store the sub-centimetre fittings at the end of each material batch.
    // Distant views draw a prefix of the same GPU buffer.
    const primary: T.BufferGeometry[] = [],
      small: T.BufferGeometry[] = [];
    let coarse = 0;
    for (const geo of geos) {
      geo.computeBoundingSphere();
      if (geo.boundingSphere!.radius < 4.9) small.push(geo);
      else {
        primary.push(geo);
        coarse += geo.attributes.position.count;
      }
    }
    const o = mesh(
      g,
      material,
      geos.length === 1 ? geos[0] : mergeGeometries([...primary, ...small]),
    );
    if (small.length) o.geometry.userData.coarse = coarse;
    o.receiveShadow = !material.transparent;
    o.castShadow =
      !material.transparent && material !== lights && material !== grille;
  }
  for (const o of moving) g.add(o);
  return g;
}
