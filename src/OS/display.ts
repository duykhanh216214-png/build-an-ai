import { sheen } from "./finish";
import { personalScreen } from "../Companion/screen";
import { primary } from "../Companion/manager";
import { epochs } from "../AI/training";
import type { Game } from "../Core/Game";
import { part } from "../Assembly/system";
import { surface } from "./glass";
import { apps, appearance } from "./windows";
import { scenery } from "./art";
import { content } from "./apps";
import type { Volume } from "./session";
import { network } from "../Infrastructure/room";

export type Target = {
  x: number;
  y: number;
  w: number;
  h: number;
  run: () => void;
  passive?: boolean;
  drag?: number;
  slide?: (fraction: number) => void;
};
const white = "#f4f8ff",
  soft = "#a8bed7",
  mint = "#55cfa5",
  panel = "#1a2029fa";
export function desktop(
  c: CanvasRenderingContext2D,
  g: Game,
  targets: Target[],
) {
  const os = g.os,
    disk = os.volume(g);
  if (!disk || os.bios) return false;
  const { pc } = g.data,
    m = pc.mounted;
  const drive = part(m[pc.boot.drive!])!;
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 16,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
    sheen(c, x, y, w, h);
  }
  function label(
    value: string,
    x: number,
    y: number,
    size = 26,
    color = white,
    bold = false,
    align: CanvasTextAlign = "left",
  ) {
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.font = (bold ? "700 " : "500 ") + size + 'px "Be Vietnam Pro",sans-serif';
    c.fillText(value, x, y);
  }
  function logo(x: number, y: number) {
    for (let i = 0; i < 3; i++)
      box(
        x + i * 12,
        y + Math.abs(i - 1) * 8,
        8,
        31 - Math.abs(i - 1) * 8,
        mint,
        4,
      );
  }
  if (disk.percent === 100) {
    shell(c, g, targets, disk);
    return true;
  }
  c.save();
  c.drawImage(scenery(disk.theme), 0, 0);
  box(0, 0, 1440, 780, "#09142d70", 0);
  box(284, 144, 872, 492, panel, 36);
  logo(347, 205);
  box(98, 130, 96, 7, "#ffac58");
  label("Aurora OS", 400, 223, 33, white, true);
  label("Cài đặt hệ điều hành", 348, 316, 48, white, true);
  label(
    drive.name +
      "   /   " +
      (pc.boot.drive === "m2" ? "M.2" : pc.boot.drive!.toUpperCase()) +
      "   /   24 GB",
    348,
    384,
    27,
    soft,
  );
  label(
    [
      "Chuẩn bị ổ đĩa",
      "Sao chép tệp hệ thống",
      "Cấu hình thiết bị",
      "Xác minh và khởi động lại",
    ][Math.floor(disk.percent / 25)],
    348,
    472,
    26,
  );
  label(disk.percent + "%", 1090, 472, 28, mint, true, "right");
  box(348, 510, 740, 14, "#304058");
  box(348, 510, 7.4 * disk.percent, 14, mint);
  label("Tiến độ được lưu tự động", 348, 568, 23, soft);
  c.restore();
  return true;
}

function shell(
  c: CanvasRenderingContext2D,
  g: Game,
  targets: Target[],
  disk: Volume,
) {
  const wm = g.os.windows,
    p = appearance(disk.glass);
  const ui = surface(c, targets, disk.theme, p);
  const { label, icon, box, glyph, glass, hit, field, accent, fg, sub, line } =
    ui;
  const { fleet, minutes, rooms } = g.data;
  const ai = primary(g.data),
    net = network(rooms.garage, ai?.program ?? 0, fleet.activeId);
  const hour = Math.floor(minutes / 60) % 24;
  const clock =
    String(p.clock12 ? hour % 12 || 12 : hour).padStart(2, "0") +
    ":" +
    String(minutes % 60).padStart(2, "0") +
    (p.clock12 ? (hour < 12 ? " AM" : " PM") : "");
  const day = "Ngày " + String(1 + Math.floor(minutes / 1440)).padStart(2, "0");
  const menu = (name: string) => {
    const old = wm.menu;
    wm.dismiss();
    if (old !== name) wm.menu = name;
  };
  const job = disk.lab?.job;
  const labText = job
    ? job.scores.length === epochs
      ? "Đã lưu mô hình"
      : (job.paused ? "Tạm dừng  " : "Huấn luyện  ") +
        Math.floor((job.scores.length * 100) / epochs) +
        "%"
    : "Chưa có tác vụ";
  c.save();
  c.drawImage(scenery(disk.theme), 0, 0);
  glass(0, -20, 1440, 79, 0);
  glyph(7, 43, 29, 34, accent);
  label("Aurora", 73, 31, 25, fg, true);
  hit(12, 3, 183, 51, () => menu("start"));
  label(
    fleet.byId[fleet.activeId]?.name ?? "PC",
    218,
    31,
    21,
    sub,
    true,
    "left",
    317,
  );
  if (job) label("AI Lab    " + labText, 720, 31, 20, fg, true, "center");
  glyph(9, 1043, 29, 29, net.internet ? fg : sub);
  if (!net.internet) {
    c.strokeStyle = fg;
    c.beginPath();
    c.moveTo(1030, 17);
    c.lineTo(1056, 40);
    c.stroke();
  }
  glyph(8, 1096, 29, 27);
  const unread = g.data.business.mail.filter(
    (m) => !m.read && !m.archive,
  ).length;
  if (unread) box(1102, 11, 14, 14, "#ff493b", 7);
  label(day + "     " + clock, 1398, 31, 22, fg, true, "right");
  hit(1010, 0, 419, 56, () => menu("tray"));
  [1, 5, 4].forEach((id, k) => {
    const y = 135 + 132 * k;
    icon(id, 86, y, 68);
    c.save();
    c.shadowColor = "#051228";
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    label(apps[id], 86, y + 54, 22, "white", true, "center");
    c.restore();
    hit(26, y - 45, 120, 119, () => wm.open(id));
  });
  const anim = wm.anim;
  const phase =
    anim && p.motion ? Math.min(1, (performance.now() - anim.start) / 175) : 1;
  if (phase >= 1) wm.anim = undefined;
  const visible = wm.stack.filter((w) => !w.hidden);
  if (anim?.closing && phase < 1) visible.push(anim.pane);
  for (const w of visible) {
    const current = wm.active === w.id;
    const core = w.id === 5;
    const opening = anim?.pane === w && phase < 1;
    const fade = opening
      ? anim.closing
        ? 1 - phase
        : 1 - (1 - phase) ** 3
      : 1;
    const s = (w.max ? (core ? 1.03 : 1.136) : 1) * (0.96 + 0.04 * fade);
    const x = core ? 175 : 255,
      y = core ? 73 : 94,
      width = 1440 - 2 * x,
      h = core ? 599 : 528;
    const start = targets.length;
    c.save();
    c.globalAlpha = 0.42 + 0.58 * fade;
    c.translate(
      720 + (w.max ? 0 : w.x),
      365 + (w.max ? 0 : w.y) + 18 * (1 - fade),
    );
    c.scale(s, s);
    c.translate(-720, -365);
    glass(x, y, width, h, 24);
    hit(x, y, width, h, () => wm.open(w.id), true);
    icon(w.id, x + 46, y + (core ? 25 : 45), core ? 33 : 41);
    label(apps[w.id], x + 80, y + (core ? 26 : 46), core ? 22 : 27, fg, true);
    if (!w.max && !core && current) {
      hit(x + 8, y + 6, 435, 77, () => {}, true);
      targets[targets.length - 1].drag = w.id;
    }
    const edge = x + width;
    const cy = y + (core ? 25 : 46);
    [10, w.max ? 15 : 11, 12].forEach((k, j) => {
      const cx = edge - 151 + j * 55;
      glyph(k, cx, cy, 25, j === 2 ? (ui.light ? "#b63242" : "#ffaca5") : fg);
      hit(cx - 24, cy - 22, 48, 44, () => {
        if (j === 1) {
          wm.open(w.id);
          w.max = !w.max;
        } else wm.hide(w.id, j === 2);
      });
    });
    if (core) {
      c.save();
      const scale = 0.69;
      c.translate(223.2, 123);
      c.scale(scale, scale);
      c.beginPath();
      c.roundRect(0, 0, 1440, 780, 19);
      c.clip();
      const inner: Target[] = [];
      personalScreen(c, g, inner);
      for (const t of inner) hit(t.x, t.y, t.w, t.h, t.run);
      c.restore();
    } else {
      box(294, 183, 852, 2, line, 0);
      content(w.id, g, ui);
    }
    if (!current) {
      targets.length = start;
      if (!anim?.closing || w !== anim.pane) {
        box(x, y, width, h, "#16253d22", 23);
        hit(x, y, width, h, () => wm.open(w.id), true);
      }
    }
    c.restore();
  }
  glass(64, 680, 1312, 89, 29);
  for (let j = -1; j < 9; j++) {
    const x = 258 + j * 132,
      id = j === -1 ? 7 : j === 8 ? 8 : j - 1,
      active = id < 0 ? wm.menu === "start" : wm.active === id;
    if (active) box(x - 49, 686, 98, 73, field, 21);
    if (id < 0) glyph(7, x, 722, 49, accent);
    else icon(id, x, 721, 55);
    if (wm.stack.some((w) => w.id === id))
      box(
        x - (active ? 17 : 5),
        755,
        active ? 34 : 10,
        6,
        active ? accent : sub,
        4,
      );
    hit(x - 56, 684, 112, 81, () =>
      id < 0 ? menu("start") : wm.open(id, true),
    );
    if (id === 7 && unread) {
      box(x + 10, 688, 36, 26, "#df382d", 14);
      label(
        String(Math.min(99, unread)),
        x + 28,
        701,
        17,
        "white",
        true,
        "center",
      );
    }
    if (wm.hover === (j === -1 ? 9 : j) && !wm.menu) {
      glass(x - 84, 624, 168, 47, 15);
      label(id < 0 ? "Bắt đầu" : apps[id], x, 647, 20, fg, true, "center");
    }
  }
  if (wm.menu) {
    hit(0, 0, 1440, 780, () => wm.dismiss(), true);
    if (wm.menu === "start") {
      glass(194, 107, 715, 557);
      hit(194, 107, 715, 557, () => {}, true);
      box(224, 133, 655, 60, field, 19);
      glyph(14, 257, 163, 28, sub);
      label(
        wm.query || "Gõ để tìm ứng dụng",
        290,
        163,
        23,
        wm.query ? fg : sub,
      );
      const matches = wm.matches();
      if (!matches.length) label("Không tìm thấy ứng dụng", 237, 255, 23, sub);
      matches.forEach((id, j) => {
        const x = 217 + (j % 5) * 133,
          y = 214 + Math.floor(j / 5) * 109;
        icon(id, x + 66, y + 34, 54);
        label(apps[id], x + 66, y + 82, 18, fg, true, "center", 129);
        hit(x, y, 132, 102, () => wm.open(id));
      });
      label("Gần đây", 234, 464, 21, sub, true);
      if (!wm.recent.length) label("Chưa mở ứng dụng", 236, 517, 21, sub);
      wm.recent.forEach((id, k) => {
        const x = 232 + k * 211;
        icon(id, x + 19, 517, 36);
        label(apps[id], x + 53, 517, 19, fg, false, "left", 149);
        hit(x, 491, 204, 54, () => wm.open(id));
      });
      box(223, 566, 654, 2, line);
      glyph(6, 252, 611, 30);
      label("Cài đặt", 282, 611, 23, fg, true);
      hit(220, 579, 210, 66, () => wm.open(6));
      glyph(13, 840, 611, 31);
      label("Nguồn", 803, 611, 23, fg, true, "right");
      hit(680, 579, 194, 66, () => {
        wm.settings = 5;
        wm.open(6);
      });
    } else if (wm.menu === "tray") {
      glass(935, 72, 485, 399);
      label("Thông báo", 968, 119, 27, fg, true);
      [
        [0, net.internet ? "Đã kết nối Internet" : "Mất kết nối Internet"],
        [4, labText],
        [7, "Aurora Mail   ·   " + unread + " thư mới"],
        [
          5,
          ai
            ? ai.name + "   ·   +$" + (ai.rate / 100).toFixed(2) + "/s"
            : "Tạo AI của bạn",
        ],
      ].forEach(([id, t], j) => {
        const y = 184 + j * 76;
        icon(+id, 987, y, 44);
        label(String(t), 1028, y, 21, fg, false, "left", 351);
        hit(955, y - 30, 445, 61, () => wm.open(+id));
      });
    } else {
      const [x, y] = wm.context;
      glass(x, y, 320, 218);
      ["Đổi hình nền", "Cài đặt", "Thu nhỏ tất cả"].forEach((t, j) => {
        label(t, x + 31, y + 42 + j * 65, 24);
        hit(x + 8, y + 10 + j * 65, 304, 61, () =>
          j === 2 ? wm.home() : wm.open(j ? 6 : 3),
        );
      });
    }
  }
  c.restore();
}
