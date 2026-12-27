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
  q,
  cable,
  screw,
  badge,
  amber,
  frost,
  ring,
  type G,
} from "./kit";

const zinc = metal("#98aeb3", 0.47, 0.43);
// Folded edging and a pair of pressed air outlets, set into the existing duct run.
export function ducting(g: G) {
  for (const x of [-2.94, 2.86]) {
    for (const z of [-2.62, -0.54, 1.56, 3.38]) {
      for (const side of [-1, 1]) {
        const a = x + side * 0.191;
        tube(g, chrome, a, 3.375, z, 0.009, 0.799);
        box(g, al, a, 3.015, z, 0.086, 0.022, 0.055);
        box(g, coal, a, 3.036, z, 0.041, 0.031, 0.039);
      }
      ring(g, zinc, x, 3.127, z, 0.165, 0.018);
    }
    for (const z of [-0.45, 2.12]) {
      const branch = group(g, x, 3.02, z);
      box(branch, zinc, 0, 0, 0, 0.353, 0.206, 0.763, 0.01);
      box(branch, al, 0, -0.104, 0, 0.425, 0.032, 0.827);
      box(branch, black, 0, -0.123, 0, 0.367, 0.028, 0.754);
      for (let j = -6; j <= 6; j++)
        box(
          branch,
          zinc,
          0,
          -0.147,
          0.054 * j,
          0.348,
          0.019,
          0.068,
        ).rotation.x = 0.69;
      box(branch, coal, 0, -0.168, 0, 0.017, 0.03, 0.767);
    }
  }
  // Rigid bus and its curved supply leads.
  for (const z of [-2.04, 0.51, 2.86]) {
    cable(
      g,
      rubber,
      0.016,
      [1.87, 3.25, z],
      [1.57, 3.15, z],
      [1.45, 3.24, z],
      [1.24, 3.24, z],
      [1.24, 3.185, z],
    );
    for (const s of [-1, 1]) {
      box(g, al, 0, 3.163, z + s * 0.218, 2.71, 0.021, 0.008);
      for (const x of [-1.21, 1.21]) {
        box(g, al, x, 3.223, z + s * 0.144, 0.084, 0.028, 0.055);
        box(g, slate, x, 3.136, z + s * 0.226, 0.084, 0.089, 0.013);
      }
    }
  }
  // Pressure regulator above the personnel door.
  const kit = group(g, 1.44, 2.906, -3.797);
  tube(kit, zinc, 0, 0, 0, 0.044, 1.605).rotation.z = q;
  for (const x of [-0.64, 0.64]) {
    tube(kit, orange, x, 0, 0, 0.084, 0.057).rotation.z = q;
    tube(kit, slate, x, 0, 0.064, 0.036, 0.143).rotation.x = q;
    ring(kit, orange, x, 0, 0.143, 0.12, 0.015);
    for (let i = 0; i < 3; i++)
      box(kit, orange, x, 0, 0.143, 0.239, 0.01, 0.016).rotation.z =
        (i * Math.PI) / 3;
    screw(kit, x, 0, 0.152, 0.025);
  }
  box(kit, coal, 0, 0, 0, 0.79, 0.185, 0.164, 0.01);
  for (let i = -6; i <= 6; i++)
    box(kit, al, i * 0.056, 0, 0.088, 0.019, 0.147, 0.02).rotation.z = 0.29;
  for (const s of [-1, 1])
    cable(
      kit,
      zinc,
      0.04,
      [s * 0.78, 0, 0],
      [s * 0.9, 0.01, 0],
      [s * 0.94, 0.09, 0],
      [s * 0.94, 0.362, 0],
    );
}
export function windowKit(p: G) {
  for (const s of [-1, 1]) {
    const handle = group(p, s * 1.08, -0.04, 0.127);
    box(handle, coal, 0, 0, 0, 0.069, 0.241, 0.056, 0.009);
    for (const y of [-0.09, 0.09]) screw(handle, 0, y, 0.032);
    tube(handle, chrome, 0, 0, 0.051, 0.029, 0.068).rotation.x = q;
    box(handle, al, 0.076, 0, 0.09, 0.189, 0.039, 0.032, 0.01);
    box(p, black, 1.07 * s, -1.047, 0.18, 0.4, 0.042, 0.063);
    for (const y of [-0.76, 0.113, 0.526])
      box(p, slate, s * 2.131, y, 0.12, 0.062, 0.162, 0.038);
  }
  // Rolled steel lintel, cord and brass stop.
  box(p, coal, 0, 1.069, 0.16, 4.454, 0.115, 0.165, 0.018);
  cable(
    p,
    black,
    0.005,
    [1.875, 1.06, 0.219],
    [1.86, 0.49, 0.221],
    [1.844, 0.121, 0.221],
    [1.813, 0.12, 0.221],
    [1.811, 0.48, 0.221],
    [1.817, 1.06, 0.219],
  );
  tube(p, orange, 1.83, 0.127, 0.22, 0.021, 0.095);
  const haze = paint(
    1024,
    512,
    (c) => {
      const grad = c.createLinearGradient(0, 0, 160, 512);
      grad.addColorStop(0, "#b0ddff4f");
      grad.addColorStop(0.61, "#b9e6ff05");
      grad.addColorStop(1, "#c2e2ed38");
      c.fillStyle = grad;
      c.fillRect(0, 0, 1024, 512);
      for (let x = 0; x < 1024; x += 128) {
        const edge = c.createLinearGradient(x, 0, x + 128, 0);
        edge.addColorStop(0, "#e6f6ff63");
        edge.addColorStop(0.18, "#e6f6ff00");
        edge.addColorStop(0.94, "#e6f6ff00");
        edge.addColorStop(1, "#e6f6ff41");
        c.fillStyle = edge;
        c.fillRect(x, 0, 128, 512);
      }
      c.fillStyle = "#ffffff16";
      for (let j = 0; j < 6000; j++)
        c.fillRect(
          Math.random() * 1024,
          Math.random() * 512,
          1,
          Math.random() ** 7 * 37 + 1,
        );
    },
    true,
  );
  haze.depthWrite = false;
  panel(p, haze, 0, 0, 0.019, 4.311, 2.09);
}
// Printed stripes follow individual shutter sections so the joints stay exposed.
export function receiving(d: G) {
  const chevron = paint(1024, 128, (c) => {
    c.fillStyle = "#172630";
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = "#ffac37";
    for (let i = -1; i < 10; i++) {
      c.save();
      c.translate(i * 116, 0);
      c.transform(1, 0, -0.5, 1, 0, 0);
      c.fillRect(0, 0, 65, 128);
      c.restore();
    }
    for (let i = 0; i < 3500; i++) {
      c.fillStyle = "#2f343c66";
      c.fillRect(
        Math.random() * 1024,
        Math.random() * 128,
        Math.random() * 4,
        1,
      );
    }
  });
  for (const s of [-1, 1]) {
    panel(d, chevron, s * 1.387, 0.138, 0.124, 2.746, 0.139);
    const gland = group(d, s * 2.17, 1.135, 0.13);
    box(gland, coal, 0, 0, 0, 0.414, 0.149, 0.025, 0.009);
    for (const a of [-1, 1]) screw(gland, a * 0.172, 0, 0.016);
    cable(
      gland,
      chrome,
      0.021,
      [-0.124, 0, 0],
      [-0.121, 0, 0.072],
      [0, 0, 0.089],
      [0.121, 0, 0.072],
      [0.124, 0, 0],
    );
    box(gland, rubber, 0, 0, 0.087, 0.201, 0.052, 0.052, 0.01);
    for (const x of [1.66, 2.16]) {
      box(d, slate, s * x, 2.25, 0.151, 0.026, 0.398, 0.026);
    }
    for (let j = 0; j < 3; j++)
      box(
        d,
        orange,
        s * (1.718 + j * 0.201),
        1.626,
        0.143,
        0.105,
        0.193,
        0.019,
      ).rotation.z = s * 0.45;
  }
  for (const x of [-0.34, 0.34])
    box(d, slate, x, 2.25, 0.151, 0.026, 0.398, 0.026);
  const casing = group(d, 0, 1.626, 0.144);
  box(casing, al, 0, 0, 0, 2.366, 0.246, 0.039, 0.009);
  box(casing, coal, 0, 0, 0.022, 2.337, 0.216, 0.038, 0.009);
  badge(
    casing,
    "A E R A    /    RECEIVING",
    0,
    0,
    0.043,
    2.146,
    0.185,
    "#141f29",
    "#ffe1a6",
    true,
  );
  for (const s of [-1, 1]) screw(casing, s * 1.119, 0, 0.045, 0.017);
  // Flush channel drain, kept below the walk plane tolerance.
  const grate = paint(1024, 64, (c) => {
    c.fillStyle = "#555f64";
    c.fillRect(0, 0, 1024, 64);
    for (let i = 0; i < 80; i++) {
      c.fillStyle = "#b5c4cb";
      c.fillRect(13 * i, 6, 9, 54);
      c.fillStyle = "#0e161a";
      c.fillRect(13 * i, 5, 8, 52);
    }
    c.fillStyle = "#2f3639";
    c.fillRect(0, 30, 1024, 4);
  }) as T.MeshStandardMaterial;
  grate.metalness = 0.55;
  grate.roughness = 0.45;
  for (let i = -1; i <= 1; i++)
    panel(d, grate, i * 1.868, 0.004, 1.031, 1.86, 0.158).rotation.x = -q;
}
export function panelBoard(g: G) {
  const p = group(g, 0, 0, 0.231);
  for (const s of [-1, 1]) {
    box(p, zinc, s * 0.656, 0, 0, 0.025, 1.072, 0.039);
    for (const y of [-0.38, 0.36])
      tube(p, chrome, s * 0.655, y, 0.034, 0.024, 0.136);
  }
  for (let j = 0; j < 9; j++) {
    const x = -0.5 + j * 0.125;
    box(p, slate, x, 0.035, 0.071, 0.072, 0.006, 0.013);
    screw(p, x, 0.029, 0.07, 0.012);
  }
  badge(
    p,
    "01      02      03      04      05      06      07      08      09",
    0,
    -0.056,
    0.015,
    1.11,
    0.052,
    "#ece6d7",
    "#182234",
  );
  for (let j = -1; j <= 1; j++)
    box(p, j ? amber : frost, 0.397 + j * 0.099, -0.406, 0, 0.07, 0.021, 0.02);
}
export function shutterPaint(i: number, base: T.MeshStandardMaterial) {
  const m = base.clone();
  m.map = base.map!.clone();
  m.map.repeat.set(3.5, 0.21);
  m.normalMap = base.normalMap!.clone();
  m.normalMap.repeat.copy(m.map.repeat);
  m.roughnessMap = base.roughnessMap!.clone();
  m.roughnessMap.repeat.copy(m.map.repeat);
  m.aoMap = m.roughnessMap;
  m.color.set(["#318793", "#ced6d3", "#ff8b39"][i]);
  m.metalness = 0.22;
  m.map!.offset.set(0.12, 0.15);
  m.color.multiplyScalar(2.9);
  m.normalMap!.offset.copy(m.map!.offset);
  m.roughnessMap!.offset.copy(m.map!.offset);
  m.roughness = 0.69;
  return m;
}
