import {
  T,
  mesh,
  paint,
  panel,
  group,
  box,
  tube,
  ring,
  bolt,
  ink,
  alloy,
  chrome,
  graphite,
  lights,
  brass,
  pi,
  type G,
} from "./finish";
// Milled profiles in the horizontal XZ plane. Shared finishes are batched with the part.
export function mill(
  g: G,
  m: T.Material,
  y: number,
  h: number,
  path: number[][],
) {
  const shape = new T.Shape(path.map(([x, z]) => new T.Vector2(x, -z)));
  const geo = new T.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelSize: 0.42,
    bevelThickness: 0.32,
    bevelSegments: 1,
  });
  geo.rotateX(-pi / 2);
  mesh(g, m, geo, 0, y, 0);
}
export const tungsten = new T.MeshStandardMaterial({
  color: "#50576a",
  metalness: 0.81,
  roughness: 0.32,
});
export const bronze = new T.MeshStandardMaterial({
  color: "#dfaf70",
  metalness: 0.78,
  roughness: 0.27,
});
const tags = new Map<string, T.Material>();
export function label(
  g: G,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  title: string,
  sub: string,
  dark = false,
) {
  const key = title + sub + dark;
  if (!tags.has(key))
    tags.set(
      key,
      paint(512, 256, (c) => {
        const paper = dark ? "#131c2b" : "#d1d6d8",
          text = dark ? "#f4f8fe" : "#0c1a2a";
        c.fillStyle = paper;
        c.fillRect(0, 0, 512, 256);
        c.fillStyle = text;
        c.font = "900 47px sans-serif";
        c.fillText(title, 19, 60, 410);
        c.font = "bold 22px monospace";
        c.fillText(sub, 20, 96, 467);
        c.fillRect(19, 114, 472, 3);
        c.fillStyle = "#e69936";
        c.fillRect(448, 17, 42, 42);
        c.fillStyle = text;
        c.font = "bold 19px monospace";
        c.fillText("SN  0534-27-AER  //  REV 02", 20, 226);
        for (let j = 0; j < 88; j++)
          c.fillRect(21 + j * 4, 137, 1 + ((j * j * 13) % 3), 60);
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 16; j++)
            if (((i + 4) * (j + 7) + i * i) % 7 < 3)
              c.fillRect(397 + i * 6, 134 + j * 6, 6, 6);
      }),
    );
  panel(g, tags.get(key)!, x, y, z, w, h).rotation.x = -pi / 2;
}
export function shield(g: G, w: number, n: number, pitch: number) {
  const edge = w / 2;
  for (let j = 0; j < n - 1; j++) {
    const p = (j - (n - 2) / 2) * pitch;
    for (const side of [-1, 1]) {
      const t = group(g, p, 0, 0);
      if (side < 0) t.rotation.y = pi;
      mill(t, tungsten, 25.5, 2, [
        [-23, 53],
        [-8, 29],
        [0, 12],
        [8, 29],
        [23, 53],
      ]);
      for (let k = 0; k < 3; k++)
        box(t, k === 1 ? bronze : ink, 0, 28, 34 + k * 6, 10 + 6 * k, 1, 2);
    }
  }
  for (const side of [-1, 1]) {
    const t = group(g);
    if (side < 0) t.rotation.y = pi;
    mill(t, graphite, 24, 3, [
      [-edge + 3, 58],
      [-edge + 15, 47],
      [-edge * 0.42, 47],
      [-edge * 0.34, 52],
      [edge * 0.52, 52],
      [edge * 0.57, 58],
    ]);
    box(t, bronze, -edge * 0.71, 27.6, 54, edge * 0.39, 1, 2);
    for (let j = 0; j < 8; j++)
      box(t, alloy, edge - 16 - j * 4, 26.1, 51, 1.5, 1, 12).rotation.y = -0.36;
  }
}
export function boardDetails(g: G) {
  // Super I/O package, pin headers, audio capacitors, right-angle SATA sockets
  const io = group(g, 81, 6, 113);
  io.rotation.y = pi * 0.25;
  box(io, ink, 0, 2, 0, 28, 3, 28, 0.8);
  for (let s = 0; s < 4; s++) {
    const side = group(io);
    side.rotation.y = (s * pi) / 2;
    for (let i = -7; i <= 7; i++)
      box(side, chrome, 15, 1.2, 1.55 * i, 2.7, 1.1, 0.66);
  }
  label(io, 0, 3.62, 0, 22, 11, "AERA", "SUPER I/O   2.1", true);
  for (let k = 0; k < 6; k++) {
    const x = -119,
      z = 41 + k * 16;
    tube(g, ink, x, 14, z, 5.5, 14);
    tube(g, bronze, x, 21, z, 5, 0.95);
    box(g, chrome, x, 21.6, z, 7, 0.25, 0.6);
  }
  for (let j = 0; j < 3; j++) {
    const z = 14 + j * 16;
    box(g, graphite, 117, 13, z, 22, 13, 14, 1);
    for (const k of [0, 1]) {
      box(g, ink, 128, 10 + k * 6, z, 1, 4, 11);
      box(g, brass, 128.6, 10 + k * 6, z, 0.4, 1, 8);
    }
  }
  for (const [x, z] of [
    [77, 141],
    [109, 83],
    [60, -12],
    [-105, -146],
  ]) {
    box(g, ink, x, 8, z, 21, 4, 8);
    for (let i = -2; i <= 2; i++)
      for (const s of [-2, 2])
        box(g, brass, x + i * 3.4, 12, z + s, 1.2, 5, 1.2);
  }
  for (let j = 0; j < 4; j++) {
    const x = -79 + 22 * j;
    box(g, ink, x, 29, -138, 8, 1, 14).rotation.y = 0.52;
  }
  for (let j = 0; j < 7; j++)
    box(g, tungsten, -117, 46.5, -113 + j * 5, 20, 1.5, 2).rotation.y = -0.22;
  box(g, bronze, -107, 46.5, -42, 2, 1, 102);
  label(g, 71, 6.4, 15, 49, 22, "STRATA", "NVMe    /    PCI EXPRESS", true);
}
export function vents(g: G) {
  for (let i = 0; i < 3; i++) {
    const x = group(g, 140, 11, -118 + i * 82);
    for (let j = -4; j <= 4; j++)
      box(x, ink, j * 13, 0, 0, 7, 2, 70).rotation.y = -0.2;
  }
  for (const x of [71, 208]) {
    box(g, graphite, x, 12, -50, 6, 6, 331);
    for (const z of [-195, -62, 74]) bolt(g, x, 16, z, 2.9);
  }
  for (let j = 0; j < 7; j++) {
    const z = -28 + j * 18;
    box(g, ink, -263, 121, z, 5, 132, 15);
    for (let k = 0; k < 9; k++)
      box(g, tungsten, -259, 70 + k * 12, z, 3, 6, 11);
  }
  for (const x of [-260, 254]) {
    for (const z of [-212, 212]) {
      const p = group(g, x, 221, z);
      box(p, graphite, 0, 1, 0, 14, 2, 27, 1);
      bolt(p, 0, 2, 0, 4);
    }
  }
  for (const z of [-217, 217]) {
    box(g, ink, 0, 19, z, 500, 10, 8);
    box(g, lights, 0, 25, z, 488, 1.5, 2);
  }
}
// Flat LCD face on the pump. Redraw only when a displayed value changes.
const readings = new WeakMap<T.Material, string>();
export const telemetry = paint(256, 256, () => {}, true) as T.MeshBasicMaterial;
export function updatePump(
  on: boolean,
  temp: number,
  rpm: number,
  display = telemetry,
) {
  const tag = on ? Math.round(temp) + "/" + Math.round(rpm / 10) : "off";
  if (readings.get(display) === tag) return;
  readings.set(display, tag);
  const c = (display.map!.image as HTMLCanvasElement).getContext("2d")!;
  c.clearRect(0, 0, 256, 256);
  c.beginPath();
  c.arc(128, 128, 127, 0, 7);
  c.fillStyle = "#061221";
  c.fill();
  c.textAlign = "center";
  c.fillStyle = "#b9d6e9";
  c.font = "bold 27px sans-serif";
  c.fillText(on ? "CPU" : "A E R A", 128, on ? 79 : 138);
  if (on) {
    for (let i = 0; i < 44; i++) {
      const a = 0.78 * pi + (i * 1.44 * pi) / 44;
      c.beginPath();
      c.arc(128, 128, 112, a, a + 0.069);
      c.lineWidth = 11;
      c.strokeStyle =
        i < temp * 0.44 ? (temp > 78 ? "#ff7846" : "#57ebff") : "#25425a";
      c.stroke();
    }
    c.fillStyle = "#fff";
    c.font = "bold 81px sans-serif";
    c.fillText(Math.round(temp) + "°", 132, 160);
    c.fillStyle = "#72eaff";
    c.font = "bold 22px monospace";
    c.fillText(Math.round(rpm / 10) * 10 + " RPM", 128, 202);
  }
  display.map!.needsUpdate = true;
}
updatePump(false, 0, 0);
