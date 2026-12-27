import { protect, spine, fixture, stockRail, planter } from "./logistics";
import {
  T,
  group,
  box,
  tube,
  ball,
  panel,
  paint,
  shadow,
  geo,
  metal,
  slate,
  al,
  black,
  coal,
  orange,
  ivory,
  blue,
  chrome,
  rubber,
  steel,
  oak,
  q,
  cable,
  screw,
  badge,
  amber,
  frost,
  bloom,
  ring,
  bake,
  type G,
} from "./kit";
const kraft = paint(768, 768, (c) => {
  c.fillStyle = "#bb8757";
  c.fillRect(0, 0, 768, 768);
  for (let i = 0; i < 768; i += 6) {
    c.fillStyle = "#edd0a617";
    c.fillRect(i, 0, 2, 768);
  }
  for (let i = 0; i < 65000; i++) {
    c.fillStyle = i % 2 ? "#411b0530" : "#ffecb82d";
    c.fillRect(
      Math.random() * 768,
      Math.random() * 768,
      Math.random() * 6,
      0.9,
    );
  }
  for (let i = 0; i < 4; i++) {
    const grad = c.createLinearGradient(0, 0, 0, 48);
    grad.addColorStop(0, "#48210c61");
    grad.addColorStop(1, "#54230000");
    c.fillStyle = grad;
    c.fillRect(0, 0, 768, 50);
    c.translate(768, 0);
    c.rotate(q);
  }
}) as T.MeshStandardMaterial;
kraft.bumpMap = kraft.map;
kraft.bumpScale = 0.0015;
const tape = metal("#cfa770", 0.08, 0.23);
const sticker = paint(512, 312, (c) => {
  c.fillStyle = "#f4efe2";
  c.fillRect(0, 0, 512, 312);
  c.fillStyle = "#141c24";
  c.fillRect(12, 14, 488, 54);
  c.fillStyle = "white";
  c.font = "900 36px sans-serif";
  c.fillText("AERA    /    PRIORITY", 26, 54);
  c.fillStyle = "#151b21";
  c.font = "900 44px monospace";
  c.fillText("G01   →   LAB", 20, 117);
  c.font = "bold 20px monospace";
  c.fillText("PC SYSTEMS  •  HANDLE WITH CARE", 21, 151);
  for (let i = 0; i < 98; i++)
    c.fillRect(24 + i * 4.74, 177, 1 + ((i * i + 7 * i) % 3.2), 83);
  c.fillText("329  0285  0491  7666  5162", 33, 291);
  c.fillRect(395, 77, 98, 91);
  c.fillStyle = "#fffcf0";
  c.font = "bold 60px sans-serif";
  c.fillText("↑↑", 413, 142);
});
const transit = paint(640, 384, (c) => {
  c.fillStyle = "#231a11";
  c.font = "italic 900 72px sans-serif";
  c.fillText("AERA", 29, 92);
  c.font = "bold 24px monospace";
  c.fillText("WORKSHOP  /  SERIES    01", 35, 132);
  c.lineWidth = 5;
  c.strokeStyle = "#261e18";
  c.strokeRect(21, 15, 597, 351);
  c.fillRect(22, 175, 596, 6);
  for (let i = 0; i < 3; i++) c.strokeRect(49 + i * 102, 217, 84, 92);
  for (const x of [69, 98]) {
    c.fillRect(x + 2, 248, 7, 40);
    c.beginPath();
    c.moveTo(x - 8, 251);
    c.lineTo(x + 5, 231);
    c.lineTo(x + 19, 251);
    c.fill();
  }
  c.beginPath();
  c.arc(193, 262, 31, Math.PI, Math.PI * 2);
  c.fill();
  c.fillRect(190, 251, 6, 39);
  c.beginPath();
  c.moveTo(268, 238);
  c.lineTo(285, 266);
  c.lineTo(305, 266);
  c.lineTo(324, 238);
  c.fill();
  c.fillRect(292, 256, 7, 32);
  c.fillRect(277, 284, 36, 6);
  c.font = "900 39px monospace";
  c.fillText("FRAGILE", 397, 256);
  c.font = "bold 18px monospace";
  c.fillText("KEEP DRY", 399, 293);
  for (let i = 0; i < 57; i++)
    c.fillRect(395 + 3.45 * i, 47, (i % 3) + 0.71, 78);
  for (let j = 0; j < 5800; j++)
    c.clearRect((j * 71) % 637, (j * 47) % 384, 3, 1);
}) as T.MeshStandardMaterial;
transit.alphaTest = 0.4;
function sidePrint(g: G, x: number, z: number) {
  for (const d of [-1, 1]) {
    panel(g, transit, d * x, 0.389, 0, z * 1.16, 0.297).rotation.y = d * q;
    box(g, tape, d * (x - 0.001), 0.091, 0, 0.001, 0.058, z * 1.95);
  }
}
const caution = paint(512, 94, (c) => {
  c.fillStyle = "#e3922e";
  c.fillRect(0, 0, 512, 94);
  c.fillStyle = "#201714";
  c.font = "900 55px sans-serif";
  c.fillText("⚠   FRAGILE", 54, 67);
});
function stamp(g: G, y: number, z: number) {
  panel(g, sticker, 0.196, y, z, 0.37, 0.225).rotation.z = -0.025;
  panel(g, caution, -0.254, y - 0.07, z, 0.302, 0.062);
  badge(
    g,
    "↑ ↑    ◈",
    -0.258,
    y + 0.047,
    z,
    0.29,
    0.105,
    "transparent",
    "#211a16",
  );
}
export function carton(g: G, x: number, y: number, z: number, s: number) {
  const p = group(g, x, y, z);
  p.scale.setScalar(s);
  protect(p);
  box(p, kraft, 0, 0.37, 0, 0.988, 0.733, 0.895, 0.014);
  for (const i of [-1, 1]) {
    box(p, kraft, i * 0.247, 0.742, 0, 0.49, 0.014, 0.896, 0.005);
    box(p, tape, i * 0.295, 0.374, 0, 0.085, 0.754, 0.901);
    box(p, kraft, i * 0.493, 0.37, 0, 0.006, 0.722, 0.876);
  }
  box(p, tape, 0, 0.749, 0, 0.111, 0.006, 0.899);
  box(p, black, 0, 0.751, 0, 0.003, 0.004, 0.89);
  sidePrint(p, 0.497, 0.449);
  stamp(p, 0.462, 0.454);
  panel(p, sticker, 0.187, 0.76, -0.132, 0.381, 0.236).rotation.set(
    -q,
    0.0,
    0.1,
  );
  box(p, coal, 0, 0.096, 0.452, 0.97, 0.074, 0.005);
  badge(
    p,
    "A E R A    /    ELECTRONICS",
    0,
    0.094,
    0.456,
    0.784,
    0.063,
    "transparent",
    "#fff3cb",
  );
}
export function crate() {
  const g = new T.Group();
  for (const i of [-1, 1]) {
    box(g, kraft, i * 0.445, 0.394, 0, 0.03, 0.788, 0.84);
    box(g, kraft, 0, 0.394, i * 0.406, 0.865, 0.788, 0.03);
    box(g, tape, i * 0.35, 0.39, 0, 0.065, 0.774, 0.844);
    for (let j = 0; j < 58; j++)
      box(
        g,
        "#5d3e24",
        i * 0.444,
        0.789,
        -0.414 + j * 0.0144,
        0.017,
        0.003,
        0.006,
      );
  }
  box(g, kraft, 0, 0.421, 0, 0.866, 0.038, 0.79);
  for (const x of [-0.31, 0.31])
    box(g, coal, x, 0.471, 0, 0.19, 0.073, 0.773, 0.009);
  sidePrint(g, 0.462, 0.419);
  stamp(g, 0.49, 0.426);
  box(g, coal, 0, 0.151, 0.423, 0.844, 0.102, 0.005);
  badge(
    g,
    "A E R A     /     PARTS",
    0,
    0.15,
    0.427,
    0.63,
    0.084,
    "transparent",
    "#fcd9a4",
  );
  return bake(g);
}
export function flap() {
  const o = new T.Group();
  box(o, kraft, 0, 0, 0, 0.447, 0.022, 0.84, 0.005);
  box(o, tape, 0.19, 0, 0, 0.06, 0.025, 0.841);
  for (let i = 0; i < 5; i++)
    box(o, rubber, 0.073, 0.012, -0.158 + i * 0.018, 0.087, 0.002, 0.007);
  return bake(o);
}
const art = new Map<string, T.Material>();
export function retail(
  g: G,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  id: string,
  t: string,
  accent: string,
) {
  const pack = group(g, x, y + h / 2, z);
  spine(pack, w, h, d, t, accent);
  box(pack, coal, 0, 0, 0, w, h, d, 0.007);
  box(pack, black, 0, 0.4 * h, 0, w + 0.004, h * 0.19, d + 0.005);
  if (!art.has(id)) {
    const m = paint(640, 440, (c) => {
      const gradient = c.createLinearGradient(0, 0, 570, 420);
      gradient.addColorStop(0, "#0b151f");
      gradient.addColorStop(0.7, "#253443");
      gradient.addColorStop(1, accent);
      c.fillStyle = gradient;
      c.fillRect(0, 0, 640, 440);
      c.strokeStyle = accent + "88";
      c.lineWidth = 3;
      for (let j = 0; j < 18; j++) {
        c.beginPath();
        c.ellipse(586, 200, 110, 230, j * 0.15, 0, 7);
        c.stroke();
      }
      c.fillStyle = accent;
      c.fillRect(0, 0, 17, 440);
      c.fillStyle = "#f0f4ff";
      c.font = "italic 900 55px sans-serif";
      c.fillText("AERA", 37, 73);
      c.font = "bold 21px monospace";
      c.fillText("PRO SERIES", 44, 109);
      c.fillStyle = accent;
      c.fillRect(39, 130, 110, 5);
      for (let i = 0; i < 3; i++) c.strokeRect(42 + 49 * i, 191, 39, 35);
      c.font = "bold 15px monospace";
      c.fillStyle = "#f0f4ff";
      c.fillText("CE   QC   V2", 49, 214);
      c.fillStyle = "#eef3ee";
      c.fillRect(473, 355, 146, 64);
      c.fillStyle = "#1a2431";
      for (let i = 0; i < 39; i++)
        c.fillRect(482 + i * 3.23, 363, 1 + ((i * 13) % 3), 28);
      c.font = "bold 16px monospace";
      c.fillText("AE-" + id.toUpperCase() + "-02", 483, 410);
      c.fillStyle = "#f0f4ff";
      c.font = "900 83px sans-serif";
      c.fillText(t, 35, 357, 369);
      c.fillStyle = accent;
      c.font = "bold 26px monospace";
      c.fillText("PRECISION HARDWARE", 42, 405);
    }) as T.MeshStandardMaterial;
    const img = new Image();
    img.onload = () => {
      const ctx = (m.map!.image as HTMLCanvasElement).getContext("2d")!;
      ctx.drawImage(img, 199, 35, 439, 261);
      m.map!.needsUpdate = true;
    };
    img.src = "./catalog/" + id + ".webp";
    art.set(id, m);
  }
  panel(pack, art.get(id)!, 0, 0, d * 0.5 + 0.004, w - 0.005, h - 0.004);
  box(pack, orange, 0, h * 0.497, 0, w * 0.98, 0.004, d * 0.21);
}
export function cabinet(
  g: G,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  col: T.Material,
) {
  const p = group(g, x, 0, z);
  fixture(p, w, h, d);
  box(p, coal, 0, 0.538 * h, 0, w, h * 0.864, d, 0.019);
  box(p, black, 0, h * 0.97, 0, w + 0.025, 0.055, d + 0.018, 0.011);
  for (const i of [-1, 1]) {
    box(p, al, i * (w / 2 - 0.036), h * 0.536, d / 2, 0.029, h * 0.836, 0.024);
    for (const j of [-1, 1]) {
      const a = i * (w / 2 - 0.104),
        b = j * (d / 2 - 0.091);
      box(p, al, a, 0.114 * h, b, 0.085, 0.071, 0.083);
      tube(p, rubber, a, 0.063 * h, b, 0.061 * h, 0.084).rotation.x = q;
      tube(p, al, a, 0.063 * h, b, 0.028 * h, 0.087).rotation.x = q;
    }
  }
  let y = h * 0.127;
  for (const [i, f] of [0.223, 0.167, 0.126, 0.108, 0.107, 0.085].entries()) {
    const cy = y + (h * f) / 2;
    y += h * f;
    box(p, col, 0, cy, d / 2 + 0.01, w - 0.116, f * h - 0.011, 0.043, 0.007);
    const top = y - 0.036;
    box(p, black, 0, top, d / 2 + 0.036, w - 0.166, 0.054, 0.018);
    box(p, chrome, 0, top + 0.018, d / 2 + 0.053, w - 0.155, 0.018, 0.043);
    box(p, slate, 0, top + 0.005, d / 2 + 0.07, w - 0.158, 0.012, 0.009);
    if (w > 1)
      badge(
        p,
        ["TOOLS", "POWER", "CABLES", "DRIVES", "BITS", "ESD"][i],
        -0.343 * w,
        cy - 0.018,
        d / 2 + 0.049,
        0.141,
        0.038,
      );
  }
  tube(p, chrome, 0, h * 0.955, d * 0.5 + 0.017, 0.019, 0.019).rotation.x = q;
  shadow(g, x, z, w * 1.42, d * 1.48);
}
export function plant(g: G, x: number, y: number, z: number, s: number) {
  const p = group(g, x, y, z);
  p.scale.setScalar(s);
  planter(p);
  const profile = [
    [0.001, 0],
    [0.195, 0],
    [0.21, 0.018],
    [0.276, 0.376],
    [0.27, 0.402],
    [0.24, 0.411],
    [0.23, 0.367],
    [0.01, 0.367],
  ];
  geo(
    p,
    ivory,
    new T.LatheGeometry(
      profile.map(([a, b]) => new T.Vector2(a, b)),
      36,
    ),
    0,
    0,
    0,
  );
  tube(p, "#382818", 0, 0.38, 0, 0.234, 0.02);
  for (let j = 0; j < 32; j++) {
    const a = (j * Math.PI) / 16;
    box(
      p,
      al,
      Math.cos(a) * 0.25,
      0.273,
      Math.sin(a) * 0.25,
      0.006,
      0.144,
      0.006,
    ).rotation.set(-0.15 * Math.sin(a), 0, -0.15 * Math.cos(a));
  }
  for (let i = 0; i < 27; i++) {
    const axis = group(p);
    axis.rotation.y = 2.4 * i;
    const h = 0.61 + ((i * 7) % 19) * 0.04,
      d = 0.26 + (0.94 - h * 0.55) * 0.36;
    const geoLeaf = new T.PlaneGeometry(1, 1, 4, 10),
      v = geoLeaf.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const u = v.getX(j) * 2,
        t = v.getY(j) + 0.5,
        bow = Math.sin(t * Math.PI);
      v.setXYZ(
        j,
        0.03 + d * (t * t + 0.22 * bow) + 0.054 * bow * u * Math.sin(i),
        0.375 +
          h * (t + 0.295 * bow) -
          0.043 * u * u * bow +
          0.026 * u * Math.sin(t * 8 + i) * bow,
        Math.pow(bow, 0.71) * u * (0.074 + 0.028 * Math.cos(i * 3)),
      );
    }
    geoLeaf.computeVertexNormals();
    geo(axis, leaves[i % 4], geoLeaf, 0, 0, 0);
    cable(
      axis,
      leaves[0],
      0.004,
      [0.031, 0.38, 0],
      [d * 0.25, 0.38 + h * 0.458, 0],
      [d * 0.47, 0.38 + h * 0.77, 0],
      [d * 0.81, 0.38 + h * 1.03, 0],
    );
  }
  shadow(g, x, z, s, s, y + 0.004);
}
const leaves = ["#1d4a2c", "#3f762e", "#6f9935", "#2d6739"].map((c) => {
  const m = paint(128, 256, (ctx) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 128, 256);
    for (let j = 0; j < 128; j++) {
      ctx.strokeStyle = j % 2 ? "#17280559" : "#d3dd731f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(j, 0);
      ctx.quadraticCurveTo(j, 137, 64, 256);
      ctx.stroke();
    }
    const core = ctx.createLinearGradient(0, 0, 128, 0);
    core.addColorStop(0, "#d0bf6b40");
    core.addColorStop(0.48, "#0e24164a");
    core.addColorStop(0.51, "#bded7b69");
    core.addColorStop(0.54, "#29461d00");
    core.addColorStop(1, "#04090670");
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, 128, 256);
  }) as T.MeshStandardMaterial;
  m.roughness = 0.49;
  m.side = T.DoubleSide;
  return m;
});
export function storage(g: G) {
  const rack = group(g, 3.489, 0, -2.37);
  rack.rotation.y = -q;
  stockRail(rack);
  for (const x of [-1.39, 1.39])
    for (const z of [-0.414, 0.414]) {
      box(rack, slate, x, 1.45, z, 0.085, 2.9, 0.086);
      box(rack, black, x, 0.046, z, 0.147, 0.09, 0.14);
      for (let i = 0; i < 58; i++)
        box(rack, black, x, 0.09 + i * 0.048, z + 0.044, 0.024, 0.023, 0.003);
    }
  for (let i = 0; i < 4; i++) {
    const y = 0.104 + i * 0.854;
    box(rack, coal, 0, y, 0, 2.821, 0.107, 0.893);
    box(rack, al, 0, y + 0.063, 0, 2.731, 0.022, 0.831);
    box(rack, orange, 0, y, 0.432, 2.776, 0.094, 0.051);
    for (const x of [-1.26, 1.26])
      for (const k of [-1, 1]) screw(rack, x + k * 0.038, y, 0.461, 0.015);
    if (i < 3)
      for (const x of [-1.38, 1.38])
        box(rack, al, x, y + 0.42, 0, 0.026, 0.056, 1.105).rotation.x =
          i % 2 ? 0.79 : -0.79;
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.882;
      badge(
        rack,
        "B0" + (i + 1) + "   /   0" + (j + 1),
        x,
        y,
        0.463,
        0.292,
        0.072,
      );
      shadow(rack, x, 0.04, 1.17, 1.11, y + 0.078);
    }
  }
  for (const s of [-1, 1])
    box(rack, slate, 0, 1.4, -0.433, 0.051, 3.66, 0.024).rotation.z = s * 0.792;
  for (let j = -1; j < 2; j++) carton(rack, j * 0.881, 0.18, 0, 0.854);
  retail(
    rack,
    -0.869,
    1.035,
    0.05,
    0.859,
    0.561,
    0.544,
    "g4070",
    "4070",
    "#78cc58",
  );
  retail(rack, -0.14, 1.035, 0, 0.506, 0.548, 0.582, "r5", "RYZEN", "#fd7730");
  retail(
    rack,
    0.56,
    1.035,
    0.062,
    0.772,
    0.571,
    0.587,
    "p650",
    "650 W",
    "#d39b38",
  );
  retail(
    rack,
    -0.927,
    1.889,
    0.024,
    0.748,
    0.638,
    0.566,
    "b650",
    "B650",
    "#609cff",
  );
  retail(
    rack,
    0.88,
    1.889,
    0.029,
    0.801,
    0.527,
    0.621,
    "aio",
    "GLACIER",
    "#b684ea",
  );
  for (let j = 0; j < 5; j++)
    retail(
      rack,
      -1.08 + j * 0.54,
      2.743,
      0.01,
      0.493,
      0.327,
      0.43,
      j % 2 ? "g4060" : "cool",
      j % 2 ? "4060" : "FROST",
      j % 2 ? "#7fb55e" : "#41c7ba",
    );
  const cart = group(g, -3.56, 0, -1.48);
  cart.rotation.y = q;
  cabinet(cart, 0, 0, 1.496, 1.024, 0.732, orange);
  box(cart, oak, 0, 1.048, 0, 1.566, 0.058, 0.84, 0.011);
  plant(cart, 0.488, 1.08, -0.051, 0.61);
  for (let i = 0; i < 3; i++) {
    const x = -0.58 + i * 0.156;
    tube(cart, i % 2 ? blue : ivory, x, 1.23, 0, 0.068, 0.301);
    tube(cart, al, x, 1.393, 0, 0.039, 0.035, 0.066);
    tube(cart, black, x, 1.434, 0, 0.036, 0.052);
    tube(cart, orange, x, 1.258, 0, 0.069, 0.045);
    tube(cart, chrome, x, 1.087, 0, 0.069, 0.014);
    badge(
      cart,
      ["IPA", "FLUX", "ESD"][i],
      x,
      1.259,
      0.07,
      0.089,
      0.033,
      "#f6ab30",
      "#091b28",
    );
    tube(cart, al, x, 1.44, 0.046, 0.007, 0.051).rotation.x = q;
  }
  plant(g, -3.507, 0, -3.399, 1.31);
  carton(g, -3.484, 0, 0.09, 0.994);
  carton(g, -3.484, 0.75, 0.106, 0.614);
  for (let i = 0; i < 2; i++) {
    carton(g, 3.52, 0, 2.251 + i * 0.973, 0.936);
    retail(
      g,
      3.519,
      0.711,
      2.251 + i * 0.973,
      0.742,
      0.446,
      0.59,
      i ? "r5" : "b650",
      i ? "RYZEN" : "B650",
      i ? "#fd7730" : "#609cff",
    );
  }
}
