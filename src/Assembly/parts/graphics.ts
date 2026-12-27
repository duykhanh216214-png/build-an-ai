import { mill, label, bronze, tungsten, shield } from "./precision";
import {
  type G,
  box,
  tube,
  group,
  pi,
  alloy,
  pcb,
  ink,
  brass,
  chrome,
  graphite,
  snow,
  enamel,
  lights,
  bolt,
  stamp,
  fasten,
  ring,
  copper,
} from "./finish";
import type { Part } from "../../Shop/catalog";
import { fan } from "./cooling";
export function graphics(g: G, p: Extract<Part, { type: "GPU" }>) {
  const w = Math.min(316, Math.max(224, p.length)),
    n = p.length >= 280 ? 3 : p.length < 190 ? 1 : 2;
  const front = group(g, 0, 68, 0);
  front.rotation.x = pi / 2;
  box(front, pcb, 0, -15, 0, w - 6, 3, 112);
  box(front, graphite, 0, -19, 0, w, 4, 116, 1.5);
  box(front, snow, 0, -22, 0, w - 4, 3, 111, 1);
  for (let i = 0; i < 13; i++) {
    box(front, ink, w / 2 - 78 + i * 5, -24, 2, 2, 2, 73).rotation.y = -0.25;
  }
  for (const z of [-14, 14]) for (const x of [-14, 14]) bolt(front, x, -24, z);
  const brand = group(front, -w * 0.29, -24, 0);
  brand.rotation.x = pi;
  stamp(brand, "A E R A", 0, 0.5, -6, 72, 14);
  stamp(brand, "VECTOR   /   " + "X" + n, 0, 0.5, 11, 60, 8);
  box(front, ink, 0, -5, 0, w, 16, 111);
  for (let i = 0; i < w - 14; i += 2.8)
    box(front, alloy, -w / 2 + 7 + i, -5, 0, 1, 18, 115);
  for (let i = 0; i < 3; i++)
    tube(front, copper, 0, -7 + i * 4, 57, 1.6, w - 18).rotation.z = pi / 2;
  box(front, graphite, 0, 4, 0, w, 3, 117);
  for (const s of [-1, 1]) {
    box(front, snow, 0, 14, 55 * s, w, 21, 8, 2);
    box(front, enamel, s * (w / 2 - 4), 14, 0, 8, 21, 110, 2);
    for (const end of [-1, 1]) bolt(front, (w / 2 - 6) * end, 25, 54 * s);
  }
  const pitch = Math.min(108, (w - 10) / n);
  for (let j = 0; j < n; j++)
    fan(front, (j - (n - 1) / 2) * pitch, 6, 0, pitch - 2);
  shield(front, w, n, pitch);
  // Open fin stack along the spine. Only the two end caps and the light bar span its depth.
  for (const side of [-1, 1]) {
    box(g, tungsten, 0, 128, side * 19, w - 3, 5, 5, 1);
    box(g, snow, side * (w * 0.5 - 8), 128, 0, 14, 6, 42, 1);
  }
  for (let i = 0; i < w - 11; i += 3.1)
    box(g, alloy, 5 + i - w * 0.5, 126, 0, 1, 5, 35);
  mill(g, ink, 129, 2, [
    [-w * 0.47, -18],
    [w * 0.19, -18],
    [w * 0.12, 17],
    [-w * 0.39, 17],
  ]);
  for (let j = 0; j < 16; j++)
    box(
      g,
      j % 3 ? lights : bronze,
      -w * 0.32 + j * 6.3,
      132,
      12,
      4.2,
      1.3,
      6,
    ).rotation.y = 0.48;
  for (let j = 0; j < 8; j++)
    box(g, bronze, w * 0.34 + j * 3, 132, -8, 1, 2, 9);
  label(brand, 0, 0.7, 30, 42, 16, "VECTOR", "PCIe   /   16X");

  stamp(g, p.name.toUpperCase(), -w * 0.18, 132, -5, 123, 17, "#dbe8f7");
  box(g, lights, -w * 0.12, 132, 18, w * 0.63, 2, 2.5);
  for (let i = 0; i < 9; i++)
    box(g, alloy, w * 0.24 + i * 5, 130, 0, 2, 3, 26).rotation.y = 0.32;
  for (let j = 0; j < 8; j++) box(g, ink, 92 + j * 3, 131, -6, 2, 3, 6);
  box(g, pcb, -37, 7, -15, 119, 10, 2);
  for (let j = 0; j < 65; j++)
    if (j !== 9) box(g, brass, -93 + j * 1.75, 4, -15, 1.3, 8, 2.5);
  box(g, alloy, -w / 2, 66, 0, 3, 130, 50);
  for (let j = 0; j < 4; j++) {
    box(g, ink, -w / 2 - 2, 25 + 24 * j, -10, 3, 17, 9);
    box(g, chrome, -w / 2 - 4, 25 + 24 * j, -10, 1, 13, 2);
  }
  for (let j = 0; j < 15; j++)
    box(g, ink, -w / 2 - 2, 15 + j * 7.2, 11, 2, 3, 19);
}
export function psu(g: G, p: Extract<Part, { type: "PSU" }>) {
  const name = p.name.split(" ")[0].toUpperCase();
  box(g, graphite, 0, 67, 0, 158, 134, 93, 3);
  box(g, snow, 0, 135, 0, 159, 3, 93);
  fan(g, -19, 137, 0, 86, false);
  for (let j = 0; j < 6; j++)
    ring(g, graphite, -19, 156, 0, 11 + j * 5.25, 0.75);
  for (const z of [-1, 1])
    box(g, alloy, -19, 156.7, z, 80, 1.5, 1.5).rotation.y = z * 0.79;
  box(g, ink, 52, 137, 0, 49, 1, 85, 1);
  label(g, 52, 137.7, 20, 43, 21, p.name, p.rating + " / " + p.form);
  stamp(g, name, 52, 137.7, -26, 39, 11, "#f9faff");
  for (const s of [-1, 1]) box(g, bronze, 52, 138, s * 39, 40, 1.2, 2);
  stamp(g, p.watts + " W", 52, 137.7, -9, 42, 11, "#ffb445");
  for (const s of [-1, 1]) {
    box(g, snow, 0, 65, 47 * s, 149, 113, 2, 1);
    const face = group(g, 0, 67, 48.5 * s);
    face.rotation.x = (s * pi) / 2;
    box(face, ink, 0, 0.25, 0, 138, 1, 104, 1);
    stamp(face, p.name.toUpperCase(), 0, 1, -30, 110, 21, "#f2f6ff");
    label(
      face,
      0,
      1,
      15,
      119,
      55,
      p.watts + " W   /   DC OUTPUT",
      p.rating + "  /  " + p.form,
    );
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      box(g, ink, 80, 24 + 28 * i, -26 + j * 25, 4, 17, 21);
      for (let k = 0; k < 6; k++)
        box(
          g,
          alloy,
          82.1,
          20 + 28 * i + Math.floor(k / 3) * 7,
          -32 + j * 25 + (k % 3) * 6,
          1,
          3,
          3,
        );
    }
}
export function storage(g: G, p: Part) {
  if (p.type === "SSD" && p.port === "M.2") {
    box(g, pcb, 0, 1, 0, 89, 2, 23);
    for (let j = 0; j < 12; j++)
      box(g, brass, -42, 1, -9 + j * 1.65, 5, 2.3, 1);
    for (let j = 0; j < 4; j++) box(g, ink, -30 + j * 19, 3.5, 0, 16, 3, 18);
    box(g, p.id === "s2" ? alloy : graphite, 0, 5.6, 0, 71, 1, 20);
    label(g, -6, 6.5, 0, 52, 18, p.name, "M.2  2280   /    NVMe", true);
    for (const s of [-1, 1]) box(g, bronze, 0, 6.4, s * 9, 70, 0.6, 0.8);
    for (let i = 0; i < 5; i++) box(g, lights, 23 + i * 2, 6.4, 0, 1, 1, 15);
    bolt(g, 40, 3, 0, 3);
    return;
  }
  const hard = p.type === "HDD",
    w = hard ? 146 : 101,
    d = hard ? 97 : 75,
    h = hard ? 23 : 11;
  box(g, graphite, 0, h / 2, 0, w, h, d, 3);
  box(g, hard ? chrome : snow, 0, h, 0, w - 3, 2, d - 3, 1);
  if (hard) {
    tube(g, alloy, -21, 24, 0, 38, 1);
    for (const r of [10, 14, 34, 36]) ring(g, chrome, -21, 25, 0, r, 0.65);
    tube(g, graphite, -21, 25, 0, 8, 1);
    bolt(g, -21, 26, 0, 4);
    box(g, enamel, 40, 25, 0, 39, 1, 76);
    label(g, 40, 26, -14, 38, 34, p.name, "SATA  /  3.5");
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3;
      tube(g, ink, -21 + 12 * Math.cos(t), 25.7, 12 * Math.sin(t), 1.23, 0.6);
    }

    for (let i = 0; i < 13; i++)
      box(g, ink, 25 + i * 2.4, 25.8, 21, i % 2 ? 0.85 : 1.7, 0.45, 18);
  } else {
    box(g, ink, 0, 12.5, 0, 81, 1, 52, 0);
    for (let i = 0; i < 7; i++)
      box(
        g,
        i % 2 ? bronze : tungsten,
        -36 + i * 12,
        13.3,
        22,
        8,
        0.7,
        3,
      ).rotation.y = -0.25;
    stamp(g, p.name, 0, 13.2, -7, 64, 16, "#ffffff");
    stamp(g, p.spec, 0, 13.2, 12, 55, 7, "#84dfef");
  }
  fasten(g, w - 13, d - 13, h + 1.3);
  for (let j = 0; j < 16; j++) box(g, brass, -26 + j * 3, 4, -d / 2, 2, 2, 3);
}
