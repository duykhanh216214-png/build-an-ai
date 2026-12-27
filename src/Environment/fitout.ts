import {
  T,
  box,
  tube,
  group,
  ring,
  geo,
  badge,
  panel,
  paint,
  screw,
  cable,
  metal,
  chrome,
  coal,
  slate,
  al,
  rubber,
  black,
  orange,
  ivory,
  blue,
  amber,
  frost,
  bloom,
  q,
  type G,
} from "./kit";
const red = metal("#cf3722", 0.32, 0.24),
  brass = metal("#d8a05c", 0.7, 0.32),
  sea = metal("#187885", 0.29, 0.42);
function drill(g: G) {
  const p = group(g, -0.013, 1.164, -3.576);
  p.rotation.y = 0.43;
  box(p, black, 0, -0.167, 0, 0.224, 0.09, 0.145, 0.014);
  box(p, orange, 0, -0.133, 0, 0.204, 0.035, 0.149, 0.009);
  box(p, coal, 0, -0.04, 0, 0.098, 0.192, 0.086, 0.023).rotation.z = -0.19;
  for (let j = 0; j < 4; j++)
    box(p, rubber, 0, -0.082 + 0.021 * j, 0, 0.103, 0.009, 0.092, 0.004);
  box(p, orange, -0.048, 0.05, 0, 0.068, 0.041, 0.061, 0.006);
  for (const [x, r, w, m] of [
    [0.047, 0.087, 0.211, orange],
    [0.14, 0.077, 0.057, coal],
    [-0.082, 0.065, 0.065, black],
    [-0.123, 0.052, 0.034, al],
    [-0.155, 0.037, 0.042, slate],
    [-0.208, 0.008, 0.088, chrome],
  ] as const)
    tube(p, m, x, 0.119, 0, r, w).rotation.z = q;
  for (let i = 0; i < 6; i++)
    box(
      p,
      coal,
      0.042 + i * 0.012,
      0.12,
      0.084,
      0.006,
      0.072,
      0.005,
    ).rotation.z = 0.22;
  badge(p, "18 V", -0.016, -0.173, 0.074, 0.098, 0.035);
}
function vice(g: G) {
  const p = group(g, -3.32, 1.081, -1.607);
  p.rotation.y = q;
  tube(p, coal, 0, 0.021, 0, 0.198, 0.042);
  tube(p, blue, 0, 0.058, 0, 0.172, 0.044);
  box(p, blue, 0, 0.12, 0, 0.254, 0.105, 0.258, 0.024);
  box(p, chrome, 0, 0.151, 0.167, 0.113, 0.062, 0.223, 0.008);
  for (const [z, s] of [
    [-0.022, 1],
    [0.229, -1],
  ]) {
    box(p, blue, 0, 0.208, z, 0.197, 0.166, 0.091, 0.016);
    box(p, coal, 0, 0.285, z, 0.28, 0.074, 0.086, 0.009);
    box(p, al, 0, 0.288, z + s * 0.04, 0.279, 0.061, 0.021, 0.004);
    for (const x of [-0.09, 0.09]) screw(p, x, 0.28, z + 0.046);
  }
  tube(p, chrome, 0, 0.154, 0.286, 0.028, 0.105).rotation.x = q;
  tube(p, al, 0.043, 0.169, 0.311, 0.012, 0.336).rotation.z = -1.22;
  for (const s of [-1, 1])
    tube(
      p,
      black,
      0.043 + s * 0.15,
      0.17 + s * 0.055,
      0.311,
      0.023,
      0.038,
    ).rotation.z = -1.22;
}
function reel(g: G, x: number, y: number, z: number) {
  const p = group(g, x, y, z);
  box(p, slate, 0, 0.242, 0, 0.08, 0.452, 0.126);
  for (const s of [-1, 1]) {
    tube(p, orange, 0, 0, s * 0.105, 0.218, 0.036).rotation.x = q;
    tube(p, coal, 0, 0, s * 0.128, 0.168, 0.013).rotation.x = q;
    tube(p, orange, 0, 0, s * 0.143, 0.117, 0.025).rotation.x = q;
    tube(p, al, 0, 0, s * 0.16, 0.047, 0.023).rotation.x = q;
    for (let i = 0; i < 6; i++)
      screw(
        p,
        Math.cos(i * 1.047) * 0.084,
        Math.sin(i * 1.047) * 0.084,
        s * 0.158,
      );
  }
  for (let j = 0; j < 6; j++)
    ring(p, rubber, 0, 0, j * 0.03 - 0.074, 0.184, 0.019);
  const helix = new T.CatmullRomCurve3(
    Array.from({ length: 221 }, (_, j) => {
      const a = (j * Math.PI) / 8;
      return new T.Vector3(
        0.204 + 0.049 * Math.sin(a),
        -0.146 - j * 0.0031,
        0.049 * Math.cos(a),
      );
    }),
  );
  geo(p, orange, new T.TubeGeometry(helix, 208, 0.011, 6), 0, 0, 0);
  tube(p, rubber, 0.203, -0.893, 0, 0.031, 0.17);
  tube(p, brass, 0.203, -0.992, 0, 0.018, 0.073);
  cable(
    p,
    rubber,
    0.014,
    [0.169, 0.055, 0],
    [0.195, -0.04, 0.013],
    [0.204, -0.146, 0.049],
  );
}
function catalogue(g: G) {
  const p = group(g, 3.903, 0, 0.379);
  p.rotation.y = -q;
  box(p, slate, 0, 1.325, 0, 1.959, 0.052, 0.152);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.268;
    box(p, black, x, 1.255, 0.03, 0.242, 0.131, 0.104, 0.008);
    box(p, i % 2 ? sea : orange, x, 1.216, 0.08, 0.249, 0.038, 0.046, 0.005);
    badge(p, "B  /  0" + (i + 1), x, 1.252, 0.084, 0.135, 0.036);
  }
  const kit = group(g, 3.541, 1.182, 2.25);
  for (let i = 0; i < 2; i++) {
    const b = group(kit, 0, i * 0.242, 0);
    box(b, black, 0, 0.113, 0, 0.548, 0.219, 0.674, 0.026);
    box(b, i ? orange : sea, 0, 0.128, 0, 0.557, 0.036, 0.691, 0.009);
    for (const z of [-0.27, -0.18, 0.18, 0.27]) {
      box(b, slate, 0, 0.116, z, 0.58, 0.207, 0.033, 0.009);
      box(b, al, -0.294, 0.128, z, 0.014, 0.078, 0.035, 0.004);
    }
    for (const z of [-0.107, 0.107])
      box(b, slate, -0.307, 0.112, z, 0.066, 0.033, 0.039);
    box(b, rubber, -0.337, 0.112, 0, 0.029, 0.036, 0.239, 0.011);
  }
}
function fire(g: G) {
  const p = group(g, 3.687, 1.144, 3.642);
  p.rotation.y = -2.32;
  tube(p, red, 0, 0, 0, 0.127, 0.572);
  tube(p, red, 0, 0.316, 0, 0.05, 0.084, 0.127);
  tube(p, black, 0, -0.279, 0, 0.132, 0.046);
  tube(p, brass, 0, 0.393, 0, 0.03, 0.091);
  box(p, red, 0.073, 0.453, 0, 0.238, 0.025, 0.06, 0.009).rotation.z = 0.15;
  tube(p, ivory, 0, 0.39, 0.046, 0.038, 0.044).rotation.x = q;
  box(p, black, 0, 0.4, 0.071, 0.003, 0.04, 0.004).rotation.z = 0.51;
  cable(
    p,
    rubber,
    0.017,
    [-0.025, 0.387, 0],
    [-0.135, 0.404, 0.02],
    [-0.173, 0.311, 0.02],
    [-0.161, 0.073, 0],
  );
  tube(p, coal, -0.16, 0.011, 0, 0.023, 0.174, 0.047);
  badge(p, "CO₂", 0, 0.063, 0.13, 0.151, 0.107, "#fcf4d3", "#aa1a0d");
  for (let i = 0; i < 5; i++)
    box(p, ivory, 0, -0.042 - i * 0.016, 0.127, 0.115, 0.004, 0.003);
}
function stock(g: G) {
  const p = group(g, 3.489, 0, -2.37);
  p.rotation.y = -q;
  for (let i = 1; i <= 3; i++) {
    const y = 0.104 + i * 0.854;
    box(p, coal, 0, y - 0.066, 0.364, 2.68, 0.042, 0.06);
    box(p, frost, 0, y - 0.092, 0.367, 2.622, 0.012, 0.046);
    bloom(p, 0, y - 0.099, 0.46, 3.03, 0.19);
    for (const x of [-1.39, 1.39]) {
      box(p, orange, x, y - 0.18, 0.461, 0.083, 0.146, 0.013);
      for (let j = 0; j < 2; j++)
        screw(p, x, y - 0.145 - j * 0.07, 0.473, 0.014);
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.88;
    box(p, rubber, x, 0.036, 0, 0.744, 0.07, 0.885);
    for (let j = 0; j < 4; j++)
      box(p, al, x - 0.276 + j * 0.184, 0.047, 0.445, 0.075, 0.042, 0.013);
  }
}
export function fitout(g: G) {
  drill(g);
  vice(g);
  reel(g, -2.765, 2.846, -1.806);
  catalogue(g);
  fire(g);
  stock(g);
  // Suspended service ladder and split conduits.
  for (const x of [-1.89, 1.87]) {
    for (const s of [-1, 1])
      box(g, al, x + s * 0.144, 3.253, 0, 0.022, 0.088, 7.982);
    for (let i = 0; i < 28; i++)
      box(g, slate, x, 3.22, -3.9 + i * 0.282, 0.295, 0.022, 0.046);
    for (let j = 0; j < 5; j++)
      tube(
        g,
        [rubber, orange, sea, black, coal][j],
        x - 0.105 + j * 0.05,
        3.261,
        0,
        0.022,
        7.962,
      ).rotation.x = q;
  }
  for (const z of [-2.04, 0.51, 2.86]) {
    bloom(g, 0, 3.064, z + 0.215, 3.761, 0.351);
  }
  // A section of suspended mains cabling, supported at the beam ends.
  for (let i = 0; i < 4; i++)
    cable(
      g,
      i === 0 ? orange : rubber,
      0.013,
      [1.87, 3.25, -3.7],
      [1.804, 3.144, -3.38],
      [1.51, 2.993 - i * 0.044, -3.276],
      [1.089, 3.114, -3.405],
      [0.96, 3.334, -3.762],
    );
  for (const x of [-3.72, 3.71]) {
    const side = group(g, x, 0, 0);
    side.rotation.y = x > 0 ? -q : q;
    for (const z of [-0.1, 0, 0.1])
      tube(side, al, 3.515 + z, 1.596, -0.201, 0.024, 3.186);
  }
  const instrument = group(g, 0.023, 2.735, -3.759);
  box(instrument, ivory, 0, 0.116, 0, 0.499, 0.232, 0.289, 0.014);
  box(instrument, slate, -0.081, 0.12, 0.147, 0.281, 0.19, 0.009, 0.006);
  const face = paint(
    480,
    288,
    (c) => {
      c.fillStyle = "#052432";
      c.fillRect(0, 0, 480, 288);
      c.strokeStyle = "#266379";
      for (let i = 0; i < 480; i += 40) c.strokeRect(i, 0, 40, 288);
      for (let i = 0; i < 288; i += 36) c.strokeRect(0, i, 480, 36);
      c.lineWidth = 5;
      c.strokeStyle = "#45f3bb";
      c.beginPath();
      for (let j = 0; j < 480; j++)
        c.lineTo(j, 144 + Math.sin(j / 20) * 67 + Math.sin(j / 4) * 9);
      c.stroke();
    },
    true,
  );
  panel(instrument, face, -0.081, 0.12, 0.155, 0.256, 0.173);
  for (let i = 0; i < 3; i++)
    for (const x of [0.112, 0.189])
      tube(
        instrument,
        i === 0 ? orange : coal,
        x,
        0.051 + i * 0.062,
        0.157,
        0.023,
        0.036,
      ).rotation.x = q;
  // Brand plate in pressed metal with diagonal enamel inlays.
  for (let i = 0; i < 4; i++)
    box(
      g,
      i === 3 ? amber : orange,
      -1.568 + i * 0.061,
      2.955,
      -3.657,
      0.038,
      0.235,
      0.013,
    ).rotation.z = -0.39;
}
