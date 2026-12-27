import { lumbar, upholstery, deskKit, joints } from "./benchFinish";
import { baked } from "./light";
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
  cyan,
  warm,
  type G,
} from "./kit";
import { cabinet, plant, retail } from "./props";
function chair(g: G) {
  const p = group(g, -0.86, 0, -2.17);
  p.rotation.y = -0.54;
  lumbar(p);
  for (let i = 0; i < 5; i++) {
    const a = group(p);
    a.rotation.y = (i * 2 * Math.PI) / 5;
    box(a, slate, 0, 0.154, 0.183, 0.066, 0.052, 0.398, 0.017).rotation.x =
      0.206;
    box(a, al, 0, 0.175, 0.19, 0.033, 0.016, 0.313).rotation.x = 0.206;
    tube(a, chrome, 0, 0.118, 0.363, 0.024, 0.083);
    for (const s of [-1, 1]) {
      tube(a, rubber, 0.03 * s, 0.061, 0.374, 0.059, 0.041).rotation.z = q;
      tube(a, slate, 0.052 * s, 0.061, 0.374, 0.041, 0.011).rotation.z = q;
      tube(a, al, 0.06 * s, 0.061, 0.374, 0.015, 0.008).rotation.z = q;
    }
    shadow(a, 0, 0.374, 0.222, 0.214);
  }
  tube(p, black, 0, 0.263, 0, 0.055, 0.27, 0.071);
  tube(p, chrome, 0, 0.422, 0, 0.035, 0.146);
  tube(p, orange, 0, 0.371, 0, 0.061, 0.023);
  box(p, coal, 0, 0.495, 0, 0.399, 0.091, 0.476, 0.036);
  box(p, rubber, 0, 0.571, 0, 0.681, 0.119, 0.639, 0.056);
  box(p, upholstery, 0, 0.633, 0.007, 0.689, 0.086, 0.663, 0.042).rotation.x =
    -0.047;
  for (const i of [-1, 1]) {
    cable(
      p,
      coal,
      0.029,
      [i * 0.178, 0.49, 0],
      [i * 0.309, 0.509, 0],
      [i * 0.368, 0.603, 0],
      [i * 0.368, 0.84, 0],
    );
    box(p, rubber, i * 0.368, 0.879, -0.018, 0.099, 0.067, 0.384, 0.029);
    box(p, al, i * 0.368, 0.833, -0.018, 0.072, 0.03, 0.261, 0.012);
  }
  cable(
    p,
    black,
    0.052,
    [0, 0.465, 0.092],
    [0, 0.476, 0.324],
    [0, 0.598, 0.405],
    [0, 0.866, 0.453],
  );
  const mesh = paint(256, 256, (c) => {
    c.fillStyle = "#3a4551";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i++)
      for (let j = 0; j < 32; j++) c.clearRect(i * 4 + 1, j * 8 + 1, 2, 6);
  }) as T.MeshStandardMaterial;
  mesh.alphaTest = 0.5;
  mesh.side = T.DoubleSide;
  const net = new T.PlaneGeometry(0.612, 0.66, 22, 22),
    v = net.attributes.position;
  const curve = (x: number, y: number) =>
    0.343 + 0.15 * y + 0.049 * Math.cos(4.4 * x) + 0.017 * Math.sin(y * 11);
  for (let j = 0; j < v.count; j++) {
    const y = v.getY(j),
      x = v.getX(j) * (1 - 0.076 * Math.cos(y * 11));
    v.setXYZ(j, x, 1.016 + y, curve(x, y));
  }
  net.computeVertexNormals();
  geo(p, mesh, net, 0, 0, 0);
  for (const s of [-1, 1]) {
    cable(
      p,
      coal,
      0.029,
      ...Array.from({ length: 12 }, (_, i) => {
        const y = i * 0.06 - 0.33,
          x = s * 0.306 * (1 - 0.076 * Math.cos(y * 11));
        return [x, 1.016 + y, curve(x, y)];
      }),
    );
    cable(
      p,
      black,
      0.027,
      ...Array.from({ length: 10 }, (_, i) => {
        const x = i * 0.073 - 0.329,
          y = 0.33 * s;
        return [x, 1.016 + y, curve(x, y)];
      }),
    );
    cable(
      p,
      slate,
      0.03,
      [0, 0.794, 0.446],
      [s * 0.11, 0.832, 0.443],
      [s * 0.2, 0.954, 0.394],
      [s * 0.295, 1.052, 0.382],
    );
    screw(p, s * 0.184, 0.935, 0.422);
  }
  box(p, black, 0, 0.82, 0.458, 0.166, 0.13, 0.061, 0.023);
  badge(p, "A E R A", 0, 0.831, 0.491, 0.135, 0.044, "#141c23", "#ffa953");
  cable(
    p,
    chrome,
    0.012,
    [-0.102, 0.461, 0.15],
    [-0.244, 0.455, 0.16],
    [-0.323, 0.42, 0.182],
  );
  box(p, orange, -0.325, 0.419, 0.178, 0.121, 0.036, 0.07, 0.016);
}
function tools(g: G) {
  const mat = paint(1024, 512, (c) => {
    const f = c.createLinearGradient(0, 0, 0, 512);
    f.addColorStop(0, "#435361");
    f.addColorStop(0.45, "#31404b");
    f.addColorStop(1, "#141e28");
    c.fillStyle = f;
    c.fillRect(0, 0, 1024, 512);
    for (let j = 0; j < 32; j++)
      for (let i = 0; i < 64; i++) {
        const x = i * 16 + 7,
          y = j * 16 + 7;
        c.fillStyle = "#495667";
        c.fillRect(x - 2, y - 3, 5, 9);
        c.fillStyle = "#0b1117";
        c.fillRect(x - 2, y - 4, 5, 9);
      }
  });
  for (const x of [-2.567, -1.412, -0.191]) {
    box(g, orange, x, 2.58, -3.85, x === -1.412 ? 1.419 : 0.777, 0.018, 0.013);
  }
  box(g, black, -1.34, 1.83, -3.927, 3.28, 1.62, 0.067);
  panel(g, baked(mat, "peg"), -1.34, 1.83, -3.89, 3.244, 1.566);
  for (const x of [-2.981, -0.65, 0.296, -2.162]) {
    box(g, coal, x, 1.84, -3.865, 0.035, 1.642, 0.052);
    for (const y of [1.183, 1.82, 2.541]) screw(g, x, y, -3.833);
  }
  for (const y of [1.044, 2.632])
    box(g, al, -1.34, y, -3.862, 3.32, 0.039, 0.059);
  box(g, black, -2.572, 2.277, -3.817, 0.726, 0.082, 0.137, 0.012);
  for (let i = 0; i < 7; i++) {
    const x = -2.87 + i * 0.099,
      h = 0.19 - i * 0.013;
    tube(g, chrome, x, 2.242 - h / 2, -3.806, 0.009, h);
    tube(g, black, x, 2.395, -3.806, 0.036, 0.185, 0.031);
    tube(g, i < 4 ? orange : blue, x, 2.416, -3.806, 0.037, 0.109);
    for (let j = 0; j < 4; j++)
      tube(g, rubber, x, 2.384 + j * 0.019, -3.806, 0.038, 0.008);
    tube(g, al, x, 2.489, -3.806, 0.028, 0.014);
  }
  for (let j = 0; j < 6; j++) {
    const x = -2.049 + j * 0.138;
    const f = group(g, x, 2.495, -3.813);
    const r = 0.054 - j * 0.003;
    ring(f, chrome, 0, 0, 0, r, 0.012);
    tube(f, slate, 0, 0, -0.037, 0.011, 0.112).rotation.x = q;
    box(f, al, 0, -0.169, 0, r * 0.69, 0.267, 0.026, 0.009);
    box(f, chrome, 0, -0.162, 0.015, 0.017, 0.177, 0.004);
    for (const s of [-1, 1])
      box(f, al, s * 0.03, -0.318, 0, 0.029, 0.082, 0.026, 0.006).rotation.z =
        s * 0.49;
  }
  for (let j = 0; j < 3; j++) {
    const f = group(g, -0.467 + j * 0.241, 2.237, -3.807);
    f.rotation.z = j * 0.14 - 0.1;
    for (const s of [-1, 1]) {
      box(
        f,
        chrome,
        s * 0.042,
        0.091,
        0,
        0.049,
        0.208,
        0.033,
        0.012,
      ).rotation.z = -s * 0.31;
      cable(
        f,
        j === 1 ? blue : orange,
        0.025,
        [s * 0.022, 0, 0],
        [s * 0.065, -0.064, 0],
        [s * 0.083, -0.205, 0],
      );
    }
    tube(f, slate, 0, 0, 0, 0.049, 0.041).rotation.x = q;
    screw(f, 0, 0, 0.026, 0.021);
  }
  const meter = group(g, -0.406, 1.61, -3.8);
  meter.rotation.z = -0.067;
  box(meter, orange, 0, 0, 0, 0.249, 0.416, 0.09, 0.03);
  box(meter, rubber, 0, 0, 0.042, 0.209, 0.373, 0.025, 0.012);
  badge(meter, "12.04", 0, 0.114, 0.058, 0.167, 0.077, "#afbca4", "#101a12");
  tube(meter, slate, 0, -0.031, 0.062, 0.071, 0.039).rotation.x = q;
  box(meter, ivory, 0, -0.032, 0.084, 0.025, 0.101, 0.011).rotation.z = 0.73;
  for (const s of [-1, 1])
    cable(
      meter,
      s === 1 ? orange : black,
      0.008,
      [s * 0.066, -0.132, 0.064],
      [s * 0.086, -0.394, 0.066],
      [0.294 + s * 0.026, -0.446, 0.024],
      [0.32 + s * 0.032, 0.015, 0.001],
    );
  for (let j = 0; j < 4; j++)
    ring(g, rubber, 0.095, 1.613, -3.806 + j * 0.018, 0.145 + j * 0.012, 0.011);
  box(g, orange, 0.095, 1.789, -3.77, 0.055, 0.107, 0.104);
  // Twin articulating struts, springs and machined lens housing.
  tube(g, coal, -2.649, 0.992, -3.56, 0.152, 0.079);
  for (const [x, y] of [
    [-2.632, 1.06],
    [-2.873, 1.607],
    [-2.427, 1.905],
  ]) {
    tube(g, black, x, y, -3.56, 0.066, 0.117).rotation.x = q;
    tube(g, al, x, y, -3.56, 0.043, 0.126).rotation.x = q;
    screw(g, x, y, -3.489, 0.02);
  }
  for (const i of [-1, 1]) {
    box(
      g,
      slate,
      -2.75 + i * 0.034,
      1.34,
      -3.56,
      0.032,
      0.605,
      0.046,
    ).rotation.z = 0.416;
    box(
      g,
      slate,
      -2.647,
      1.753 + i * 0.035,
      -3.56,
      0.032,
      0.56,
      0.041,
    ).rotation.z = -0.98;
  }
  cable(
    g,
    rubber,
    0.011,
    [-2.724, 0.978, -3.59],
    [-2.936, 1.257, -3.57],
    [-2.889, 1.671, -3.56],
    [-2.398, 1.979, -3.56],
  );
  const l = group(g, -2.385, 1.91, -3.56);
  l.rotation.z = 0.662;
  joints(g, l);
  tube(l, orange, 0, 0.03, 0, 0.085, 0.189, 0.159);
  tube(l, coal, 0, 0.159, 0, 0.059, 0.082);
  tube(l, al, 0, -0.068, 0, 0.16, 0.016);
  tube(l, warm, 0, -0.079, 0, 0.148, 0.011);
  bloom(l, 0, -0.075, 0.026, 0.69, 0.61);
}
function controls(g: G) {
  const k = group(g, -0.558, 0.987, -3.134);
  box(k, black, 0, 0, 0, 0.881, 0.033, 0.338, 0.013);
  box(k, al, 0, 0.018, 0, 0.868, 0.014, 0.324, 0.006);
  box(k, cyan, 0, 0, 0.171, 0.831, 0.005, 0.004);
  const rows = [
    "~1234567890-=‹",
    "⇥QWERTYUIOP[]",
    "↑ASDFGHJKL;↵",
    "⇧ZXCVBNM,./⇧",
    "C◇A A≡←↓→",
  ];
  const legends = paint(1280, 480, (c) => {
    c.font = "bold 31px monospace";
    c.textAlign = "center";
    c.fillStyle = "#e2f0ff";
    rows.forEach((row, j) => {
      const sizes = Array.from(row, (k) =>
        k === " "
          ? 6
          : k === "⇧"
            ? 2
            : k === "↵"
              ? 2.4
              : k === "↑"
                ? 1.6
                : k === "⇥"
                  ? 1.6
                  : 1,
      );
      const step = 0.84 / sizes.reduce((a, b) => a + b, 0);
      let x = -0.42;
      Array.from(row).forEach((key, i) => {
        const w = step * sizes[i],
          cx = x + w / 2;
        box(
          k,
          key === "↵" || i + j === 0
            ? orange
            : j === 4 || i === 0
              ? slate
              : coal,
          cx,
          0.042,
          (j - 2) * 0.061,
          w - 0.006,
          0.031,
          0.054,
          0.005,
        );
        c.fillText(key, 640 + (cx / 0.84) * 1280, 58 + j * 96);
        x += w;
      });
    });
  });
  legends.transparent = true;
  legends.depthWrite = false;
  panel(k, legends, 0, 0.058, 0, 0.84, 0.305).rotation.x = -q;
  box(g, rubber, -0.391, 0.957, -3.117, 1.209, 0.012, 0.452, 0.006);
  const m = group(g, 0.049, 0.973, -3.097);
  ball(m, coal, 0, 0.028, 0, 0.081, 0.062, 0.122);
  for (const s of [-1, 1])
    ball(m, slate, s * 0.034, 0.054, -0.048, 0.039, 0.03, 0.07);
  tube(m, rubber, 0, 0.079, -0.04, 0.024, 0.019).rotation.z = q;
  box(m, cyan, 0, 0.081, 0.056, 0.01, 0.003, 0.026).rotation.x = 0.28;
  cable(
    g,
    black,
    0.006,
    [0.045, 1, -3.211],
    [0.093, 0.971, -3.362],
    [-0.159, 0.96, -3.48],
    [-0.893, 0.969, -3.559],
  );
  cable(
    g,
    rubber,
    0.009,
    [-0.547, 1.01, -3.29],
    [-0.616, 0.972, -3.425],
    [-0.95, 0.968, -3.489],
    [-1.336, 1.273, -3.746],
  );
  const mon = group(g, -1.41, 1.584, -3.695);
  deskKit(g, mon);
  // Recessed stereo grilles, milled end caps and paired shutter rails.
  for (const side of [-1, 1]) {
    box(mon, al, side * 0.676, -0.38, 0.055, 0.01, 0.024, 0.003);
    box(mon, coal, side * 0.169, -0.38, 0.055, 0.169, 0.019, 0.002);
    for (let i = 0; i < 28; i++)
      box(
        mon,
        black,
        side * (0.094 + i * 0.0056),
        -0.38,
        0.0565,
        0.0025,
        0.013,
        0.001,
      );
    box(mon, al, side * 0.056, 0.408, 0.045, 0.037, 0.007, 0.002);
    box(mon, slate, side * 0.056, 0.408, 0.047, 0.024, 0.01, 0.003);
    for (let i = 0; i < 18; i++)
      box(
        mon,
        black,
        side * (0.168 + i * 0.021),
        0.394,
        -0.009,
        0.013,
        0.002,
        0.032,
      );
  }
  tube(mon, chrome, 0, 0.406, 0.061, 0.009, 0.002).rotation.x = q;
  tube(mon, coal, 0, 0.406, 0.063, 0.007, 0.002).rotation.x = q;
  tube(mon, cyan, -0.003, 0.409, 0.065, 0.0015, 0.001).rotation.x = q;
  box(mon, coal, 0, 0, 0, 1.395, 0.789, 0.073, 0.025);
  box(mon, rubber, 0, 0, 0.038, 1.37, 0.753, 0.014, 0.006);
  box(mon, slate, 0, -0.38, 0.047, 1.368, 0.031, 0.015);
  box(mon, cyan, 0.596, -0.375, 0.056, 0.032, 0.006, 0.002);
  badge(mon, "A E R A", 0, -0.379, 0.056, 0.129, 0.025);
  box(mon, coal, 0, -0.424, -0.064, 0.089, 0.411, 0.135, 0.014);
  for (const s of [-1, 1])
    box(
      mon,
      slate,
      s * 0.156,
      -0.61,
      -0.028,
      0.354,
      0.043,
      0.066,
      0.012,
    ).rotation.y = -s * 0.466;
  for (let j = 0; j < 8; j++)
    box(mon, black, -0.43 + j * 0.029, -0.38, 0.056, 0.014, 0.009, 0.003);
  box(mon, black, 0, 0.406, 0.013, 0.162, 0.052, 0.063, 0.019);
  tube(mon, al, 0, 0.406, 0.048, 0.019, 0.016).rotation.x = q;
  tube(mon, black, 0, 0.406, 0.058, 0.014, 0.006).rotation.x = q;
}
export function work(g: G) {
  chair(g);
  tools(g);
  panel(g, baked(oak, "table"), -1.34, 0.9504, -3.39, 3.312, 1.084).rotation.x =
    -q;
  box(g, oak, -1.34, 0.897, -3.39, 3.34, 0.106, 1.11, 0.018);
  box(g, coal, -1.34, 0.818, -3.399, 3.336, 0.069, 1.071);
  box(g, al, -1.34, 0.867, -2.841, 3.302, 0.013, 0.021);
  for (const x of [-2.98, 0.267])
    for (const z of [-3.826, -2.976]) {
      box(g, coal, x, 0.418, z, 0.095, 0.831, 0.111);
      tube(g, chrome, x, 0.068, z, 0.037, 0.102);
      tube(g, black, x, 0.022, z, 0.055, 0.042);
      for (const y of [0.21, 0.61, 0.745]) screw(g, x, y, z + 0.058);
    }
  const dr = group(g, -2.519, 0, -3.411);
  cabinet(dr, 0, 0, 0.774, 0.787, 0.922, slate);
  box(g, slate, -1.34, 0.651, -3.824, 3.25, 0.131, 0.139);
  for (let i = 0; i < 7; i++)
    box(g, black, -1.868 + i * 0.232, 0.639, -3.745, 0.164, 0.067, 0.026);
  cable(
    g,
    black,
    0.017,
    [-0.334, 0.632, -3.749],
    [-0.467, 0.213, -3.72],
    [-1.386, 0.331, -3.74],
    [-1.728, 0.612, -3.743],
  );
  box(g, oak, -1.343, 2.69, -3.776, 3.424, 0.081, 0.397, 0.018);
  box(g, black, -1.34, 2.644, -3.623, 3.376, 0.071, 0.088);
  box(g, warm, -1.34, 2.618, -3.577, 3.191, 0.025, 0.014);
  bloom(g, -1.34, 2.614, -3.56, 4.9, 0.419);
  for (let i = 0; i < 3; i++)
    retail(
      g,
      -2.739 + i * 0.382,
      2.736,
      -3.77,
      0.358,
      0.279,
      0.289,
      ["b650", "cool", "g4070"][i],
      ["B650", "FROST", "4070"][i],
      ["#569eff", "#4abebf", "#86c653"][i],
    );
  box(g, coal, -0.947, 2.955, -3.749, 1.514, 0.421, 0.146, 0.023);
  badge(
    g,
    "AERA   /   SYSTEMS",
    -0.86,
    2.966,
    -3.668,
    0.951,
    0.201,
    "#131c26",
    "#ffbe69",
    true,
  );
  bloom(g, -0.97, 2.96, -3.66, 2.35, 0.599);

  controls(g);
  const station = group(g, -2.695, 0.95, -3.113);
  box(station, slate, 0, 0.091, 0, 0.386, 0.181, 0.269, 0.017);
  badge(
    station,
    "315 °C",
    -0.073,
    0.112,
    0.137,
    0.163,
    0.074,
    "#0d1c26",
    "#65f6ff",
    true,
  );
  tube(station, chrome, 0.096, 0.093, 0.154, 0.041, 0.056).rotation.x = q;
  for (let i = 0; i < 8; i++)
    box(station, black, 0, 0.182, -0.104 + i * 0.022, 0.28, 0.003, 0.012);
  cable(
    station,
    rubber,
    0.008,
    [0.144, 0.044, 0.142],
    [0.217, 0.027, 0.201],
    [0.318, 0.014, 0.048],
    [0.313, 0.058, -0.091],
  );
  const solder = group(station, 0.319, 0.087, 0);
  solder.rotation.x = -1.17;
  tube(solder, black, 0, 0, 0, 0.029, 0.216);
  tube(solder, orange, 0, -0.096, 0, 0.034, 0.034);
  tube(solder, al, 0, -0.189, 0, 0.012, 0.151, 0.003);
  box(station, coal, 0.311, 0.032, 0, 0.112, 0.064, 0.207, 0.012);
}
