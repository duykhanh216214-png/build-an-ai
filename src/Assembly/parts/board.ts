import { label, boardDetails, mill, bronze, tungsten } from "./precision";
import {
  T,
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
  paint,
  panel,
  fasten,
} from "./finish";
import type { Part } from "../../Shop/catalog";
const trace = paint(1024, 1200, (c) => {
  c.fillStyle = "#162433";
  c.fillRect(0, 0, 1024, 1200);
  let seed = 95;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 58; j++) {
    const x = rnd() * 1024,
      y = rnd() * 1200,
      d = rnd() * 85 + 24;
    c.strokeStyle = j % 3 === 1 ? "#596055" : "#324556";
    c.lineWidth = 1.7;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(x + i * 5, y);
      c.lineTo(x + i * 5, y + d);
      c.lineTo(x + i * 5 + 47, y + d + 47);
      c.lineTo(x + i * 5 + 47, y + 2 * d + 47);
      c.stroke();
      c.fillStyle = "#b0a98f";
      c.fillRect(x + i * 5 + 46, y + 2 * d + 47, 3, 3);
    }
  }
  c.strokeStyle = "#b8c2c4";
  c.font = "13px monospace";
  for (let i = 0; i < 240; i++) {
    const x = rnd() * 1000,
      y = rnd() * 1190;
    c.strokeRect(x, y, 18, 7);
    c.fillStyle = "#85929c";
    c.fillText("R" + i, x, y - 3);
  }
}) as T.MeshStandardMaterial;
trace.roughness = 0.54;
trace.metalness = 0.33;
function socket(g: G) {
  box(g, ink, 0, 3, 0, 62, 6, 62, 2);
  box(g, alloy, 0, 7, 0, 59, 2, 60);
  box(g, graphite, 0, 8, 0, 50, 1, 51);
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 24; i++) {
      if (i > 7 && i < 16 && j > 7 && j < 16) continue;
      box(g, brass, -21.85 + i * 1.9, 9, -21.85 + j * 1.9, 1.1, 1.6, 1.16);
    }
  for (const s of [-1, 1]) {
    box(g, chrome, s * 27, 10, 0, 4, 3, 59);
    box(g, chrome, 0, 10, s * 27, 51, 3, 4);
  }
  tube(g, chrome, 32, 10, 1, 1, 61).rotation.x = pi / 2;
  tube(g, chrome, 29, 11, 31, 1, 7).rotation.z = pi / 2;
  fasten(g, 53, 54, 12, 2);
}
export function motherboard(g: G, p: Part) {
  if (p.type !== "Mainboard") return;
  const shroud = p.tier >= 2 ? snow : alloy;
  box(g, pcb, 0, 3, 0, 260, 6, 304, 2);
  panel(g, trace, 0, 6.08, 0, 259, 303).rotation.x = -pi / 2;
  socket(group(g, -35, 6, -75));
  boardDetails(g);
  mill(g, tungsten, 16, 3, [
    [-86, 16],
    [-68, 16],
    [-62, 21],
    [-62, 38],
    [-81, 38],
    [-86, 33],
  ]);
  for (let j = 0; j < 7; j++)
    box(
      g,
      j === 0 ? bronze : alloy,
      -82 + j * 2.85,
      19.8,
      27,
      2,
      1,
      16,
    ).rotation.y = -0.34;

  for (const x of p.slots === 2 ? [43, 83] : [43, 61, 83, 101]) {
    box(g, x === 43 || x === 83 ? graphite : alloy, x, 9, -71, 11, 6, 136);
    box(g, ink, x, 12, -71, 5, 1, 126);
    for (let i = 0; i < 55; i++)
      box(g, brass, x, 12.5, -131 + i * 2.2, 2, 0.45, 0.65);
    for (const s of [-1, 1]) box(g, snow, x, 13, -71 + s * 65, 11, 7, 5, 1);
  }
  for (const z of p.extra ? [97, 139] : [97]) {
    box(g, z === 97 ? chrome : graphite, -35, 10, z, 153, 8, 11);
    box(g, ink, -36, 14, z, 146, 1, 5);
    for (let n = 0; n < 66; n++)
      box(g, brass, -105 + n * 2.1, 14.5, z, 0.75, 0.4, 2.6);
    box(g, snow, 45, 15, z, 12, 4, 10);
  }
  box(g, graphite, -56, 10, 30, 6, 8, 24);
  tube(g, brass, 26, 9, 30, 3, 6);
  for (let n = 0; n < 10; n++) {
    box(g, alloy, -85 + n * 11, 11, -114, 9, 10, 9);
    box(g, ink, -85 + n * 11, 9, -124, 7, 6, 5);
    tube(g, alloy, -73, 12, -105 + n * 10, 3.7, 12);
    tube(g, chrome, -73, 18.4, -105 + n * 10, 3, 0.8);
    box(g, ink, -74, 19, -105 + n * 10, 1, 0.3, 4);
  }
  const sink = (x: number, z: number, w: number, h: number) => {
    box(g, graphite, x, 15, z, w, 17, h);
    box(g, shroud, x, 25, z, w, 5, h, 2);
    for (let i = 0; i < Math.floor(w / 4) - 1; i++)
      box(g, alloy, x - w / 2 + 4 + i * 4, 28, z, 1, 2, h - 4);
  };
  sink(-34, -138, 111, 18);
  sink(-91, -63, 21, 119);
  sink(90, 62, 54, 40);
  box(g, ink, 91, 31, 62, 52, 4, 17);
  stamp(g, "AERA", 91, 33.2, 62, 39, 11, "#f1f6ff");
  box(g, lights, 91, 33, 74, 45, 2, 2);
  // I/O shield and alternating USB, display, network and audio sockets.
  box(g, shroud, -117, 26, -63, 24, 40, 151, 2);
  for (let j = 0; j < 7; j++) {
    const z = -125 + j * 21;
    box(g, chrome, -129, 21, z, 4, 25, 17);
    for (let k = 0; k < 2; k++) {
      box(g, ink, -131.2, 15 + k * 11, z, 2, 7, 14);
      box(g, k ? brass : alloy, -132, 16 + k * 11, z, 1, 1.7, 11);
    }
  }
  stamp(g, "S T R A T A", -117, 46.2, -48, 74, 13, "#729fc4").rotation.order =
    "YXZ";
  g.children.at(-1)!.rotation.y = pi / 2;
  for (let i = 0; i < 12; i++) {
    for (const s of [-1, 1]) {
      box(g, graphite, 120 + s * 2.7, 14, -101 + i * 5, 4.8, 15, 4.8);
      box(g, ink, 120 + s * 2.7, 21.6, -101 + i * 5, 3, 0.3, 3);
    }
  }
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 5; i++) {
      const x = -88 + j * 14,
        z = -3 + i * 4;
      box(g, ink, x, 7.4, z, 8, 2, 2);
      for (const s of [-1, 1]) box(g, alloy, x + 4 * s, 7.6, z, 1, 2.2, 2);
    }
  for (const x of [-98, -72, -43, -14, 16, 44]) {
    box(g, ink, x, 8.4, 57, 17, 4, 16);
    for (let k = 0; k < 8; k++)
      for (const s of [-1, 1])
        box(g, alloy, x - 7 + k * 2, 8, 57 + s * 9, 1, 2, 2.6);
  }
  tube(g, graphite, -100, 10, 30, 13, 7);
  tube(g, chrome, -100, 14, 30, 11, 1);
  stamp(g, "+", -100, 14.7, 30, 8, 8);
  stamp(g, p.name, -32, 6.4, 78, 101, 13, "#dde5ef");
  for (const x of [-120, 0, 120])
    for (const z of [-142, 0, 142]) {
      tube(g, brass, x, 6.3, z, 4, 0.4);
      bolt(g, x, 7, z);
    }
}
export function processor(g: G, p: Part) {
  box(g, pcb, 0, 1, 0, 49, 2, 49);
  box(g, alloy, 0, 4, 0, 41, 4, 41, 1.6);
  box(g, chrome, 0, 6, 0, 37, 4, 37, 1.2);
  for (let side = 0; side < 4; side++) {
    const rim = group(g);
    rim.rotation.y = (side * pi) / 2;
    box(rim, alloy, 0, 7.84, 17.6, 30, 0.24, 0.55);
    for (let j = 0; j < 3; j++)
      box(rim, graphite, -9 + j * 9, 2.11, 23.5, 4, 0.34, 0.59);
  }
  for (let i = 0; i < 4; i++) {
    const side = group(g);
    side.rotation.y = (pi * i) / 2;
    for (let j = -1; j <= 1; j++)
      box(side, chrome, 20, 5, j * 13, 5, 6, 6, 0.7);
    for (let j = 0; j < 14; j++)
      box(side, brass, 21, 2.6, -16 + j * 2.4, 1.3, 1, 0.8);
  }
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < 20; i++)
      if (Math.abs(i - 10) > 4 || Math.abs(j - 10) > 4)
        box(g, brass, -20 + i * 2.1, -0.1, -20 + j * 2.1, 1.45, 0.3, 1.45);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 9; i++)
      if ((i * j + j + i) % 3)
        box(g, graphite, 9 + i * 0.53, 8.14, -14 + j * 0.55, 0.47, 0.2, 0.5);
  for (const x of [-22, 22])
    for (let j = 0; j < 4; j++) box(g, ink, x, 3, -10 + j * 6, 2, 1, 2);
  stamp(g, p.brand, 0, 8.12, -6, 27, 6);
  stamp(g, p.name, 0, 8.13, 1, 30, 3.9);
  stamp(g, "AX7   8F3K  /  01", 0, 8.15, 8, 24, 2.5);
  stamp(g, "DIFFUSED IN TW", 0, 8.15, 12, 16, 1.7);
  box(g, brass, -23, 2.3, -23, 2, 0.6, 2);
}
export function memory(g: G, p: Part) {
  if (p.type !== "RAM") return;
  for (const x of p.sticks === 1 ? [-9] : [-9, 9]) {
    const r = group(g, x);
    box(r, pcb, 0, 16, 0, 2, 31, 130);
    for (let j = 0; j < 62; j++)
      if (j !== 26) box(r, brass, 0, 2, -60 + j * 1.98, 2.4, 4, 1.3);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 8; j++)
        box(r, ink, 1.7 * s, 15, -53 + j * 15, 2, 15, 12);
      box(r, p.ddr === 4 ? graphite : snow, s * 3.7, 22, 0, 2.6, 28, 128, 1);
      const tag = group(r, s * 5.2, 22, 0);
      tag.rotation.z = (-s * pi) / 2;
      tag.rotation.order = "ZYX";
      tag.rotation.y = (s * pi) / 2;
      mill(tag, tungsten, 0, 0.75, [
        [-62, -12],
        [-38, -12],
        [-29, -8],
        [49, -8],
        [62, 6],
        [62, 12],
        [24, 12],
        [17, 8],
        [-48, 8],
      ]);
      mill(tag, ink, 1, 0.44, [
        [-38, -7],
        [27, -7],
        [36, 7],
        [-29, 7],
      ]);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 4; j++)
          box(
            tag,
            j === 3 ? bronze : chrome,
            side * (42 + j * 4),
            1.25,
            0,
            1.7,
            0.72,
            15,
          ).rotation.y = -0.47;
        bolt(tag, side * 59, 0.83, -side * 9, 1.68);
      }
      box(tag, bronze, 0, 0.3, -11.5, 65, 0.6, 1.1);
      if (s > 0) stamp(tag, p.name, 0, 1.92, 0, 49, 8, "#e0efff");
      else
        label(tag, 0, 1.92, 0, 47, 13, p.ddr === 4 ? "DDR4" : "DDR5", p.name);
    }
    box(r, graphite, 0, 36, 0, 10, 3, 129, 1);
    box(r, lights, 0, 39, 0, 8, 5, 123, 2);
    for (let k = -2; k <= 2; k++)
      box(r, tungsten, 0, 41.6, k * 18, 9, 1, 2).rotation.y = 0.4;
    for (const z of [-56, 56]) box(r, chrome, 0, 39, z, 10, 6, 4);
  }
}
