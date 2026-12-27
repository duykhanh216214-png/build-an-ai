import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export type Paint = string | T.Material;
const solid = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.78,
});
export function group(parent: T.Group, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function shape(
  p: T.Group,
  geo: T.BufferGeometry,
  c: Paint,
  x: number,
  y: number,
  z: number,
) {
  if (typeof c === "string") {
    const colors = new Float32Array(geo.attributes.position.count * 3),
      color = new T.Color(c);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  }
  const m = new T.Mesh(geo, typeof c === "string" ? solid : c);
  p.add(m);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function box(
  p: T.Group,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return shape(
    p,
    r
      ? new RoundedBoxGeometry(w, h, d, r < 0.012 ? 1 : 2, r)
      : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
export function ball(
  p: T.Group,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const m = shape(p, new T.SphereGeometry(1, 24, 16), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function tube(
  p: T.Group,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = r,
) {
  return shape(
    p,
    new T.CylinderGeometry(r, b, h, r < 0.012 ? 12 : 24),
    c,
    x,
    y,
    z,
  );
}
export const glow = (color: string) => new T.MeshBasicMaterial({ color });
// Batch stationary opaque parts in their parent's local space.
export function batch(root: T.Group) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    parts: T.BufferGeometry[] = [],
    old: T.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material === solid && !o.userData.rotor) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      parts.push(
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)),
      );
      old.push(o);
    }
  });
  old.forEach((m) => m.removeFromParent());
  if (parts.length) {
    const m = new T.Mesh(mergeGeometries(parts), solid);
    m.castShadow = m.receiveShadow = true;
    if (root.name === "rotor") m.userData.rotor = true;
    root.add(m);
  }
  return root;
}
export function paint(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  lit = false,
) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  draw(a.getContext("2d")!);
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return lit
    ? new T.MeshBasicMaterial({ map, transparent: true })
    : new T.MeshStandardMaterial({ map, roughness: 0.86 });
}
export function panel(
  p: T.Group,
  c: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const m = shape(p, new T.PlaneGeometry(w, h), c, x, y, z);
  m.castShadow = false;
  return m;
}
const shade = paint(
  128,
  128,
  (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#110e11be");
    g.addColorStop(0.55, "#120e164a");
    g.addColorStop(1, "#1110");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  },
  true,
);
shade.depthWrite = false;
export function shadow(
  p: T.Group,
  x: number,
  z: number,
  w: number,
  d: number,
  y = 0.006,
) {
  panel(p, shade, x, y, z, w, d).rotation.x = -Math.PI / 2;
}
