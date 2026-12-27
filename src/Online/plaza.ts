import {
  T,
  box,
  group,
  tube,
  badge,
  paint,
  panel,
  glow,
  shadow,
  metal,
  coal,
  al,
  orange,
  black,
  slate,
  chrome,
  ivory,
  warm,
  cyan,
  amber,
  glass,
  oak,
  steel,
  yard,
  surface,
  bake,
  cable,
  type G,
} from "../Environment/kit";
import { canopy } from "./trees";
import { planters } from "./space";
const floor = surface("slab", 7, 7, "#bec5c3", 0.48, 0.12);
const brick = surface("brick", 5, 1.6, "#efcabb");
const petrol = metal("#126263", 0.28),
  ink = metal("#151e29"),
  lime = glow("#8bf5bb");
// Use the horizon of the original equirectangular yard. Reflections and sky
// are mapped separately, leaving the Garage's source texture untouched.
const sky = new T.MeshBasicMaterial({ map: yard, toneMapped: false });
export const reflection = yard.clone();
reflection.mapping = T.EquirectangularReflectionMapping;

const strip = paint(1024, 128, (c) => {
  c.fillStyle = "#eda844";
  c.fillRect(0, 0, 1024, 128);
  for (let i = -1; i < 10; i++) {
    c.fillStyle = "#292d33";
    c.beginPath();
    c.moveTo(i * 125, 0);
    c.lineTo(i * 125 + 60, 0);
    c.lineTo(i * 125, 128);
    c.lineTo(i * 125 - 60, 128);
    c.fill();
  }
});
const arrows = paint(
  512,
  512,
  (c) => {
    c.fillStyle = "#ffd889";
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      const y = 46 + 140 * j;
      c.moveTo(54, y + 86);
      c.lineTo(256, y);
      c.lineTo(458, y + 86);
      c.lineTo(458, y + 152);
      c.lineTo(256, y + 66);
      c.lineTo(54, y + 152);
      c.fill();
    }
  },
  true,
);
const progress = paint(
  1024,
  608,
  (c) => {
    c.fillStyle = "#0c222a";
    c.fillRect(0, 0, 1024, 608);
    for (let i = 0; i < 46; i++) {
      c.fillStyle = "#14343e";
      c.fillRect(30 + i * 22, 126, 2, 310);
    }
    c.fillStyle = "#fffaf2";
    c.font = "bold 45px sans-serif";
    c.fillText("AERA     /    NEURAL LAB", 42, 74);
    for (let j = 0; j < 6; j++) {
      c.strokeStyle = ["#86efef", "#ffb867", "#e1f6f8"][j % 3];
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i < 940; i++) {
        const y =
          275 +
          Math.sin(i * 0.011 + j * 0.85) * Math.cos(i * 0.008) * 100 +
          j * 9 +
          Math.sin(i * 0.03) * 25;
        c.lineTo(42 + i, y);
      }
      c.stroke();
    }
    c.fillStyle = "#74e3d2";
    c.fillRect(42, 506, 88, 5);
    c.font = "28px monospace";
    c.fillText("RESEARCH    +    COMPUTE", 42, 558);
  },
  true,
);
function cluster(g: G, x: number, z: number, num: number) {
  const rack = group(g, x, 0, z);
  box(rack, black, 0, 1.53, 0, 1.05, 3.04, 0.81, 0.045);
  for (let i = 0; i < 14; i++) {
    const y = 0.23 + i * 0.193;
    box(rack, slate, 0, y, 0.425, 0.91, 0.16, 0.05);
    box(rack, coal, -0.056, y, 0.458, 0.67, 0.102, 0.016);
    for (let n = 0; n < 5; n++)
      box(
        rack,
        (i + n + num) % 4 === 0 ? cyan : lime,
        0.166 + 0.023 * n,
        y - 0.029,
        0.477,
        0.009,
        0.011,
        0.012,
      );
    for (let j = 0; j < 4; j++) box(rack, ink, -0.31 + 0.132 * j, y, 0.477, 0.116, 0.076, 0.035);
    box(rack, i % 5 === 1 ? amber : lime, 0.367, y, 0.46, 0.053, 0.016, 0.025);
  }
  box(rack, glass, 0, 1.53, 0.52, 0.98, 2.87, 0.014);
  badge(rack, "NODE   /   " + String(num).padStart(2, "0"), 0, 2.938, 0.483, 0.8, 0.116);
  for (const s of [-1, 1]) {
    box(rack, al, 0.49 * s, 1.5, 0.48, 0.036, 3, 0.05);
    box(rack, orange, 0.478 * s, 0.25, 0.499, 0.045, 0.22, 0.04);
  }
  shadow(g, x, z, 2.3, 2.8);
}
function garden(g: G, index: number) {
  const [x, z] = planters[index],
    p = group(g, x, 0, z);
  p.rotation.y = z < 0 ? 0 : Math.PI;
  shadow(p, 0, 0, 4.3, 2.55);
  box(p, coal, 0, 0.27, -0.17, 2.64, 0.54, 0.91, 0.052);
  box(p, slate, 0, 0.51, -0.17, 2.78, 0.119, 1, 0.038);
  box(p, black, 0, 0.585, -0.17, 2.57, 0.046, 0.8);
  for (const s of [-1, 1]) box(p, coal, 1.18 * s, 0.212, 0.48, 0.109, 0.42, 0.45, 0.015);
  for (let i = 0; i < 4; i++) box(p, oak, 0, 0.444, 0.29 + i * 0.115, 2.73, 0.066, 0.104, 0.012);
  box(p, warm, 0, 0.314, 0.502, 2.27, 0.022, 0.02);
  canopy(p, index);
}
function facade(root: G) {
  const a = group(root, 0, 0, -8.83);
  box(a, brick, 0, 3.77, -0.2, 19, 7.6, 0.39);
  box(a, coal, 0, 1.85, 0.06, 18.4, 3.7, 0.13);
  for (let i = -16; i <= 16; i++) box(a, slate, i * 0.548, 1.74, 0.161, 0.035, 3.44, 0.047);
  box(a, orange, 0, 3.59, 0.18, 18, 0.071, 0.044);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) cluster(a, s * (4.27 + i * 1.13), 0.75, i + 1 + (s === 1 ? 3 : 0));
    box(a, steel, 3.21 * s, 2.15, 0.155, 0.42, 4.29, 0.34);
    box(a, orange, 2.94 * s, 1.73, 0.28, 0.152, 3.46, 0.143);
    box(a, amber, 2.81 * s, 1.81, 0.287, 0.044, 3.09, 0.037);
    box(a, black, 2.69 * s, 1.74, 0.22, 0.14, 3.46, 0.1);
    badge(a, s === 1 ? "B" : "A", 5.4 * s, 4.59, 0.065, 1.63, 1.55, "transparent", "#f0c383");
    box(a, ivory, 2.954 * s, 1.44, 0.412, 0.233, 0.45, 0.14, 0.026);
    box(a, black, 2.954 * s, 1.44, 0.498, 0.19, 0.36, 0.033);
    box(a, lime, 2.954 * s, 1.535, 0.524, 0.146, 0.064, 0.01);
  }
  for (let i = 0; i < 13; i++) {
    const y = i * 0.252 + 0.137;
    box(a, i === 0 ? black : petrol, 0, y, 0.179, 5.33, 0.246, 0.129, 0.016);
    if (i >= 4 && i < 8)
      for (const s of [-1, 1]) box(a, ink, 1.295 * s, y, 0.25, 2.51, 0.252, 0.017);
  }
  box(a, coal, 0, 3.83, 0.252, 6.32, 0.93, 0.325, 0.048);
  badge(
    a,
    "A E R A     /     G A R A G E",
    0,
    3.817,
    0.433,
    5.34,
    0.568,
    "#131d29",
    "#fff0cf",
    true,
  );
  badge(a, "01", 0, 1.552, 0.27, 1.22, 0.92, "#131c29", "#ffb859", true);
  panel(a, strip, 0, 0.304, 0.265, 5.06, 0.129);
  box(a, warm, 0, 3.308, 0.35, 5.56, 0.049, 0.108);
  for (let i = 0; i < 3; i++)
    panel(root, arrows, 0, 0.013, -6.76 + 1.93 * i, 1.1, 1.03).rotation.x = -Math.PI / 2;
}
export function plazaModel() {
  const root = new T.Group();
  box(root, floor, 0, -0.086, 0, 19, 0.17, 19);
  for (let i = -7; i <= 7; i++) {
    box(root, slate, i * 1.25, 0.001, 0, 0.011, 0.002, 18);
    box(root, slate, 0, 0.001, i * 1.25, 18, 0.002, 0.011);
  }
  facade(root);
  for (const s of [-1, 1]) {
    box(root, orange, 1.255 * s, 0.004, -0.64, 0.048, 0.005, 15.1);
    for (let i = 0; i < 30; i++)
      box(root, ivory, 1.374 * s, 0.004, -7.98 + i * 0.49, 0.088, 0.007, 0.029);
    const side = group(root, 9.065 * s, 0, 0);
    side.rotation.y = (-s * Math.PI) / 2;
    const landscape = panel(side, sky, 0, 4.15, -0.16, 19, 8.4);
    const uv = landscape.geometry.getAttribute("uv");
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (s === 1 ? 0.52 : 0.08) + uv.getX(j) * 0.36, 0.375 + uv.getY(j) * 0.44);
    box(side, glass, 0, 4.32, 0, 18, 6.3, 0.049);
    box(side, steel, 0, 0.69, 0.08, 18.12, 1.39, 0.36);
    for (let i = -4; i <= 4; i++) {
      box(side, coal, i * 2.12, 3.65, 0.102, 0.152, 7.3, 0.19);
      box(side, al, i * 2.12, 3.65, 0.211, 0.028, 7.3, 0.036);
      if (i % 2 === 0) {
        box(side, slate, i * 2.12, 3.41, 0.54, 0.38, 6.82, 0.51);
        box(side, orange, i * 2.12, 0.72, 0.606, 0.412, 1.44, 0.552);
        box(side, warm, i * 2.12, 3.37, 0.812, 0.075, 2.85, 0.052);
      }
    }
    for (const h of [1.46, 3.79, 5.56, 6.87]) box(side, coal, 0, h, 0.127, 18.4, 0.112, 0.16);
    for (const x of [-6.3, 6.3, 2.1, -2.1]) {
      box(side, ivory, x, 0.586, 0.614, 3.48, 0.822, 0.56, 0.041);
      box(side, oak, x, 1.02, 0.686, 3.71, 0.13, 0.683, 0.019);
      for (let i = 0; i < 4; i++) {
        box(side, slate, x - 1.245 + i * 0.822, 0.583, 0.904, 0.797, 0.718, 0.036);
        box(side, chrome, x - 1.245 + i * 0.822, 0.762, 0.931, 0.276, 0.028, 0.041);
      }
    }
    for (let i = 0; i < 2; i++) {
      tube(root, i ? orange : slate, s * (6 + i * 0.43), 5.88, 0, 0.161, 18.25).rotation.x =
        Math.PI / 2;
      for (let j = -3; j <= 3; j++)
        tube(root, al, s * (6 + i * 0.43), 5.88, j * 2.5, 0.179, 0.08).rotation.x = Math.PI / 2;
    }
    box(root, coal, s * 6.215, 6.92, 0, 5.52, 0.19, 18.58);
    for (let j = -2; j <= 2; j++) {
      box(root, ink, s * 3.57, 5.652, j * 3, 2.926, 0.192, 0.386, 0.039);
      box(root, warm, s * 3.57, 5.551, j * 3, 2.735, 0.027, 0.32);
      for (const x of [-1, 1]) tube(root, slate, s * 3.57 + x, 6.081, j * 3, 0.023, 0.713);
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = -9 + i * 3;
    for (const y of [5.99, 6.82]) box(root, coal, 0, y, z, 18.5, 0.12, 0.189);
    for (let j = 0; j < 18; j++)
      box(root, slate, j - 8.5, 6.396, z, 0.067, 1.268, 0.105).rotation.z =
        (j % 2 ? 1 : -1) * 0.891;
  }
  for (let i = -3; i <= 3; i++) box(root, al, i, 6.982, 0, 0.058, 0.082, 18);
  cable(root, black, 0.041, [-8, 5.28, 0], [-6.19, 5.05, 0.55], [-5.86, 5.34, 1], [-6, 6, 1.53]);
  const rear = group(root, 0, 0, 8.888);
  rear.rotation.y = Math.PI;
  box(rear, brick, 0, 3.66, -0.2, 18.7, 7.35, 0.4);
  box(rear, slate, 0, 1.786, 0.222, 17.71, 3.516, 0.376);
  box(rear, black, 0, 2.286, 0.6, 5.91, 3.571, 0.664, 0.085);
  panel(rear, progress, 0, 2.31, 0.956, 5.61, 3.335);
  box(rear, cyan, 0, 0.413, 1, 5.76, 0.052, 0.052);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      cluster(rear, s * (3.7 + i * 1.15), 0.82, i + 7 + (s === 1 ? 4 : 0));
  for (let i = 0; i < 4; i++) garden(root, i);
  return bake(root);
}
