import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  box,
  group,
  panel,
  tube,
  paint,
  ball,
  shadow,
  glow,
  type Paint,
} from "../Core/shapes";
export { T, box, group, panel, tube, paint, ball, shadow, glow, type Paint };
export type G = T.Group;
export const q = Math.PI / 2;
export const metal = (color: string, m = 0.49, r = 0.36) =>
  new T.MeshStandardMaterial({ color, metalness: m, roughness: r });
export const coal = metal("#1c2837"),
  al = metal("#b3bdc5", 0.73, 0.3),
  black = metal("#101822", 0.18, 0.56),
  slate = metal("#354452"),
  orange = metal("#f27924", 0.27),
  ivory = metal("#dee0d9", 0.16),
  blue = metal("#1769aa", 0.34),
  rust = metal("#ae4123", 0.31),
  rubber = metal("#15191f", 0, 0.86),
  chrome = metal("#dee5ec", 0.8, 0.19);
export const frost = glow("#e2f3ff"),
  warm = glow("#fff1ce"),
  amber = glow("#ff8d33"),
  cyan = glow("#5cdaff");
export const glass = new T.MeshPhysicalMaterial({
  transparent: true,
  color: "#9dc5dc",
  opacity: 0.19,
  metalness: 0.55,
  roughness: 0.14,
  clearcoat: 1,
  depthWrite: false,
  side: T.DoubleSide,
});
const tex = new T.TextureLoader();
export function surface(
  id: string,
  repeatX: number,
  repeatY: number,
  color: string,
  r = 0.9,
  m = 0.05,
) {
  const get = (suffix: string) => {
    const a = tex.load("./surfaces/" + id + suffix + ".webp");
    if (!suffix) a.colorSpace = T.SRGBColorSpace;
    a.wrapS = a.wrapT = T.RepeatWrapping;
    a.repeat.set(repeatX, repeatY);
    a.anisotropy = 4;
    return a;
  };
  const packed = get("_arm");
  return new T.MeshStandardMaterial({
    map: get(""),
    normalMap: get("_nor_gl"),
    normalScale: new T.Vector2(0.68, 0.68),
    roughnessMap: packed,
    aoMap: packed,
    aoMapIntensity: 0.75,
    roughness: r,
    metalness: m,
    color,
  });
}
export const oak = surface("oak", 1, 1, "#ffdab0", 0.69),
  steel = surface("steel", 1, 1, "#a6bac2", 0.81, 0.42);
export const yard = tex.load("./surfaces/yard.webp");
yard.colorSpace = T.SRGBColorSpace;
export function geo(
  g: G,
  m: T.Material,
  geometry: T.BufferGeometry,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new T.Mesh(geometry, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
export function cable(g: G, m: T.Material, r: number, ...path: number[][]) {
  const line = new T.CatmullRomCurve3(
    path.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  return geo(
    g,
    m,
    new T.TubeGeometry(line, Math.max(7, path.length * 3), r, 7),
    0,
    0,
    0,
  );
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
  return geo(g, m, new T.TorusGeometry(r, t, 6, 28), x, y, z);
}
export function screw(g: G, x: number, y: number, z: number, r = 0.012) {
  geo(g, al, new T.CylinderGeometry(r, r, 0.009, 6), x, y, z).rotation.x = q;
  box(g, black, x, y, z + 0.005, r * 1.25, 0.003, 0.002).rotation.z = 0.48;
}
// Shared sign atlas. Guard bands keep adjacent labels out of the filtered mip levels.
const size = 2048;
function sheet() {
  const material = paint(size, size, () => {}) as T.MeshStandardMaterial;
  return { material, x: 0, y: 0 };
}
let atlas = sheet();
const tiles = new Map<
  string,
  { m: T.Material; x: number; y: number; w: number }
>();
const signs = new Map<string, T.Material>();
export function badge(
  g: G,
  t: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg = "#111a23",
  fg = "#f4f4eb",
  lit = false,
) {
  const k = [t, bg, fg, lit, w / h].join("/");
  if (!lit && bg !== "transparent") {
    if (!tiles.has(k)) {
      const width = Math.min(976, Math.max(80, Math.round((w / h) * 88)));
      if (atlas.x + width + 24 > size) {
        atlas.x = 0;
        atlas.y += 112;
      }
      if (atlas.y + 112 > size) atlas = sheet();
      const map = atlas.material.map!;
      const c = (map.image as HTMLCanvasElement).getContext("2d")!;
      const left = atlas.x + 12,
        top = atlas.y + 12;
      c.fillStyle = bg;
      c.fillRect(atlas.x, atlas.y, width + 24, 112);
      c.fillStyle = fg;
      c.font = "900 66px sans-serif";
      c.textAlign = "center";
      c.fillText(t, left + width / 2, top + 68, width * 0.93);
      map.needsUpdate = true;
      tiles.set(k, { m: atlas.material, x: left, y: top, w: width });
      atlas.x += width + 24;
    }
    const tile = tiles.get(k)!;
    const quad = panel(g, tile.m, x, y, z, w, h);
    const uv = quad.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (tile.x + uv.getX(i) * tile.w) / size,
        1 - (tile.y + (1 - uv.getY(i)) * 88) / size,
      );
    return quad;
  }
  if (!signs.has(k)) {
    const width = Math.min(1024, Math.max(128, Math.round((w / h) * 96)));
    const s = paint(
      width,
      96,
      (c) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, width, 96);
        c.fillStyle = fg;
        c.font = "900 72px sans-serif";
        c.textAlign = "center";
        c.fillText(t, width / 2, 74, width * 0.93);
      },
      lit,
    );
    s.transparent = bg === "transparent";
    signs.set(k, s);
  }
  return panel(g, signs.get(k)!, x, y, z, w, h);
}
const halo = paint(
  128,
  128,
  (c) => {
    const r = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "#ffeab878");
    r.addColorStop(0.33, "#ffc46932");
    r.addColorStop(1, "#ffa94b00");
    c.fillStyle = r;
    c.fillRect(0, 0, 128, 128);
  },
  true,
);
halo.depthWrite = false;
halo.blending = T.AdditiveBlending;
export function bloom(
  g: G,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  return panel(g, halo, x, y, z, w, h);
}
// Collapse static details by material in local coordinates. Keep signs and glass out of shadow passes.
export function bake(root: G) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    groups = new Map<T.Material, Map<number, T.BufferGeometry[]>>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material,
      flags =
        Number(o.castShadow && !m.transparent && !m.isMeshBasicMaterial) +
        2 * Number(o.receiveShadow && !m.isMeshBasicMaterial);
    if (!groups.has(m)) groups.set(m, new Map());
    const flagsMap = groups.get(m)!;
    if (!flagsMap.has(flags)) flagsMap.set(flags, []);
    const geom = o.geometry.index
      ? o.geometry.toNonIndexed()
      : o.geometry.clone();
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    flagsMap.get(flags)!.push(geom);
  });
  root.clear();
  for (const [m, sets] of groups)
    for (const [flags, geos] of sets) {
      const obj = new T.Mesh(
        geos.length > 1 ? mergeGeometries(geos) : geos[0],
        m,
      );
      obj.castShadow = !!(flags & 1);
      obj.receiveShadow = !!(flags & 2);
      // Keep the exterior and wall maps behind the opaque fixtures in the depth pass.
      const map = (m as T.MeshStandardMaterial).map;
      obj.renderOrder = map === yard ? 8 : map && map.repeat.x > 1 ? 3 : 0;
      obj.matrixAutoUpdate = false;
      root.add(obj);
    }
  return root;
}
