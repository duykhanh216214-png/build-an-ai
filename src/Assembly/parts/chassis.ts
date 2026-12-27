import { vents, tungsten, bronze } from "./precision";
import {
  box,
  tube,
  group,
  pi,
  alloy,
  enamel,
  snow,
  ink,
  graphite,
  chrome,
  glass,
  grille,
  stamp,
  lights,
  mesh,
  fasten,
  bolt,
  brass,
  T,
  type G,
  finish,
  panel,
} from "./finish";
import { fan } from "./cooling";
export function chassis(g: G, count = 3, name = "Airflow M1") {
  vents(g);
  box(g, snow, 0, 3, 0, 550, 6, 490, 3);
  box(g, graphite, 0, 7, 0, 525, 5, 466);
  for (const x of [-228, 1, 216]) {
    box(g, alloy, x, 9, 0, 9, 2, 456);
    for (const z of [-204, -101, 75, 212]) bolt(g, x, 10, z);
  }
  for (const x of [-231, -111, 9])
    for (const z of [-207, -65, 77]) tube(g, brass, x, 14, z, 3.6, 8);
  for (const z of [-126, -19, 69]) {
    box(g, ink, 48, 9, z, 27, 3, 71, 1);
    for (let i = -2; i <= 2; i++)
      box(g, graphite, 48, 11, z + i * 13, 23, 1, 2);
  }

  for (const s of [-1, 1]) {
    // Extruded rails with recessed screw channels.
    box(g, enamel, 0, 113, s * 240, 550, 218, 7, 2);
    for (const y of [13, 215]) {
      box(g, snow, 0, y, s * 231, 543, 14, 11, 2);
      box(g, alloy, 0, y, s * 244, 529, 4, 2);
      box(g, snow, 269 * s, y, 0, 11, 15, 477, 2);
    }
    box(g, alloy, 0, 221, s * 234, 538, 1, 2);
    for (const z of [-230, 230]) {
      box(g, snow, s * 268, 112, z, 13, 218, 14, 2);
      bolt(g, s * 268, 222, z, 3.6);
    }
    box(g, ink, s * 204, 111, 246, 67, 166, 5);
    box(g, snow, s * 204, 111, 248, 62, 164, 3);
    box(g, graphite, 0, 113, s * 244, 309, 152, 2);
    panel(g, grille, 0, 113, s * 245.6, 306, 149);
    for (const x of [-211, 211]) bolt(g, x, 222, s * 232, 2.6);
  }
  // Front intake. Fans face out through a clear panel and perforated edge vents.
  box(g, glass, 271, 112, 0, 3, 158, 447);
  for (let i = 0; i < count; i++) {
    const pitch = Math.min(141, 420 / count),
      z = (i - (count - 1) / 2) * pitch;
    const f = group(g, 238, 112, z);
    f.rotation.z = -pi / 2;
    fan(f, 0, 0, 0, pitch - 5, true, 1 + (i % 3));
  }
  for (const y of [24, 200]) {
    box(g, snow, 269, y, 0, 10, 28, 455);
    box(g, graphite, 274, y, 0, 1, 13, 417);
    panel(g, grille, 274.8, y, 0, 415, 12).rotation.y = pi / 2;
  }
  for (const y of [42, 181]) box(g, alloy, 235, y, 0, 4, 6, 436);
  for (const s of [-1, 1]) {
    box(g, tungsten, 272, 224, s * 119, 5, 2, 172);
    for (let k = 0; k < 8; k++)
      box(g, bronze, 272, 225.5, 119 * s + k * 6, 4, 0.8, 2);
    for (const j of [-1, 0, 1]) {
      box(g, graphite, 229, 184 * s * 0.31 + 112, 141 * j, 6, 12, 118, 1);
      box(g, lights, 225, 184 * s * 0.31 + 112, 141 * j, 2, 4, 98);
    }
  }
  // Back panel with separate I/O cutouts, PCI covers and PSU bracket.
  box(g, snow, -269, 112, 0, 8, 215, 456);
  for (const [y, z, w, h] of [
    [146, -126, 126, 126],
    [76, 165, 102, 115],
    [57, -121, 131, 46],
  ]) {
    box(g, graphite, -273, y, z, 2, h, w);
    panel(g, grille, -274.5, y, z, w - 3, h - 3).rotation.y = -pi / 2;
  }
  for (let j = 0; j < 7; j++) {
    const z = -44 + j * 20;
    box(g, graphite, -273, 109, z, 2, 139, 17);
    for (let i = 0; i < 14; i++) box(g, alloy, -274.5, 55 + i * 8, z, 1, 2, 14);
  }
  box(g, ink, -275, 65, 142, 5, 28, 36, 2);
  box(g, graphite, -278, 65, 142, 2, 21, 29);
  for (const z of [135, 142, 149])
    box(g, chrome, -280, z === 142 ? 70 : 62, z, 4, 6, 1);
  for (let i = 0; i < 12; i++)
    box(g, alloy, -263, 134, -183 + i * 10, 4, 98, 3);
  for (let j = 0; j < 4; j++)
    box(g, graphite, -264, 114, -35 + j * 20, 2, 159, 15);
  box(g, snow, 0, 25, 104, 524, 28, 6, 2);
  box(g, lights, 0, 39, 104, 493, 2, 3);
  for (const [x, z, w] of [
    [-166, 164, 168],
    [31, 164, 143],
    [170, 164, 102],
    [144, -140, 121],
  ]) {
    for (const i of [-1, 1]) box(g, alloy, x + (i * w) / 2, 10, z, 3, 1, 89);
  }
  for (const [x, t] of [
    [-166, "PSU"],
    [30, "HDD"],
    [170, "SSD"],
  ] as const)
    stamp(g, t, x, 10.8, 164, 47, 11, "#8f9eb1");
  // Removable bottom dust filters, with mounting rails for three 120 mm fans.
  const deck = group(g, 0, 132, 235);
  deck.rotation.x = -pi / 2;
  for (const x of [-134, 0, 134]) {
    box(deck, snow, x, 2, 0, 132, 5, 132, 2);
    tube(deck, graphite, x, 5, 0, 58, 1);
    for (let i = 0; i < 8; i++) {
      const r = 9 + i * 6.4;
      mesh(
        deck,
        alloy,
        new T.RingGeometry(r - 1.35, r + 1.35, 48),
        x,
        6,
        0,
      ).rotation.x = -pi / 2;
    }
    for (const a of [-0.785, 0.785])
      box(deck, snow, x, 7, 0, 3, 2, 125).rotation.y = a;
    tube(deck, chrome, x, 8, 0, 12, 2);
    ringDeck(deck, x);
    fasten(group(deck, x), 110, 110, 5);
  }
  for (const z of [-70, 70]) box(deck, alloy, 0, 3, z, 437, 6, 4);
  box(deck, lights, 0, 6, -70, 417, 2, 2);
  // Front I/O and rear cable management cover.
  for (let j = 0; j < 2; j++) {
    box(g, ink, 142 + j * 23, 222, 238, 16, 2, 7);
    box(g, alloy, 142 + j * 23, 223.2, 238, 12, 1, 2);
  }
  tube(g, graphite, 115, 222, 238, 4, 2);
  stamp(g, name.toUpperCase(), -176, 222.4, 238, 104, 9);
  for (let j = 0; j < 3; j++) {
    const x = -148 + j * 148;
    box(g, alloy, x, -0.7, 0, 116, 2, 301);
    for (let i = 0; i < 18; i++)
      box(g, graphite, x, -2, -133 + i * 15, 85, 1, 5);
  }
}
function ringDeck(g: G, x: number) {
  mesh(g, lights, new T.RingGeometry(57, 59, 56), x, 7.4, 0).rotation.x =
    -pi / 2;
  for (let j = 0; j < 10; j++) {
    const k = group(g, x, 8, 0);
    k.rotation.y = (j * pi) / 5;
    box(k, tungsten, 0, 0, 36, 1.6, 1, 47);
  }
}
export function lid() {
  const g = new T.Group();
  box(g, glass, -275, 0, 0, 530, 5, 470);
  for (const s of [-1, 1]) {
    box(g, snow, -275, 0, s * 238, 550, 8, 14, 2);
    box(g, snow, -275 + s * 268, 0, 0, 14, 8, 467, 2);
    box(g, graphite, -275, 0, s * 230, 518, 5, 3);
    box(g, graphite, -275 + s * 259, 0, 0, 3, 5, 455);
    box(g, chrome, -3, 0, s * 165, 8, 9, 46, 2);
  }
  fasten(group(g, -275, 0, 0), 532, 474, 4.5, 4);
  return finish(g);
}
