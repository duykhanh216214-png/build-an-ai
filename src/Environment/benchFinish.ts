import {
  T,
  group,
  box,
  tube,
  paint,
  panel,
  slate,
  al,
  black,
  coal,
  chrome,
  rubber,
  orange,
  ivory,
  q,
  cable,
  screw,
  badge,
  amber,
  ring,
  geo,
  type G,
} from "./kit";
// Seam piping, vented lumbar saddle and stitched upholstery.
export const upholstery = paint(512, 512, (c) => {
  c.fillStyle = "#1c2c35";
  c.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 512; j += 5)
    for (let i = 0; i < 512; i += 6) {
      c.fillStyle = (i + j) % 4 ? "#48535a" : "#36424b";
      c.fillRect(i + (j % 3), j, 4, 2);
    }
  c.strokeStyle = "#fe9b4c";
  c.setLineDash([5, 4]);
  c.lineWidth = 1.8;
  c.strokeRect(28, 28, 456, 456);
}) as T.MeshStandardMaterial;
upholstery.bumpMap = upholstery.map;
upholstery.bumpScale = 0.001;
export function lumbar(p: G) {
  for (const s of [-1, 1]) {
    cable(
      p,
      orange,
      0.006,
      [s * 0.234, 0.606, -0.311],
      [s * 0.32, 0.611, -0.259],
      [s * 0.335, 0.632, 0.104],
      [s * 0.321, 0.636, 0.263],
      [s * 0.224, 0.64, 0.317],
    );
    cable(
      p,
      al,
      0.011,
      [s * 0.154, 0.827, 0.43],
      [s * 0.228, 0.892, 0.438],
      [s * 0.255, 1.11, 0.408],
      [s * 0.282, 1.252, 0.397],
    );
    tube(p, black, s * 0.37, 0.762, 0.012, 0.037, 0.133);
    tube(p, orange, s * 0.37, 0.784, 0.012, 0.038, 0.017);
    box(
      p,
      black,
      s * 0.12,
      1.291,
      0.435,
      0.044,
      0.112,
      0.049,
      0.008,
    ).rotation.x = 0.17;
    screw(p, s * 0.12, 1.264, 0.461);
  }
  box(p, upholstery, 0, 1.25, 0.441, 0.417, 0.126, 0.077, 0.033);
  box(p, slate, 0, 1.25, 0.483, 0.309, 0.071, 0.01, 0.004);
  for (let i = -5; i <= 5; i++)
    box(p, black, i * 0.023, 1.25, 0.489, 0.01, 0.052, 0.003).rotation.z =
      -0.36;
  box(p, upholstery, 0, 0.894, 0.325, 0.476, 0.132, 0.083, 0.034);
}
function coil(p: G, a: number[], b: number[]) {
  const start = new T.Vector3(...a),
    delta = new T.Vector3(...b).sub(start);
  const axis = new T.Vector3(-delta.y, delta.x, 0).normalize();
  const path = Array.from({ length: 85 }, (_, i) => {
    const angle = (i * Math.PI) / 3;
    const v = start
      .clone()
      .addScaledVector(delta, i / 84)
      .addScaledVector(axis, 0.017 * Math.cos(angle));
    v.z += 0.017 * Math.sin(angle);
    return v;
  });
  geo(
    p,
    al,
    new T.TubeGeometry(new T.CatmullRomCurve3(path), 84, 0.003, 4),
    0,
    0,
    0,
  );
}
export function joints(g: G, l: G) {
  coil(g, [-2.819, 1.519, -3.5], [-2.69, 1.245, -3.5]);
  coil(g, [-2.789, 1.637, -3.5], [-2.521, 1.823, -3.5]);
  for (const y of [0.113, 0.141, 0.17, 0.197])
    tube(l, black, 0, y, 0, 0.064, 0.009);
  ring(l, coal, 0, -0.067, 0, 0.157, 0.008).rotation.x = q;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    box(
      l,
      coal,
      0.095 * Math.sin(a),
      0.069,
      0.095 * Math.cos(a),
      0.017,
      0.047,
      0.011,
    ).rotation.set(-0.371, a, 0, "YXZ");
  }
  for (let i = 0; i < 6; i++) {
    const x = -2.049 + i * 0.138;
    badge(
      g,
      String(17 - i * 2),
      x,
      2.325,
      -3.795,
      0.02,
      0.038,
      "#94a3ad",
      "#142331",
    );
  }
  const tray = group(g, -2.568, 1.185, -3.804);
  box(tray, black, 0, 0, 0, 0.691, 0.047, 0.155);
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.13;
    tube(tray, chrome, x, 0.086, 0, 0.044, 0.135);
    tube(tray, black, x, 0.157, 0, 0.03, 0.009);
    tube(tray, j % 2 ? orange : slate, x, 0.082, 0, 0.045, 0.033);
  }
}
export function deskKit(g: G, mon: G) {
  // Back rail, status light, under-monitor speaker with perforated acoustic cloth.
  box(mon, al, 0, 0.39, 0.034, 1.322, 0.008, 0.017);
  box(mon, black, 0, -0.469, 0.013, 0.943, 0.111, 0.117, 0.017);
  const grille = paint(768, 88, (c) => {
    c.fillStyle = "#36434b";
    c.fillRect(0, 0, 768, 88);
    for (let j = 0; j < 88; j += 5)
      for (let i = 0; i < 768; i += 5) {
        c.fillStyle = "#0a1119";
        c.fillRect(i + (j % 3), j, 3, 4);
      }
  });
  panel(mon, grille, 0, -0.469, 0.073, 0.826, 0.082);
  for (const x of [-0.429, 0.429]) {
    tube(mon, al, x, -0.468, 0.079, 0.031, 0.022).rotation.x = q;
    tube(mon, coal, x, -0.468, 0.092, 0.026, 0.014).rotation.x = q;
    box(mon, ivory, x, -0.452, 0.1, 0.004, 0.014, 0.003);
  }
  box(mon, amber, 0.054, 0.406, 0.046, 0.011, 0.008, 0.004);
  // Bench-edge measuring strip, reinforced corners, and grounding stud.
  const rule = paint(2048, 48, (c) => {
    c.fillStyle = "#cfcdc0";
    c.fillRect(0, 0, 2048, 48);
    c.fillStyle = "#141b21";
    c.font = "bold 19px monospace";
    for (let i = 0; i <= 330; i++) {
      const x = (i * 2048) / 330;
      c.fillRect(x, 0, 1, i % 10 === 0 ? 29 : i % 5 === 0 ? 21 : 12);
      if (i % 10 === 0) c.fillText(String(i), x + 2, 43);
    }
  });
  panel(g, rule, -1.34, 0.905, -2.833, 3.27, 0.047);
  for (const x of [-2.954, 0.267]) {
    box(g, slate, x, 0.889, -2.835, 0.09, 0.105, 0.029, 0.005);
    for (const y of [0.862, 0.921]) screw(g, x, y, -2.817);
  }
  tube(g, orange, -2.745, 0.816, -2.852, 0.031, 0.042).rotation.x = q;
  tube(g, chrome, -2.745, 0.816, -2.825, 0.019, 0.018).rotation.x = q;
  badge(
    g,
    "ESD  /  GROUND",
    -2.543,
    0.816,
    -2.856,
    0.294,
    0.046,
    "#151f25",
    "#ffb54d",
  );
  // Small rubberized parts tray on the left of the cutting mat.
  const t = group(g, -2.15, 0.952, -3.158);
  box(t, slate, 0, 0.009, 0, 0.208, 0.017, 0.384, 0.006);
  for (const x of [-0.098, 0.098])
    box(t, coal, x, 0.028, 0, 0.011, 0.043, 0.382);
  for (const z of [-0.187, 0, 0.187])
    box(t, coal, 0, 0.028, z, 0.203, 0.043, 0.011);
  for (let i = 0; i < 8; i++) {
    const x = ((i % 4) - 1.5) * 0.039;
    tube(t, chrome, x, 0.036, 0.085, 0.012, 0.105).rotation.x = q;
    tube(t, black, x, 0.036, 0.128, 0.018, 0.027).rotation.x = q;
    tube(t, al, x, 0.038, -0.085, 0.016, 0.041);
    tube(t, rubber, x, 0.059, -0.085, 0.01, 0.002);
  }
}
