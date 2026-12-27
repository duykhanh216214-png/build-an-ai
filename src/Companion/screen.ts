import { dial, avatar } from "../OS/finish";
import type { Game } from "../Core/Game";
import type { Target } from "../OS/display";
import { primary } from "./manager";
import { balance, generations, skills } from "./config";
import { compute, efficiency } from "./compute";
import { cycles, progress, total } from "./statistics";
import { speed } from "./training";
import { ready } from "./generation";
const orange = "#87c9ff",
  yellow = "#ffda75",
  green = "#55cfa5",
  muted = "#b1c7df",
  white = "#f5f7fa",
  panel = "#91bfeb15",
  deep = "#101318",
  blue = "#4da3ff";
const money = (c: number) =>
  "$" +
  (c / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const clock = (s: number) =>
  [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
const articles = [
  [
    "Năng lực tính toán",
    "CPU và GPU",
    "GPU xử lý các phép tính song song.",
    "CPU chuẩn bị dữ liệu cho từng lượt.",
    "Nâng cấp cả hai để tăng tốc và tăng",
    "thu nhập. RAM giới hạn bài có thể chạy.",
  ],
  [
    "Bộ nhớ & ổ đĩa",
    "RAM, VRAM và SSD",
    "Coder cần 32 GB RAM. Advanced AI",
    "cần thêm 12 GB VRAM. Ổ M.2 giúp",
    "nạp dữ liệu nhanh hơn SATA và HDD.",
    "Hồ sơ AI đi theo bạn khi đổi ổ.",
  ],
  [
    "Điện & nhiệt",
    "Tản nhiệt",
    "Khi máy vượt " + balance.limit + " °C, tốc độ giảm.",
    "Gắn quạt phụ để hạ nhiệt. PSU cần",
    "dự phòng 20% công suất. Tắt máy",
    "và ngắt nguồn trước khi nâng cấp.",
  ],
  [
    "Thu nhập",
    "Huấn luyện dài hạn",
    "Điểm và thế hệ tăng thu nhập. AI lặp",
    "lại bài khi hoàn thành. Tạm dừng AI",
    "hoặc tắt PC để ngừng. AI đang chạy",
    "có thể kiếm tiền ngoại tuyến tới 8 giờ.",
  ],
];
export function personalScreen(
  c: CanvasRenderingContext2D,
  g: Game,
  targets: Target[],
) {
  const ui = g.personal,
    a = primary(g.data);
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 18,
  ) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
    if (w > 60 && h > 36 && x > 0) {
      c.strokeStyle = "#b4d6ff24";
      c.lineWidth = 1.5;
      c.stroke();
    }
  };
  function text(
    t: string,
    x: number,
    y: number,
    size = 26,
    color = white,
    bold = false,
    align: CanvasTextAlign = "left",
    width = 1400,
  ) {
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.font = (bold ? "700 " : "500 ") + size + 'px "Be Vietnam Pro",sans-serif';
    c.fillText(t, x, y, width);
  }
  function button(
    x: number,
    y: number,
    w: number,
    h: number,
    t: string,
    run: () => void,
    bg = "#243345",
    fg = white,
    size = 24,
  ) {
    box(x, y, w, h, bg, 13);
    text(t, x + w / 2, y + h / 2, size, fg, true, "center", w - 20);
    targets.push({ x, y, w, h, run });
  }
  const bot = (x: number, y: number, s: number, i: number) =>
    avatar(c, x, y, s, i);
  function grid(x: number, y: number, w: number, h: number) {
    for (let i = x; i < x + w; i += 28)
      for (let j = y; j < y + h; j += 28) box(i, j, 2, 2, "#354357", 0);
  }
  c.save();

  const wash = c.createRadialGradient(350, 280, 64, 350, 280, 1290);
  wash.addColorStop(0, "#172d49");
  wash.addColorStop(1, "#0c1322");
  c.fillStyle = wash;
  c.fillRect(0, 0, 1440, 780);
  box(0, 0, 1440, 98, "#0b1829", 0);
  box(0, 96, 1440, 2, "#324862");

  for (let i = 0; i < 3; i++)
    box(44 + i * 15, 35 - 6 * i, 10, 32 + i * 6, orange, 4);
  text("AI CORE", 106, 51, 32, white, true);
  if (!a) {
    text("Hồ sơ mới", 1380, 52, 22, muted, true, "right");
    box(47, 135, 520, 584, panel, 26);
    grid(70, 154, 463, 415);
    bot(307, 365, 1.18, ui.icon);
    text("CHỌN BIỂU TƯỢNG", 307, 577, 22, muted, true, "center");
    ["01", "02", "03"].forEach((n, i) =>
      button(
        130 + i * 123,
        615,
        108,
        63,
        n,
        () => {
          ui.icon = i;
        },
        ui.icon === i ? [orange, blue, green][i] : "#273749",
        ui.icon === i ? deep : white,
      ),
    );
    text("GEN 0   /   AUTOCOMPLETE", 633, 195, 24, orange, true);
    text("Tạo AI của bạn", 630, 278, 60, white, true);
    text("Đặt tên, huấn luyện và phát triển AI qua nhiều", 634, 354, 28, muted);
    text("thế hệ. AI kiếm tiền khi máy đang hoạt động.", 634, 397, 28, muted);
    text("TÊN AI", 634, 466, 22, white, true);
    box(634, 494, 721, 82, "#1d3043", 14);
    text(
      ui.draft || "Nhập tên AI",
      659,
      535,
      31,
      ui.draft ? white : muted,
      true,
      "left",
      658,
    );
    button(
      634,
      607,
      721,
      80,
      "Tạo AI",
      () => ui.action(g, "create"),
      orange,
      deep,
      30,
    );
    if (ui.message) text(ui.message, 635, 728, 25, yellow, true);
    c.restore();
    return;
  }
  const tab = ui.tab,
    gen = generations[a.gen],
    p = generations[a.program],
    pc = compute(g.data, a),
    pr = progress(a),
    can = ready(a),
    active = a.running && !pc.error;
  const state =
    pc.error ||
    (active ? "Đang chạy" : a.seconds ? "Tạm dừng" : "Chờ khởi động");
  const go = (n: number) => {
    ui.tab = n;
    ui.message = "";
  };
  ["Tổng quan", "Thư viện", "Terminal", "Hồ sơ"].forEach((title, i) => {
    const x = 302 + i * 204;
    button(
      x,
      21,
      192,
      58,
      title,
      () => go(i),
      tab === i ? "#24476c" : "#0b1829",
      tab === i ? white : muted,
      23,
    );
    if (tab === i) box(x + 45, 91, 102, 5, orange);
  });
  text("+" + money(a.rate) + "/s", 1396, 50, 29, yellow, true, "right", 256);
  const statPanel = (x: number, y: number, w: number) => {
    text("CHỈ SỐ AI", x, y, 23, muted, true);
    skills.forEach((name, i) => {
      const top = y + 61 + i * 70;
      box(
        x,
        top - 14,
        6,
        27,
        i > a.gen ? "#4b627c" : i === a.program ? orange : blue,
      );
      text(name.toUpperCase(), x + 19, top, 24, white, true);
      text(
        i > a.gen
          ? "Khóa · Gen " + i
          : Math.floor(a.stats[i]).toLocaleString("en-US"),
        x + w,
        top,
        26,
        i > a.gen ? muted : yellow,
        true,
        "right",
        200,
      );
      box(x, top + 24, w, 8, "#2c3a4b");
      box(
        x,
        top + 24,
        w * Math.min(1, a.stats[i] / generations[i].goal),
        8,
        i === a.program ? orange : blue,
      );
    });
  };
  const evolve = () =>
    button(
      1051,
      673,
      341,
      70,
      "EVOLVE   →   GEN " + (a.gen + 1),
      () => ui.action(g, "evolve"),
      green,
      deep,
    );
  if (tab === 0) {
    box(44, 132, 515, 502, panel);
    grid(67, 150, 462, 313);
    bot(302, 304, 0.94, a.icon);
    text(a.name, 302, 495, 46, white, true, "center", 457);
    text(
      "GEN " + a.gen + "    /    " + gen.name.toUpperCase(),
      302,
      567,
      24,
      orange,
      true,
      "center",
    );
    [
      ["THU NHẬP", "+" + money(a.rate) + "/s"],
      ["COMPUTE POWER", (pc.power * 100).toFixed(1) + " CP"],
    ].forEach(([name, val], i) => {
      const x = 585 + i * 417;
      box(x, 132, 393, 171, panel);
      box(x + 27, 274, 96, 4, i ? blue : orange);
      text(i ? "CP" : "$", x + 340, 182, 30, i ? blue : orange, true, "center");
      text(name, x + 28, 181, 22, muted, true);
      text(val, x + 28, 248, 43, i ? blue : yellow, true, "left", 344);
    });
    box(585, 326, 810, 308, panel);
    text("HỆ THỐNG", 616, 372, 23, muted, true);
    text(state, 1360, 372, 25, active ? green : yellow, true, "right");
    const rows = [
      ["RAM   /   VRAM", pc.memory + " GB   /   " + pc.vram + " GB"],
      [
        "Nguồn   /   Nhiệt độ",
        pc.watts +
          " W / " +
          pc.supply +
          " W     •     " +
          Math.round(a.temperature) +
          " °C",
      ],
      [
        "Hiệu suất   /   Dữ liệu AI",
        Math.round(efficiency(a, pc) * 100) + "%     •     " + gen.gb + " GB",
      ],
      ["Tổng thu nhập", money(a.earned)],
    ];
    rows.forEach(([k, v], i) => {
      box(616, 402 + i * 53, 742, 1, "#344b67");
      text(k, 616, 431 + i * 53, 25, muted);
      text(v, 1360, 431 + i * 53, 26, i === 3 ? yellow : white, true, "right");
    });
    button(44, 673, 515, 70, "Terminal", () => go(2), orange, deep);
    if (can) evolve();
  } else if (tab === 1) {
    box(44, 132, 1352, 75, panel);
    text("aurora://learn   /   Thư viện công nghệ", 80, 170, 26, green, true);
    text(
      "BÀI   0" + (ui.article + 1) + "   /   0" + articles.length,
      1355,
      170,
      22,
      muted,
      true,
      "right",
    );
    articles.forEach(([title], i) =>
      button(
        44,
        237 + i * 99,
        425,
        82,
        title,
        () => {
          ui.article = i;
        },
        ui.article === i ? orange : panel,
        ui.article === i ? deep : white,
        26,
      ),
    );
    box(498, 237, 898, 379, panel);
    const article = articles[ui.article];
    box(547, 340, 110, 5, blue);
    text(article[1], 547, 306, 41, white, true);
    article
      .slice(2)
      .forEach((t, i) =>
        text(t, 548, 391 + i * 52, 30, muted, false, "left", 801),
      );
    button(
      44,
      673,
      425,
      70,
      "Mở AI Lab",
      () => {
        g.os.windows.open(4);
      },
      orange,
      deep,
    );
  } else if (tab === 2) {
    text(a.name, 46, 151, 33, white, true, "left", 399);
    text(
      "GEN " + a.gen + "   /   " + gen.name.toUpperCase(),
      461,
      151,
      23,
      orange,
      true,
    );
    text(state, 1393, 151, 24, active ? green : yellow, true, "right");
    generations.forEach((item, i) =>
      button(
        44 + 273 * i,
        197,
        259,
        66,
        i > a.gen ? "Gen " + i + " · Khóa" : item.name,
        () => {
          if (i <= a.gen) ui.action(g, "select", i);
        },
        a.program === i ? orange : i > a.gen ? "#17202b" : "#243345",
        a.program === i ? deep : i > a.gen ? "#758397" : white,
        24,
      ),
    );
    box(44, 287, 838, 352, panel);
    box(903, 287, 493, 352, panel);
    const f = pr.fraction,
      remaining = pc.error
        ? "—"
        : Math.ceil(((1 - f) * p.goal) / speed(a, pc)) + "s";
    text(p.ability, 76, 333, 30, white, true, "left", 552);
    text(
      "Lượt " +
        (pr.round + 1) +
        "    /    " +
        Math.floor(f * p.goal) +
        " trên " +
        p.goal +
        " điểm",
      76,
      381,
      24,
      muted,
      true,
    );
    for (let i = 0; i < 39; i++)
      box(76 + i * 15, 413, 11, 13, i + 1 <= f * 39 ? green : "#324860", 3);
    dial(c, 773, 370, 58, f, green);
    text(Math.floor(f * 100) + "%", 773, 370, 29, white, true, "center");
    text(
      "Còn " + remaining + "     •     " + speed(a, pc).toFixed(2) + " đ/s",
      76,
      457,
      22,
      yellow,
      true,
    );
    for (let i = 0; i <= 12; i++) box(76 + i * 64.5, 479, 1, 94, "#384456", 0);
    const graph = a.graph,
      low = graph[0],
      range = Math.max(1, total(a) - low);
    for (let i = 0; i < 4; i++) box(76, 479 + i * 31, 774, 1, "#344051", 0);
    c.beginPath();
    graph.forEach((v, i) =>
      c.lineTo(
        76 + (i * 774) / Math.max(1, graph.length - 1),
        572 - ((v - low) * 92) / range,
      ),
    );
    c.strokeStyle = blue;
    c.lineWidth = 4;
    c.stroke();
    if (graph.length > 1) {
      c.lineTo(850, 573);
      c.lineTo(76, 573);
      c.closePath();
      const grad = c.createLinearGradient(0, 479, 0, 573);
      grad.addColorStop(0, "#45b5ff85");
      grad.addColorStop(1, "#45b5ff04");
      c.fillStyle = grad;
      c.fill();
      graph.forEach((v, i) => {
        if (i === graph.length - 1 || graph.length < 16)
          box(
            71 + (i * 774) / (graph.length - 1),
            567 - ((v - low) * 92) / range,
            10,
            10,
            white,
            5,
          );
      });
    }
    text("Tăng trưởng  /  " + clock(a.seconds), 76, 608, 21, muted);
    text("+" + money(a.rate) + "/s", 850, 608, 23, yellow, true, "right");
    statPanel(935, 323, 428);
    button(
      44,
      673,
      315,
      70,
      a.running ? "PAUSE" : a.seconds ? "RESUME" : "WAKE IT UP",
      () => ui.action(g, a.running ? "pause" : "run"),
      orange,
      deep,
    );
    button(376, 673, 298, 70, "LEAVE COMPUTER", () => g.supply.leave(g));
    if (can) evolve();
  } else {
    box(44, 135, 528, 504, panel);
    dial(c, 131, 229, 73, a.gen === 4 ? 1 : a.points[a.gen] / gen.goal, orange);
    bot(131, 229, 0.45, a.icon);
    text(a.name, 221, 212, 34, white, true, "left", 320);
    text("GEN " + a.gen + "  ·  ×" + gen.bonus, 221, 257, 24, orange, true);
    statPanel(79, 322, 455);
    box(600, 135, 795, 504, panel);
    text("LỊCH SỬ TIẾN HÓA", 634, 185, 23, muted, true);
    generations.forEach((item, i) => {
      const y = 247 + i * 62;
      if (i === a.gen) {
        box(636, y - 26, 740, 52, "#12403c");
        box(623, y - 8, 6, 16, green);
      }
      const prev = generations[i - 1];
      if (i < generations.length - 1)
        box(625, y + 9, 3, 45, i < a.gen ? green : "#405a75");
      box(619, y - 7, 15, 15, i <= a.gen ? green : "#405a75");
      text("0" + i, 645, y, 25, i <= a.gen ? orange : muted, true);
      text(item.name, 703, y, 27, i <= a.gen ? white : muted, true);
      text(
        i <= a.gen
          ? clock(a.history[i])
          : "Cần " + prev.goal + " đ " + prev.name,
        1361,
        y,
        22,
        i <= a.gen ? green : muted,
        true,
        "right",
        345,
      );
    });
    box(630, 530, 731, 2, "#344051");
    text(
      "Thành tựu   ·   " +
        generations.reduce((s, _, i) => s + cycles(a, i), 0) +
        " lượt hoàn tất",
      633,
      580,
      25,
      yellow,
      true,
    );
    button(44, 673, 528, 70, "Terminal", () => go(2), orange, deep);
    if (can) evolve();
  }
  const left = [585, 496, 700, 600][tab];
  const msg =
    ui.message ||
    (can
      ? "Gen " + (a.gen + 1) + " sẵn sàng"
      : a.gen === 4
        ? "Tăng cả 4 kỹ năng"
        : Math.floor(a.points[a.gen]) +
          " / " +
          gen.goal +
          " đ " +
          gen.name +
          " → Gen " +
          (a.gen + 1));
  text(
    msg,
    left,
    708,
    24,
    ui.message || can ? green : muted,
    true,
    "left",
    (can && tab !== 1 ? 1028 : 1390) - left,
  );
  c.restore();
}
