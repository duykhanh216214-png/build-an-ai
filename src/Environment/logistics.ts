import {
  T,
  group,
  box,
  tube,
  paint,
  panel,
  metal,
  slate,
  al,
  black,
  coal,
  chrome,
  rubber,
  orange,
  ivory,
  q,
  screw,
  badge,
  ring,
  geo,
  type G,
} from "./kit";
const seal = paint(640, 128, (c) => {
  c.fillStyle = "#166372";
  c.fillRect(0, 0, 640, 128);
  c.fillStyle = "#ecf5ec";
  c.font = "bold 61px monospace";
  c.fillText("QC  /  SEALED", 29, 86);
  for (let j = 0; j < 29; j++)
    c.fillRect(530 + j * 3, 18, ((j * 11) % 3) + 1, 92);
});
const corner = metal("#9e764e", 0, 0.96);
export function protect(p: G) {
  for (const x of [-0.461, 0.461])
    for (const s of [-1, 1]) {
      box(p, corner, x, 0.68, s * 0.45, 0.077, 0.134, 0.008);
      box(
        p,
        corner,
        Math.sign(x) * 0.497,
        0.68,
        s * 0.416,
        0.008,
        0.134,
        0.075,
      );
      box(p, corner, x, 0.752, s * 0.416, 0.077, 0.007, 0.075);
    }
  panel(p, seal, 0, 0.707, 0.455, 0.247, 0.053);
  panel(p, seal, 0, 0.756, 0.366, 0.247, 0.053).rotation.x = -q;
}
export function spine(
  p: G,
  w: number,
  h: number,
  d: number,
  label: string,
  accent: string,
) {
  for (const s of [-1, 1]) {
    const side = group(p, s * (w * 0.5 + 0.003), 0, 0);
    side.rotation.y = s * q;
    badge(
      side,
      label,
      0,
      0,
      0.002,
      h * 0.676,
      d * 0.253,
      "#112432",
      accent,
    ).rotation.z = -q;
    panel(side, seal, 0, -h * 0.417, 0.003, d * 0.595, h * 0.087);
    box(side, slate, 0, h * 0.334, 0, d * 0.949, h * 0.021, 0.005);
  }
  panel(p, seal, 0, h * 0.502, d * 0.328, w * 0.292, d * 0.092).rotation.x = -q;
}
export function fixture(p: G, w: number, h: number, d: number) {
  for (const s of [-1, 1]) {
    const side = group(p, s * (w * 0.5 + 0.002), 0, 0);
    side.rotation.y = s * q;
    for (let i = 0; i < 7; i++) {
      box(side, black, 0, h * 0.54 + 0.036 * i, 0.002, d * 0.67, 0.017, 0.006);
      box(
        side,
        slate,
        0,
        h * 0.548 + 0.036 * i,
        0.008,
        d * 0.67,
        0.011,
        0.019,
      ).rotation.x = 0.51;
    }
    box(side, rubber, 0, h * 0.313, 0.002, d * 0.78, 0.126, 0.012, 0.006);
    badge(
      side,
      "A E R A   /   PRO",
      0,
      h * 0.313,
      0.012,
      d * 0.705,
      0.085,
      "#14202c",
      "#e4dbb9",
    );
    for (const a of [-1, 1])
      box(side, slate, a * d * 0.273, h * 0.861, 0.033, 0.039, 0.072, 0.085);
    box(side, chrome, 0, h * 0.861, 0.076, d * 0.62, 0.035, 0.031, 0.008);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      screw(
        p,
        s * (w * 0.5 - 0.036),
        h * (0.18 + i * 0.34),
        d * 0.5 + 0.016,
        0.009,
      );
}
export function stockRail(p: G) {
  for (const y of [0.104, 0.958, 1.812, 2.666]) {
    box(p, slate, 0, y - 0.043, 0.454, 2.747, 0.012, 0.018);
    for (const x of [-0.456, 0.439]) panel(p, seal, x, y, 0.46, 0.228, 0.047);
  }
  for (const x of [-1.39, 1.39]) {
    box(p, orange, x, 0.209, 0.469, 0.125, 0.342, 0.041, 0.01);
    for (let j = 0; j < 3; j++)
      box(
        p,
        black,
        x,
        0.105 + j * 0.094,
        0.492,
        0.118,
        0.041,
        0.003,
      ).rotation.z = 0.31;
  }
  for (const x of [-0.44, 0.444])
    for (const y of [0.18, 1.034]) {
      box(p, slate, x, y + 0.037, 0.375, 0.017, 0.079, 0.121);
    }
}
// Metal-spun planter on a deep ceramic saucer, pebbles and copper lip.
export function planter(p: G) {
  tube(p, slate, 0, 0.031, 0, 0.234, 0.056, 0.218);
  for (const [y, r] of [
    [0.055, 0.234],
    [0.353, 0.274],
    [0.392, 0.269],
  ])
    ring(p, orange, 0, y, 0, r, 0.007).rotation.x = q;
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4,
      r = 0.208 * Math.sqrt(i / 36);
    const stone = geo(
      p,
      i % 3 === 0 ? ivory : slate,
      new T.IcosahedronGeometry(0.024, 0),
      Math.cos(a) * r,
      0.391,
      Math.sin(a) * r,
    );
    stone.scale.set(1.23, 0.612, 1);
    stone.rotation.y = a;
  }
}

// Shallow hardware drawers recessed into the wall cladding below the blueprint.
export function fasteners(bay: G) {
  const b = group(bay, 0.39, 0.548, 0.071);
  box(b, coal, 0, 0, 0, 2.044, 0.872, 0.064, 0.01);
  box(b, al, 0, 0.416, 0.044, 2.05, 0.024, 0.084);
  const paint = metal("#18606c", 0.26, 0.41);
  const labels = ["M2", "M3", "M4", "6-32", "HEX", "FAN", "SSD", "ESD"];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.248,
        y = 0.294 - j * 0.196;
      box(b, j === 3 ? paint : slate, x, y, 0.056, 0.236, 0.179, 0.053);
      box(b, black, x, y + 0.041, 0.086, 0.201, 0.049, 0.017);
      box(b, j === 0 ? orange : al, x, y + 0.059, 0.107, 0.204, 0.016, 0.046);
      badge(
        b,
        labels[i] + " / " + (j + 1),
        x,
        y - 0.038,
        0.086,
        0.146,
        0.043,
        "#efebd8",
        "#172331",
      );
    }
}
