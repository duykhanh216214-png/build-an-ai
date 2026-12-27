import { scenery } from "./art";
import type { Target } from "./display";
import type { Glass } from "./windows";

const paths = [
  "M3 12H7L10 5L14 19L17 12H21 M4 21H20",
  "M2 18V6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z M3 10H21",
  "M5 4Q5 2 7 2H17Q19 2 19 4V20Q19 22 17 22H7Q5 22 5 20Z M8 7H16 M9 12H9.2M12 12H12.2M15 12H15.2 M9 16H9.2M12 16H12.2M15 16H15.2",
  "M2 18L9 9L16 18M14 15L18 11L22 18M16 5a2 2 0 1 0 .01 0",
  "M8 2H16 M10 2V9L4 19Q3 22 6 22H18Q21 22 20 19L14 9V2M8 14Q11 16 16 14",
  "M4 7Q2 7 2 12V15Q2 20 7 20H17Q22 20 22 15V12Q22 7 18 7Z M8 12V15 M16 12V15 M12 7V3M11 3H13",
  "M12 8a4 4 0 1 0 .01 0M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.5 6.5M17.5 17.5L19 19M5 19L6.5 17.5M17.5 6.5L19 5M12 4a8 8 0 1 0 .01 0",
  "M2 19L10 4Q11 2 12 4L21 19M8 19L14 9M14 19L17 14",
  "M6 9Q6 3 12 3Q18 3 18 9L20 17H4Z M10 21H14",
  "M2 8Q12 0 22 8M6 12Q12 7 18 12M9 16Q12 13 15 16M12 20H12.2",
  "M4 12H20",
  "M5 5H19V19H5Z",
  "M5 5L19 19M19 5L5 19",
  "M12 2V12M6 5A9 9 0 1 0 18 5",
  "M10 3a7 7 0 1 0 .01 0M15 15L21 21",
  "M4 15V5H15M9 9H20V20H9Z",
  "M2 5H22V19H2ZM2 6L12 14L22 6",
  "M2 7H22V20H2ZM8 7V4H16V7M2 11L12 14L22 11M12 12V16",
];
const icons: Path2D[] = [];
const colors = [
  "#16cda0",
  "#5bbfff",
  "#ff9b47",
  "#f77588",
  "#9273ff",
  "#168bfa",
  "#8497ab",
  "#5ecbff",
  "#fda658",
];
export function surface(
  c: CanvasRenderingContext2D,
  targets: Target[],
  theme: number,
  p: Glass,
) {
  const light = p.mode === 1 || (p.mode === 0 && theme === 0);
  const fg = light ? "#12253b" : "#f4f8ff",
    sub = light ? "#41546b" : "#c0ccdc",
    field = light ? "#ffffff88" : "#09152694",
    line = light ? "#18344b26" : "#d4edff35";
  const accent = (
    light
      ? ["#0862c8", "#007762", "#7543c3", "#c1442c", "#a92967"]
      : ["#72caff", "#57edbf", "#c3acff", "#ffac81", "#ff9eca"]
  )[p.accent];
  const on = light ? "#ffffff" : "#092030";
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 13,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function label(
    t: string,
    x: number,
    y: number,
    size = 24,
    color = fg,
    bold = false,
    align: CanvasTextAlign = "left",
    max = 1440,
  ) {
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.font = (bold ? "700 " : "500 ") + size + 'px "Be Vietnam Pro",sans-serif';
    c.fillText(t, x, y, max);
  }
  function hit(
    x: number,
    y: number,
    w: number,
    h: number,
    run: () => void,
    passive = false,
    slide?: Target["slide"],
  ) {
    const m = c.getTransform();
    targets.push({
      x: x * m.a + m.e,
      y: y * m.d + m.f,
      w: w * m.a,
      h: h * m.d,
      run,
      passive,
      slide,
    });
  }
  function button(
    x: number,
    y: number,
    w: number,
    h: number,
    t: string,
    run: () => void,
    bg = field,
    color = fg,
  ) {
    box(x, y, w, h, bg, 12);
    label(t, x + w / 2, y + h / 2, 22, color, true, "center", w - 18);
    hit(x, y, w, h, run);
  }
  function glass(x: number, y: number, w: number, h: number, r = 24) {
    c.save();
    c.shadowBlur = 28;
    c.shadowOffsetY = 10;
    c.shadowColor = "#09172d4a";
    box(x, y, w, h, "#13243a42", r);
    c.shadowColor = "transparent";
    c.clip();
    const m = c.getTransform();
    c.save();
    c.resetTransform();
    c.globalAlpha *= 0.84;
    c.drawImage(scenery(theme, p.blur), 0, 0);
    c.restore();
    const g = c.createLinearGradient(x, y, x + w * 0.35, y + h);
    const a = 0.56 + p.opacity * 0.086;
    g.addColorStop(
      0,
      light ? "rgba(250,254,255," + a + ")" : "rgba(33,46,69," + a + ")",
    );
    g.addColorStop(
      1,
      light ? "rgba(221,231,244," + a + ")" : "rgba(10,21,39," + a + ")",
    );
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = light ? "#ffffffcf" : "#dbefff59";
    c.lineWidth = 2.4 / m.a;
    c.stroke();
    c.restore();
  }
  function glyph(i: number, x: number, y: number, size: number, color = fg) {
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(size / 24, size / 24);
    c.lineWidth = 1.85;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = color;
    c.stroke((icons[i] ??= new Path2D(paths[i])));
    c.restore();
  }
  function icon(i: number, x: number, y: number, s = 58) {
    const g = c.createLinearGradient(
      x - s / 2,
      y - s / 2,
      x + s * 0.22,
      y + s / 2,
    );
    g.addColorStop(0, colors[i]);
    g.addColorStop(
      1,
      [
        "#077980",
        "#2459e7",
        "#ed5021",
        "#aa289d",
        "#4e2ec1",
        "#103fb0",
        "#394d69",
        "#1558cd",
        "#b9431c",
      ][i],
    );
    c.save();
    c.shadowColor = "#0b1d353d";
    c.shadowBlur = 8;
    c.shadowOffsetY = 4;
    c.beginPath();
    c.roundRect(x - s / 2, y - s / 2, s, s, s * 0.26);
    c.fillStyle = g;
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = "#ffffff6b";
    c.lineWidth = 1.4;
    c.stroke();
    c.clip();
    c.beginPath();
    c.ellipse(x - s * 0.15, y - s * 0.39, s * 0.68, s * 0.36, -0.3, 0, 7);
    c.fillStyle = "#ffffff18";
    c.fill();
    c.restore();
    glyph(i >= 7 ? i + 9 : i, x, y, s * 0.65, "white");
  }
  return {
    c,
    light,
    fg,
    sub,
    field,
    line,
    accent,
    on,
    box,
    label,
    hit,
    button,
    glass,
    glyph,
    icon,
  };
}
export type Surface = ReturnType<typeof surface>;
