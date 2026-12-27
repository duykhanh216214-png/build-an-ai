import { Color, Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { ball, box, tube, group, batch, glow, shadow } from "../Core/shapes";
import { options, starter, type Appearance, type Emote } from "../Online/protocol";
export function avatar(look: Appearance = starter) {
  const root = new Group(),
    body = group(root),
    head = group(body, 0, 1.52, 0),
    limbs: Group[] = [];
  const ink = "#1b2030",
    hair = options.color[look.color],
    orange = options.coat[look.coat],
    dark = "#" + new Color(orange).multiplyScalar(0.42).getHexString(),
    skin = options.skin[look.skin],
    trim = "#424c60",
    mint = glow("#56ffdf");
  const contact = group(root);
  shadow(contact, 0, 0, 1.7, 1.23, 0.009);
  ball(head, skin, 0, -0.03, -0.035, 0.307, 0.317, 0.3);
  ball(head, hair, 0, 0.112, 0.032, 0.335, 0.29, 0.32);
  if (look.hair === 1) {
    for (let i = 0; i < 6; i++)
      ball(head, hair, 0.16 - 0.06 * i, 0.25, -0.14, 0.115, 0.14, 0.148).rotation.z = -0.6;
  }
  if (look.hair === 2) {
    ball(head, hair, 0, 0.33, 0.17, 0.17, 0.19, 0.18);
    ball(head, hair, 0.074, 0.2, -0.19, 0.203, 0.1, 0.12).rotation.z = 0.37;
    tube(head, dark, 0, 0.293, 0.165, 0.138, 0.035);
  }
  if (look.hair === 0)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      ball(
        head,
        hair,
        Math.sin(a) * 0.229,
        0.245 + 0.056 * Math.sin(i * 7),
        Math.cos(a) * 0.217,
        0.148,
        0.16,
        0.155,
      ).rotation.z = -0.48;
    }
  if (look.hair === 0 || look.hair === 2)
    for (let i = -3; i <= 3; i++)
      ball(head, hair, i * 0.079, -0.01, 0.265 - i * i * 0.009, 0.086, 0.163, 0.09).rotation.z =
        -0.27;
  for (let i = -4; i <= 4; i++) {
    const f = i / 4,
      dy = look.face === 0 ? 0.028 * f * f : look.face === 1 ? 0.008 * f : 0;
    ball(head, "#5c2925", f * 0.055, -0.155 + dy, -0.317 + f * f * 0.002, 0.011, 0.009, 0.012);
  }
  if (look.accessory === 1) box(head, ink, 0, -0.036, -0.359, 0.06, 0.012, 0.016);
  for (const s of [-1, 1]) {
    if (look.accessory === 1) {
      const rim = new Mesh(
        new TorusGeometry(0.088, 0.009, 8, 36),
        new MeshStandardMaterial({ color: ink }),
      );
      rim.position.set(s * 0.114, -0.042, -0.36);
      head.add(rim);
      box(head, ink, s * 0.269, -0.037, -0.171, 0.014, 0.014, 0.397).rotation.y = s * 0.34;
    }
    ball(head, "#cb7763", s * 0.16, -0.104, -0.287, 0.031, 0.014, 0.012);
    ball(head, ink, s * 0.116, -0.041, -0.312, 0.026, 0.041, 0.018);
    ball(head, "#fffaf1", s * 0.11, -0.029, -0.328, 0.008);
    box(head, hair, s * 0.118, 0.037, -0.303, 0.084, 0.018, 0.02, 0.009).rotation.z =
      s * [0.05, 0.31, -0.08][look.face];
    ball(head, skin, s * 0.312, -0.055, 0, 0.06, 0.08, 0.055);
    if (look.accessory === 0)
      for (const [x, r, c] of [
        [0.327, 0.166, ink],
        [0.393, 0.147, trim],
        [0.41, 0.121, ink],
        [0.425, 0.055, mint],
      ] as const)
        tube(head, c, s * x, 0.007, 0.025, r, 0.052).rotation.z = Math.PI / 2;
    shadow(contact, s * 0.15, 0, 0.53, 0.73, 0.011);
    const arm = group(body, s * 0.314, 1.1, 0);
    limbs.push(arm);
    ball(arm, orange, s * 0.039, -0.201, 0, 0.134, 0.307, 0.15).rotation.z = 0.14 * s;
    tube(arm, dark, s * 0.072, -0.432, 0, 0.101, 0.086);
    ball(arm, skin, s * 0.075, -0.527, 0, 0.089, 0.11, 0.096);
    const leg = group(root, s * 0.154, 0.61, 0);
    limbs.push(leg);
    box(leg, "#273248", 0, -0.206, 0, 0.269, 0.54, 0.31, 0.112);
    box(leg, ink, 0, -0.464, -0.034, 0.272, 0.206, 0.42, 0.085);
    box(leg, "#eee5d4", 0, -0.55, -0.034, 0.283, 0.089, 0.434, 0.037);
    box(leg, orange, 0, -0.44, 0.173, 0.113, 0.048, 0.012);
    box(body, ink, s * 0.211, 1.005, -0.045, 0.082, 0.355, 0.394, 0.04);
  }
  const band = new Group();
  head.add(band);
  if (look.accessory === 0)
    for (let i = -9; i <= 9; i++) {
      const a = i * 0.166;
      box(
        band,
        ink,
        0.371 * Math.sin(a),
        0.045 + 0.404 * Math.cos(a),
        0.036,
        0.088,
        0.049,
        0.104,
        0.016,
      ).rotation.z = -a;
    }
  box(body, orange, 0, 0.883, 0, 0.641, 0.671, 0.446, 0.18);
  ball(body, dark, 0, 1.16, 0.115, 0.379, 0.169, 0.255);
  ball(body, orange, 0, 1.209, 0.113, 0.367, 0.132, 0.249);
  box(body, ink, 0, 0.907, 0.273, 0.508, 0.61, 0.246, 0.095);
  box(body, trim, 0, 0.921, 0.322, 0.46, 0.52, 0.184, 0.076);
  box(body, ink, 0, 0.804, 0.414, 0.417, 0.237, 0.086, 0.042);
  box(body, "#768394", 0, 0.857, 0.46, 0.331, 0.013, 0.006);
  box(body, orange, 0.119, 0.832, 0.47, 0.031, 0.068, 0.015);
  box(body, ink, 0, 1.048, 0.416, 0.214, 0.157, 0.021, 0.03);
  for (let i = -1; i <= 1; i++)
    box(body, mint, i * 0.047, 1.046, 0.431, 0.026, i === 0 ? 0.099 : 0.052, 0.01, 0.004);
  box(body, ink, 0, 0.88, -0.226, 0.016, 0.61, 0.016);
  box(body, "#d8e4e7", 0, 1.035, -0.24, 0.023, 0.059, 0.02);
  box(body, ink, -0.133, 0.975, -0.224, 0.125, 0.082, 0.015, 0.007);
  for (let i = -1; i <= 1; i++)
    box(body, mint, -0.133 + i * 0.023, 0.976, -0.234, 0.012, 0.042 - i * i * 0.015, 0.005);
  head.removeFromParent();
  batch(head);
  limbs.forEach((l) => l.removeFromParent());
  batch(body);
  body.add(head);
  limbs.forEach((l, i) => {
    batch(l);
    (i % 2 ? root : body).add(l);
  });
  return {
    root,
    animate(t: number, step: number, speed: number, height = 0, emote?: Emote, age = 2) {
      body.position.y = 0.009 * Math.sin(t * 3) + 0.044 * speed * Math.abs(Math.sin(step));
      limbs.forEach(
        (l, i) => (l.rotation.x = Math.sin(step) * speed * (i === 0 || i === 3 ? 0.52 : -0.52)),
      );
      contact.position.y = -height;
      const jump = Math.min(1, height * 6);
      limbs[1].rotation.x += jump * 0.58;
      limbs[3].rotation.x -= jump * 0.3;
      const k = age < 1.6 ? Math.min(1, age * 5, (1.6 - age) * 4) : 0;
      head.rotation.x = emote === "nod" ? Math.sin(age * 12) * 0.31 * k : 0;
      body.rotation.y = Math.sin(step) * speed * 0.095;
      for (const i of [0, 2]) {
        const arm = limbs[i],
          s = i ? -1 : 1;
        arm.rotation.z = -s * (jump * 0.86 + 0.12);
        if (emote === "wave" && i === 0) arm.rotation.z -= k * (2.44 + 0.37 * Math.sin(age * 16));
        if (emote === "cheer") arm.rotation.z -= s * k * (2.45 + 0.35 * Math.sin(age * 10));
        if (emote === "work") arm.rotation.x += k * (1.35 + 0.22 * Math.sin(age * 14 + s));
      }
    },
    dispose() {
      root.traverse((obj) => {
        if (obj instanceof Mesh) {
          obj.geometry.dispose();
          if (obj.geometry.type === "TorusGeometry") obj.material.dispose();
        }
      });
      mint.dispose();
    },
  };
}
