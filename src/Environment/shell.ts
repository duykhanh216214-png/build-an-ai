import { fasteners } from "./logistics";
import {
  ducting,
  windowKit,
  receiving,
  panelBoard,
  shutterPaint,
} from "./plantroom";
import { baked } from "./light";
import { fitout } from "./fitout";
import {
  T,
  group,
  box,
  tube,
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
  chrome,
  rubber,
  glass,
  steel,
  surface,
  yard,
  q,
  cable,
  screw,
  badge,
  amber,
  frost,
  bloom,
  ring,
  type G,
} from "./kit";
import { layout } from "./layout";
const brick = surface("brick", 3.7, 1.78, "#eecabb", 0.92);
function glazing(g: G) {
  const frame = group(g, 0, 2.16, -3.98);
  windowKit(frame);
  box(frame, glass, 0, 0, 0.012, 4.34, 2.12, 0.008).castShadow = false;
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.54;
    box(frame, coal, x, 0, 0.048, j % 2 ? 0.033 : 0.07, 2.18, 0.113);
    box(frame, al, x, 0, 0.107, 0.014, 2.13, 0.006);
  }
  for (const y of [-1.06, -0.31, 0.41, 1.06]) {
    box(frame, black, 0, y, 0.035, 4.4, 0.064, 0.15);
    box(frame, slate, 0, y + 0.022, 0.116, 4.41, 0.022, 0.018);
  }
  for (let i = 0; i < 6; i++)
    box(
      frame,
      slate,
      0,
      0.98 - i * 0.064,
      0.134,
      4.32,
      0.016,
      0.086,
    ).rotation.x = -0.52;
  for (const x of [-1.94, 0, 1.94])
    box(frame, black, x, 0.84, 0.173, 0.013, 0.44, 0.022);
  box(frame, al, 0, -1.11, 0.09, 4.6, 0.081, 0.31, 0.009);
  // Exterior guardrail, pipes and pilasters give near-field parallax against the distant yard.
  for (const x of [-3, 0, 3]) {
    box(frame, slate, x, -1.5, -2, 0.09, 2, 0.09).castShadow = false;
    for (const y of [-1.1, -0.58])
      box(frame, al, x, y, -2, 3, 0.064, 0.054).castShadow = false;
  }
  for (const x of [-3.21, 3.21]) {
    box(frame, steel, x, 0, -0.91, 0.39, 6, 0.32);
    tube(frame, al, x - 0.24, 0, -0.91, 0.055, 6);
  }
}
function doorway(g: G) {
  const d = group(g, 1.417, 0, -3.902);
  box(d, black, 0, 1.31, 0, 1.53, 2.62, 0.162);
  box(d, metal("#176271", 0.3, 0.53), 0, 1.27, 0.098, 1.31, 2.49, 0.079, 0.012);
  for (const i of [-1, 1]) {
    box(d, slate, i * 0.705, 1.29, 0.084, 0.09, 2.58, 0.093);
    box(d, al, i * 0.66, 1.29, 0.135, 0.011, 2.56, 0.019);
    for (const y of [0.14, 1.25, 2.43]) screw(d, 0.702 * i, y, 0.137, 0.016);
  }
  box(d, chrome, 0, 0.026, 0.109, 1.415, 0.051, 0.267);
  box(d, al, 0, 0.175, 0.142, 1.25, 0.247, 0.013);
  for (const x of [-0.583, 0.583])
    for (const y of [0.09, 0.265]) screw(d, x, y, 0.149);
  for (const y of [0.47, 1.13, 2.26]) {
    tube(d, al, 0.647, y, 0.15, 0.027, 0.204);
    for (const s of [-1, 1])
      tube(d, coal, 0.647, y + s * 0.054, 0.15, 0.03, 0.018);
  }
  box(d, black, 0, 1.81, 0.159, 0.952, 0.691, 0.052, 0.023);
  const privacy = paint(
    512,
    350,
    (c) => {
      const p = c.createLinearGradient(0, 0, 100, 350);
      p.addColorStop(0, "#a9e0ff");
      p.addColorStop(0.35, "#7195af");
      p.addColorStop(1, "#2b4256");
      c.fillStyle = p;
      c.fillRect(0, 0, 512, 350);
      c.fillStyle = "#12253799";
      c.fillRect(0, 90, 512, 14);
      c.fillRect(360, 0, 18, 350);
      for (let i = 0; i < 512; i += 6) {
        c.fillStyle = i % 4 ? "#90cefe66" : "#191d2355";
        c.fillRect(i, 0, 3, 350);
      }
    },
    true,
  );
  panel(d, privacy, 0, 1.81, 0.188, 0.885, 0.61);
  box(d, glass, 0, 1.81, 0.193, 0.884, 0.607, 0.006).castShadow = false;
  badge(
    d,
    "WORKSHOP",
    0,
    1.806,
    0.198,
    0.87,
    0.136,
    "#122238d9",
    "#effaff",
    true,
  );
  for (let i = 0; i < 9; i++)
    box(d, coal, 0, 0.459 + i * 0.041, 0.153, 0.765, 0.025, 0.036).rotation.x =
      0.53;
  box(d, black, -0.49, 1.08, 0.168, 0.151, 0.348, 0.074, 0.021);
  box(d, chrome, -0.49, 1.08, 0.208, 0.123, 0.313, 0.018, 0.009);
  tube(d, black, -0.49, 1.144, 0.25, 0.047, 0.082).rotation.x = q;
  box(d, chrome, -0.373, 1.143, 0.29, 0.275, 0.039, 0.051, 0.016);
  tube(d, black, -0.49, 1.004, 0.222, 0.023, 0.012).rotation.x = q;
  box(d, al, -0.334, 2.384, 0.174, 0.406, 0.103, 0.073);
  box(d, black, -0.174, 2.488, 0.205, 0.471, 0.027, 0.025).rotation.z = 0.211;
  box(d, coal, 0, 2.69, 0.015, 0.698, 0.152, 0.093);
  box(d, amber, 0, 2.685, 0.066, 0.56, 0.066, 0.013);
  bloom(d, 0, 2.68, 0.091, 1.07, 0.49);
  for (const x of [-0.899, 0.895]) {
    tube(d, al, x, 2.241, -0.056, 0.021, 1.91);
    box(d, black, x, 1.384, 0.006, 0.157, 0.257, 0.105, 0.016);
    box(d, al, x, 1.38, 0.064, 0.129, 0.222, 0.014);
    box(d, coal, x, 1.375, 0.078, 0.092, 0.118, 0.021).rotation.x = -0.18;
    box(d, cyanLight, x, 1.46, 0.076, 0.049, 0.009, 0.009);
    for (let j = 0; j < 4; j++)
      box(d, coal, x, 1.66 + j * 0.39, -0.041, 0.087, 0.031, 0.059);
  }
  const mark = paint(512, 680, (c) => {
    c.fillStyle = "#112b3b";
    c.font = "900 386px sans-serif";
    c.fillText("01", 3, 402, 506);
    c.font = "900 98px sans-serif";
    c.fillText("GARAGE", 16, 516, 480);
    c.fillStyle = "#ff9632";
    c.fillRect(18, 551, 472, 27);
    for (let i = 0; i < 11800; i++)
      c.clearRect(
        Math.random() * 512,
        Math.random() * 680,
        Math.random() * 4,
        Math.random() * 5,
      );
  });
  mark.transparent = true;
  panel(d, mark, 1.265, 2.17, -0.087, 0.863, 1.14);
}
const cyanLight = new T.MeshBasicMaterial({ color: "#73eeff" });
function roller(g: G) {
  const d = group(g, 0, 0, 3.91);
  d.rotation.y = Math.PI;
  // Insulated overhead shutter, split where the three glazed panels sit.
  const finishes = [0, 1, 2].map((i) => shutterPaint(i, steel));
  box(d, black, 0, 1, 0, 5.84, 2, 0.13);
  box(d, black, 0, 2.78, 0, 5.84, 0.56, 0.13);
  for (const x of [-1.88, 0, 1.88]) {
    box(d, black, x, 2.25, 0.067, 1.865, 0.5, 0.087, 0.023);
    box(d, al, x, 2.25, 0.115, 1.735, 0.415, 0.054, 0.029);
    const light = paint(
      512,
      128,
      (c) => {
        const h = c.createLinearGradient(0, 0, 0, 128);
        h.addColorStop(0, "#bddeee");
        h.addColorStop(0.6, "#fff9df");
        h.addColorStop(1, "#909fa7");
        c.fillStyle = h;
        c.fillRect(0, 0, 512, 128);
        for (let i = 0; i < 512; i += 6) {
          c.fillStyle = "#44709942";
          c.fillRect(i, 0, 3, 128);
        }
      },
      true,
    );
    panel(d, light, x, 2.25, 0.144, 1.665, 0.352);
    bloom(d, x, 2.25, 0.2, 2.53, 0.94);
  }
  for (let j = 0; j < 12; j++) {
    if (j === 8 || j === 9) continue;
    const y = 0.132 + j * 0.25;
    box(
      d,
      finishes[j < 4 ? 0 : j === 4 ? 2 : 1],
      0,
      y,
      0.086,
      5.61,
      0.245,
      0.066,
      0.007,
    );
    for (const s of [-1, 1])
      box(d, coal, 0, y + s * 0.083, 0.124, 5.536, 0.019, 0.016);
    for (const x of [-2.62, -1.28, 1.28, 2.62]) {
      box(d, al, x, y + 0.115, 0.142, 0.098, 0.133, 0.024);
      tube(d, black, x, y + 0.121, 0.161, 0.018, 0.128).rotation.z = q;
      screw(d, x, y + 0.078, 0.158);
    }
  }
  for (const i of [-1, 1]) {
    box(d, black, i * 2.86, 1.595, 0.113, 0.142, 3.19, 0.211);
    box(d, al, i * 2.807, 1.52, 0.219, 0.028, 3.04, 0.024);
    for (let j = 0; j < 9; j++)
      box(
        d,
        orange,
        i * 2.861,
        0.14 + j * 0.172,
        0.222,
        0.097,
        0.074,
        0.006,
      ).rotation.z = 0.49;
    tube(d, coal, i * 2.9, 3.097, 0.158, 0.161, 0.362).rotation.z = q;
    cable(
      d,
      black,
      0.021,
      [i * 0.78, 0.68, 0.12],
      [i * 0.78, 0.66, 0.235],
      [i * 1.08, 0.66, 0.235],
      [i * 1.08, 0.68, 0.12],
    );
  }
  tube(d, al, 0, 3.103, 0.148, 0.133, 5.65).rotation.z = q;
  for (let j = -14; j <= 14; j++)
    tube(d, slate, j * 0.198, 3.103, 0.148, 0.143, 0.027).rotation.z = q;
  receiving(d);
  box(d, orange, 3.218, 1.294, 0.04, 0.212, 0.423, 0.162, 0.022);
  for (let i = -1; i <= 1; i++)
    tube(
      d,
      i === 0 ? orange : i === 1 ? cyanLight : coal,
      3.218,
      1.289 + i * 0.121,
      0.131,
      0.041,
      0.048,
    ).rotation.x = q;
  cable(
    d,
    black,
    0.024,
    [3.215, 1.494, 0],
    [3.22, 2.903, 0.07],
    [3.15, 3.074, 0.09],
    [2.967, 3.095, 0.128],
  );
}
function overhead(g: G) {
  box(g, coal, 0, 3.838, 0, 8, 0.076, 8);
  for (let i = -16; i <= 16; i++)
    box(g, slate, i * 0.241, 3.781, 0, 0.096, 0.04, 8);
  for (const z of [-3.69, -1.09, 1.495, 3.699]) {
    box(g, coal, 0, 3.541, z, 8, 0.427, 0.061);
    for (const y of [3.316, 3.76]) box(g, slate, 0, y, z, 8, 0.035, 0.227);
    for (let i = -8; i <= 8; i++) {
      box(g, black, i * 0.48, 3.53, z, 0.027, 0.41, 0.191);
      box(
        g,
        al,
        i * 0.48 + 0.21,
        3.551,
        z + 0.061,
        0.032,
        0.476,
        0.025,
      ).rotation.z = 0.8;
    }
  }
  for (const x of [-2.94, 2.86]) {
    tube(g, steel, x, 3.127, 0, 0.155, 7.95).rotation.x = q;
    for (let j = -7; j <= 7; j++)
      tube(g, coal, x, 3.127, j * 0.53, 0.162, 0.038).rotation.x = q;
    for (const d of [-1, 1])
      tube(g, orange, d * 0.24 + x, 3.198, 0, 0.033, 7.96).rotation.x = q;
  }
  for (const z of [-2.04, 0.51, 2.86]) {
    const l = group(g, 0, 3.156, z);
    for (const x of [-1.12, 1.12]) {
      tube(l, al, x, 0.28, 0, 0.01, 0.57);
      box(l, black, x, 0, 0, 0.11, 0.138, 0.461);
    }
    box(l, coal, 0, 0, 0, 2.764, 0.112, 0.437, 0.026);
    for (const s of [-1, 1]) {
      box(l, slate, 0, -0.056, s * 0.092, 2.69, 0.022, 0.158);
      box(l, frost, 0, -0.073, s * 0.092, 2.551, 0.023, 0.117, 0.01);
      box(l, orange, s * 1.33, 0, 0, 0.044, 0.117, 0.45);
    }
    for (let i = -5; i <= 5; i++)
      box(l, black, i * 0.237, -0.09, 0, 0.013, 0.016, 0.41);
  }
}
export function shell(g: G, rear: G = g) {
  brick.normalScale.set(0.91, 0.91);
  const floor = surface("slab", 1.94, 1.94, "#afbabf", 0.68, 0.09);
  floor.normalScale.set(0.25, 0.25);
  panel(g, baked(floor, "slab", "floor"), 0, 0, 0, 8, 8).rotation.x = -q;
  const patina = paint(2048, 2048, (c) => {
    c.scale(256, 256);
    c.translate(4, 4);
    // Service traffic arcs and worn expansion joints.
    c.save();
    c.translate(-0.08, 1.77);
    for (let i = 0; i < 95; i++) {
      c.beginPath();
      c.arc(
        -1.91,
        0.82,
        2.55 + 0.27 * Math.random(),
        -1.1 + Math.random() * 0.61,
        0.33 + Math.random() * 0.33,
      );
      c.lineWidth = 0.002 + Math.random() * 0.007;
      c.strokeStyle = "#21190d0b";
      c.stroke();
    }
    c.restore();
    c.lineWidth = 0.008;
    c.strokeStyle = "#1d232977";
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(-4, i);
      c.lineTo(4, i);
      c.moveTo(i, -4);
      c.lineTo(i, 4);
      c.stroke();
    }
    c.lineWidth = 0.037;
    c.strokeStyle = "#efac42cc";
    c.strokeRect(-2.21, -3.86, 2.716, 3.406);
    c.strokeStyle = "#ebebe18c";
    c.setLineDash([0.142, 0.082]);
    c.strokeRect(0.91, -3.653, 1.039, 1.0);
    c.font = "bold .107px monospace";
    c.fillStyle = "#faf6ddab";
    c.fillText("DELIVERY", 1.164, -2.47);
    c.fillStyle = "#ffb642cd";
    for (let j = 0; j < 18; j++) {
      c.save();
      c.translate(-2.12 + 0.146 * j, -0.539);
      c.transform(1, 0, -0.5, 1, 0, 0);
      c.fillRect(0, -0.07, 0.078, 0.07);
      c.restore();
    }
    c.setLineDash([]);
    c.font = "900 .16px monospace";
    c.fillText("01   /   SERVICE", -2.21, -0.207);
    c.lineWidth = 0.024;
    c.strokeStyle = "#c5d4cd99";
    for (const s of [-1, 1]) {
      c.strokeRect(2.04 * s, 0.73, 0.035, 3.15);
      for (let i = 0; i < 11; i++) {
        c.fillStyle = "#1e242931";
        c.fillRect(1.45 * s, 0.95 + i * 0.246, 0.18, 0.063);
      }
    }
    c.fillStyle = "#df9c32ba";
    for (let i = 0; i < 43; i++) {
      c.save();
      c.translate(-2.93 + i * 0.134, 3.309);
      c.transform(1, 0, -0.45, 1, 0, 0);
      c.fillRect(0, 0, 0.068, 0.21);
      c.restore();
    }
    for (let i = 0; i < 54000; i++)
      c.clearRect(
        Math.random() * 8 - 4,
        Math.random() * 8 - 4,
        Math.random() * 0.037,
        0.009,
      );
  });
  patina.transparent = true;
  patina.depthWrite = false;
  panel(
    g,
    new T.MeshBasicMaterial({
      map: (patina as T.MeshStandardMaterial).map,
      transparent: true,
      depthWrite: false,
      opacity: 0.79,
    }),
    0,
    0.002,
    0,
    8,
    8,
  ).rotation.x = -q;
  for (const [x, z, w, d] of [layout.crate]) {
    shadow(g, x, z, w * 1.62, d * 1.7);
    shadow(g, x, z, w * 1.23, d * 1.39);
  }
  const backing = new T.MeshLambertMaterial({ color: "#1b2128" });
  for (let i = 0; i < 4; i++) {
    const side = group(i === 2 ? rear : g);
    side.rotation.y = i * q;
    const finish = baked(brick, ["north", "west", "south", "east"][i], "wall");
    const face = (x: number, y: number, w: number, h: number) => {
      const o = panel(side, finish, x, y, -4, w, h);
      const u = o.geometry.attributes.uv;
      for (let k = 0; k < u.count; k++)
        u.setXY(
          k,
          (x + (u.getX(k) - 0.5) * w + 4) / 8,
          (y + (u.getY(k) - 0.5) * h) / 3.8,
        );
      box(side, backing, x, y, -4.05, w, h, 0.09);
    };
    if (i === 1) {
      for (const s of [-1, 1]) face(s * 3.08, 1.9, 1.84, 3.8);
      face(0, 3.51, 4.32, 0.58);
      glazing(side);
    } else face(0, 1.9, 8, 3.8);
    for (let j = -4; j < 4; j++) {
      box(side, steel, j + 0.5, 0.512, -3.981, 0.992, 1.024, 0.034);
      for (let k = 1; k <= 7; k++)
        box(side, coal, j + k / 8, 0.505, -3.961, 0.023, 0.87, 0.014);
      box(side, slate, j + 0.5, 3.337, -3.931, 0.994, 0.202, 0.128);
      shadow(side, j + 0.5, -3.917, 1.99, 1.196);
    }
    box(side, black, 0, 0.079, -3.945, 8, 0.158, 0.096);
    box(side, orange, 0, 1.039, -3.945, 8, 0.039, 0.058);
    for (let j = 0; j < 3; j++)
      tube(
        side,
        j === 2 ? orange : al,
        0,
        3.003 + j * 0.086,
        -3.937,
        0.017,
        7.75,
      ).rotation.z = q;
    for (const x of [-3.89, 3.89]) {
      box(side, coal, x, 1.85, -3.884, 0.19, 3.7, 0.215);
      for (let j = 0; j < 5; j++)
        screw(side, x, 0.57 + j * 0.628, -3.773, 0.021);
    }
  }
  const sky = geo(
    g,
    new T.MeshBasicMaterial({ map: yard, side: T.DoubleSide, fog: false }),
    new T.SphereGeometry(17, 48, 24),
    0,
    1.35,
    0,
  );
  sky.rotation.y = 1.27;
  sky.castShadow = false;
  doorway(g);
  roller(rear);
  serviceWall(g);
  ducting(g);
  fitout(g);
  overhead(g);
}

// Maintenance bay, clear of the standing and jumping envelope.
function serviceWall(g: G) {
  const bay = group(g, 3.992, 0, 0);
  bay.rotation.y = -q;
  fasteners(bay);
  const ink = paint(1536, 896, (c) => {
    c.fillStyle = "#102b44";
    c.fillRect(0, 0, 1536, 896);
    c.strokeStyle = "#365067";
    for (let x = 0; x < 1536; x += 32) c.strokeRect(x, 0, 32, 896);
    for (let y = 0; y < 896; y += 32) c.strokeRect(0, y, 1536, 32);
    c.lineWidth = 3;
    c.strokeStyle = "#87c9e7";
    c.strokeRect(24, 24, 1488, 848);
    c.fillStyle = "#edf7fe";
    c.font = "bold 54px sans-serif";
    c.fillText("AIRFLOW  M1", 78, 115);
    c.font = "28px monospace";
    c.fillText(
      "AERA    /    WORKSHOP SERIES                                 01    /    ATX",
      78,
      163,
    );
    const rect = (x: number, y: number, w: number, h: number) =>
      c.strokeRect(x, y, w, h);
    function rotor(x: number, y: number, r: number) {
      c.save();
      c.translate(x, y);
      rect(-r, -r, 2 * r, 2 * r);
      for (const f of [0.28, 0.93]) {
        c.beginPath();
        c.arc(0, 0, r * f, 0, 7);
        c.stroke();
      }
      for (let i = 0; i < 9; i++) {
        c.rotate((2 * Math.PI) / 9);
        c.beginPath();
        c.moveTo(0, -r * 0.28);
        c.bezierCurveTo(
          -0.46 * r,
          -r * 0.46,
          -0.38 * r,
          -0.86 * r,
          0,
          -r * 0.91,
        );
        c.quadraticCurveTo(0.25 * r, -r * 0.75, 0, -r * 0.28);
        c.stroke();
      }
      c.restore();
    }
    c.strokeStyle = "#d1eaff";
    rect(84, 221, 658, 555);
    rect(99, 232, 626, 528);
    for (let x = 0; x < 3; x++) rotor(642, 322 + x * 168, 80);
    rect(127, 300, 349, 301);
    rect(207, 338, 127, 127);
    for (let j = 0; j < 4; j++) rect(365 + j * 22, 315, 14, 163);
    rect(125, 493, 402, 93);
    for (let j = 0; j < 3; j++) rotor(199 + j * 122, 540, 41);
    rect(124, 629, 218, 117);
    for (let j = 0; j < 9; j++) rect(148 + j * 20, 646, 9, 81);
    rect(841, 221, 231, 555);
    for (let i = 0; i < 3; i++) rotor(957, 325 + i * 171, 82);
    c.fillStyle = "#ffb553";
    c.font = "bold 32px monospace";
    c.fillText("INTAKE", 1174, 340);
    c.fillText("EXHAUST", 1165, 528);
    c.strokeStyle = "#f9ad54";
    c.lineWidth = 6;
    for (let j = 0; j < 3; j++) {
      const y = 385 + j * 22;
      c.beginPath();
      c.moveTo(1380, y);
      c.lineTo(1152, y);
      c.lineTo(1168, y - 12);
      c.stroke();
      const z = 570 + j * 22;
      c.beginPath();
      c.moveTo(1152, z);
      c.lineTo(1380, z);
      c.lineTo(1364, z - 12);
      c.stroke();
    }
    c.fillStyle = "#bcdef2";
    c.font = "26px monospace";
    c.fillText(
      "SIDE VIEW                                     FRONT VIEW         REV. 02",
      94,
      835,
    );
  });
  box(bay, coal, 0.39, 2.07, 0.039, 2.08, 1.26, 0.076, 0.012);
  panel(bay, ink, 0.39, 2.07, 0.079, 2.01, 1.187);
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      screw(bay, 0.39 + i * 1.005, 2.07 + j * 0.598, 0.078, 0.016);
  box(bay, black, 0.39, 2.821, 0.083, 1.75, 0.07, 0.147, 0.012);
  box(bay, frost, 0.39, 2.79, 0.146, 1.68, 0.023, 0.041);
  bloom(bay, 0.39, 2.78, 0.17, 2.14, 0.29);
  const unit = group(bay, 2.56, 1.98, 0);
  for (const x of [-0.44, -0.31, 0.26, 0.4]) {
    tube(unit, al, x, 0.69, 0.048, 0.029, 0.92);
    tube(unit, coal, x, 0.82, 0.048, 0.036, 0.054);
  }
  panelBoard(unit);
  box(unit, coal, 0, 0, 0.093, 1.38, 1.163, 0.179, 0.023);
  box(unit, steel, 0, 0, 0.184, 1.305, 1.106, 0.036, 0.014);
  box(unit, slate, 0, 0.18, 0.216, 1.21, 0.555, 0.047);
  for (let j = 0; j < 9; j++) {
    const x = -0.5 + j * 0.125;
    box(unit, ivory, x, 0.18, 0.248, 0.115, 0.44, 0.093, 0.012);
    box(unit, black, x, 0.184, 0.3, 0.096, 0.156, 0.019);
    box(
      unit,
      j === 0 ? orange : slate,
      x,
      0.229,
      0.32,
      0.085,
      0.052,
      0.063,
      0.008,
    ).rotation.x = 0.26;
    box(unit, cyanLight, x, 0.342, 0.297, 0.052, 0.018, 0.006);
  }
  badge(unit, "230 V", 0.409, -0.104, 0.214, 0.24, 0.075, "#f2aa33", "#14171c");
  for (const x of [-0.611, 0.611])
    for (const y of [-0.506, 0.506]) screw(unit, x, y, 0.211, 0.021);
}
