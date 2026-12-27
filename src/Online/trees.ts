import { T, geo, group, type G } from "../Environment/kit";

const leaves = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.77,
  side: T.DoubleSide,
});
const bark = new T.MeshStandardMaterial({ color: "#705340", roughness: 0.94 });
const axis = new T.Vector3(0, 1, 0);
const swatches = ["#236548", "#438156", "#82ac54", "#2d7751", "#548f43", "#98bc62", "#4c8b67"].map(
  (c) => new T.Color(c),
);
const polar = (a: number, d: number, h: number) =>
  new T.Vector3(Math.cos(a) * d, h, Math.sin(a) * d);

// Seeded branching and two curved rows per blade. One foliage batch across all planters.
export function canopy(parent: G, index: number) {
  const g = group(parent, 0, 0.61, -0.16);
  let seed = 133 + index * 915;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function stem(a: T.Vector3, b: T.Vector3, r: number, t: number) {
    const mid = a.clone().lerp(b, 0.5),
      v = b.clone().sub(a);
    const m = geo(
      g,
      bark,
      new T.CylinderGeometry(t, r, v.length() + 0.015, r > 0.035 ? 10 : 5),
      mid.x,
      mid.y,
      mid.z,
    );
    m.quaternion.setFromUnitVectors(axis, v.normalize());
  }
  function blade(
    start: T.Vector3,
    angle: number,
    length: number,
    width: number,
    pitch: number,
    bend: number,
    shade: number,
  ) {
    const color = swatches[Math.floor(rnd() * swatches.length)].clone().multiplyScalar(shade);
    const u = polar(angle, Math.cos(pitch), Math.sin(pitch)).multiplyScalar(length);
    const v = polar(angle + Math.PI / 2, 1, (rnd() - 0.5) * 1.3);
    const id = vertices.length / 3;
    for (let row = 0; row <= 4; row++) {
      const t = row * 0.25,
        w = Math.sin(Math.PI * t);
      const p = start.clone().addScaledVector(u, t);
      p.y += bend * (w - 0.28 * t);
      for (let j = -1; j <= 1; j++) {
        const q = p.clone().addScaledVector(v, width * w * j);
        q.y += width * Math.abs(j) * 0.36 * w;
        const c = color.clone().multiplyScalar((0.48 + t * 0.56) * (j === 0 ? 1.25 : 1));
        vertices.push(q.x, q.y, q.z);
        colors.push(c.r, c.g, c.b);
      }
      if (row > 0)
        for (let j = 0; j < 2; j++) {
          const k = id + (row - 1) * 3 + j;
          indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
        }
    }
  }
  // Fountain grass and broad leaves around the base.
  for (let i = 0; i < 21; i++) {
    const pos = new T.Vector3(
      ((i % 7) - 3) * 0.329 + rnd() * 0.106,
      -0.025,
      (Math.floor(i / 7) - 1) * 0.22 + rnd() * 0.09,
    );
    for (let j = 0; j < 14; j++) {
      const a = rnd() * Math.PI * 2;
      blade(
        pos,
        a,
        0.23 + rnd() * 0.245,
        0.019 + rnd() * 0.034,
        0.48 + rnd() * 0.99,
        0.065 + rnd() * 0.076,
        0.73 + rnd() * 0.5,
      );
    }
  }
  let trunk = new T.Vector3(0, -0.05, 0);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + 0.31 * index;
    const knot = polar(i * 0.63, 0.081, 0.71 + i * 0.125);
    stem(trunk, knot, 0.062 - i * 0.0048, 0.058 - i * 0.0048);
    trunk = knot;
    const radius = (0.74 - i * 0.031) * (0.82 + rnd() * 0.35);
    const joint = knot.clone().add(polar(a, radius * 0.46, 0.25));
    const tip = knot.clone().add(polar(a, radius, 0.48 + rnd() * 0.16));
    stem(knot, joint, 0.036, 0.023);
    stem(joint, tip, 0.026, 0.014);
    for (let n = 0; n < 8; n++) {
      const branch = joint.clone().lerp(tip, n / 7);
      const dir = n * 2.4 + a;
      const top = branch.clone().add(polar(dir, 0.14 + 0.14 * rnd(), 0.072 + rnd() * 0.246));
      stem(branch, top, 0.011, 0.004);
      for (let j = 0; j < 12; j++) {
        const origin = branch.clone().lerp(top, Math.sqrt((j + 0.1) / 12));
        blade(
          origin,
          dir + j * 2.39,
          0.17 + 0.122 * rnd(),
          0.041 + 0.041 * rnd(),
          rnd() * 1.45 - 0.48,
          0.047,
          0.85 + i * 0.053 + rnd() * 0.22,
        );
      }
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  mesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  geo(g, leaves, mesh, 0, 0, 0);
}
