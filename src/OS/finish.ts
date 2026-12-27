// Shared canvas surfaces for the in-world monitor.
export function sheen(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  if (w < 45 || h < 35 || !x) return;
  c.save();
  const l = c.createLinearGradient(x, y, x + w * 0.3, y + h);
  l.addColorStop(0, "#a4ccff1b");
  l.addColorStop(0.48, "#6abfff03");
  l.addColorStop(1, "#01092025");
  c.fillStyle = l;
  c.fill();
  c.strokeStyle = "#a5ceff38";
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();
}
export function dial(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  f: number,
  color: string,
) {
  c.save();
  for (let j = 0; j < 40; j++) {
    const a = (j * Math.PI) / 20 - Math.PI / 2;
    c.beginPath();
    c.moveTo(x + r * 0.81 * Math.cos(a), y + r * 0.81 * Math.sin(a));
    const end = r * (j % 5 ? 0.76 : 0.68);
    c.lineTo(x + end * Math.cos(a), y + end * Math.sin(a));
    c.strokeStyle = j / 40 < f ? color : "#657688";
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (const [amount, col] of [
    [1, "#324967"],
    [Math.max(0, Math.min(1, f)), color],
  ] as const) {
    c.beginPath();
    c.arc(x, y, r, -Math.PI / 2, Math.PI * (amount * 2 - 0.5));
    c.lineWidth = r * 0.17;
    c.strokeStyle = col;
    c.lineCap = "round";
    c.stroke();
  }
  c.restore();
}
export function avatar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  i: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const hue = ["#ffa63d", "#4fc4ff", "#63ffbb"][i];
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, 176);
  glow.addColorStop(0, hue + "89");
  glow.addColorStop(1, hue + "00");
  c.fillStyle = glow;
  c.fillRect(-176, -176, 352, 352);
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    c.ellipse(0, 0, 175 + k * 10, 62 + k * 7, -0.46 + k * 0.46, 0, 7);
    c.strokeStyle = hue + "68";
    c.lineWidth = 1.4;
    c.stroke();
  }
  for (let j = 0; j < 36; j++) {
    const a = (j * Math.PI) / 18;
    c.beginPath();
    c.arc(Math.cos(a) * 154, Math.sin(a) * 146, j % 6 ? 1.8 : 4, 0, 7);
    c.fillStyle = j % 6 ? hue + "88" : hue;
    c.fill();
  }
  function shell(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    ...colors: string[]
  ) {
    const g = c.createLinearGradient(x, y, x + w * 0.13, y + h);
    colors.forEach((v, k) => g.addColorStop(k / (colors.length - 1), v));
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = g;
    c.fill();
  }
  const alloy = ["#fcffff", "#adcaed", "#4b6485", "#203348"];
  shell(-62, 48, 124, 52, 25, ...alloy);
  shell(-38, 78, 76, 7, 4, hue, "#fff");
  for (const side of [-1, 1]) {
    shell(side * 103 - 17, -42, 34, 78, 17, ...alloy);
    shell(side * 114 - 4, -21, 8, 36, 5, hue, "white");
  }
  shell(-105, -89, 210, 162, 65, ...alloy);
  shell(-99, -79, 198, 145, 57, "#eff9ff", "#91a2c1", "#c8e1ff");
  shell(-89, -60, 178, 112, 48, "#263956", "#030713", "#13283c");
  shell(-73, -55, 146, 43, 21, "#ffffff33", "#ffffff00");
  c.shadowColor = hue;
  c.shadowBlur = 16;
  c.lineWidth = 9;
  c.lineCap = "round";
  c.strokeStyle = hue;
  for (const side of [-1, 1]) {
    const ex = side * 38;
    if (i === 1) shell(ex - 9, -24, 18, 36, 9, "white", hue);
    else {
      c.beginPath();
      c.moveTo(ex - 13, -6 - side * i * 3);
      c.quadraticCurveTo(ex, i === 0 ? -36 : -7, ex + 13, -6 + side * i * 3);
      c.stroke();
    }
  }
  c.beginPath();
  c.arc(0, 8, 16, 0.22 * Math.PI, 0.78 * Math.PI);
  c.lineWidth = 5;
  c.stroke();
  c.restore();
}
