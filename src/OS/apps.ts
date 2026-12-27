import { defaults } from "../Audio/mixer";
import type { Game } from "../Core/Game";
import { part } from "../Assembly/system";
import { hardware } from "../Power/diagnostic";
import { meter } from "../Infrastructure/room";
import { allocate } from "../Companion/compute";
import { generations, balance } from "../Companion/config";
import { primary } from "../Companion/manager";
import { models, epochs } from "../AI/training";
import { labWindow } from "../AI/Lab";
import { scenery } from "./art";
import { appearance, type Glass } from "./windows";
import type { Surface } from "./glass";

import { businessApp } from "../Business/apps";
export function content(i: number, g: Game, u: Surface) {
  if (i >= 7) return businessApp(i, g, u);
  const { c, box, label, button, hit, accent, fg, sub, on, field, line } = u;
  const { pc, os, fleet } = g.data,
    m = pc.mounted,
    disk = g.os.volume(g)!,
    wm = g.os.windows;
  const p = appearance(disk.glass);
  const edit = (values: Partial<Glass>) => {
    const volume = g.os.volume(g)!;
    g.os.update(g, {
      ...volume,
      glass: { ...appearance(volume.glass), ...values },
    });
  };
  const { memory, disks } = hardware(pc),
    ai = primary(g.data);
  const drives = disks.map((slot) => {
    const item = part(m[slot])!,
      volume = os.volumes[item.id];
    const used =
      (volume ? balance.osGB : 0) +
      (slot === pc.boot.drive && ai ? generations[ai.gen].gb : 0);
    return {
      slot,
      name: item.name,
      used,
      total: "tb" in item ? item.tb * 1000 : 0,
      volume,
    };
  });
  const choose = (
    x: number,
    y: number,
    w: number,
    t: string,
    active: boolean,
    run: () => void,
  ) => button(x, y, w, 53, t, run, active ? accent : field, active ? on : fg);
  const bar = (x: number, y: number, w: number, n: number) => {
    box(x, y, w, 10, line);
    if (n > 0) box(x, y, Math.max(5, w * Math.min(1, n)), 10, accent);
  };
  const power = () => {
    button(
      300,
      533,
      255,
      58,
      "Khởi động lại",
      () => g.os.restart(g),
      accent,
      on,
    );
    button(572, 533, 188, 58, "Tắt máy", () => g.supply.start(g));
  };
  if (i === 0) {
    const id = fleet.activeId,
      unit = meter(g.data).units[id],
      rig = allocate(g.data).budgets[id],
      job = disk.lab?.job;
    const training = job && !job.paused && job.scores.length < epochs;
    const ram =
      (rig.active && ai ? generations[ai.program].ram : 0) +
      (training ? models[job.model].ram : 0);
    const temp = Math.round(fleet.byId[id].temperature ?? g.supply.temperature);
    const used = drives.reduce((n, d) => n + d.used, 0),
      total = drives.reduce((n, d) => n + d.total, 0);
    const rows: [string, string, number][] = [
      [
        "CPU   ·   " + part(m.cpu)?.name,
        Math.round((0.17 + 0.83 * unit.load) * 100) + " %",
        0.17 + 0.83 * unit.load,
      ],
      [
        "GPU   ·   " + part(m.gpu)?.name,
        Math.round((0.08 + 0.92 * unit.load) * 100) + " %",
        0.08 + 0.92 * unit.load,
      ],
      ["RAM cho tác vụ AI", ram + " / " + memory + " GB", ram / memory],
      ["Lưu trữ", used + " / " + total + " GB", used / total],
    ];
    rows.forEach(([t, v, n], k) => {
      const y = 222 + 68 * k;
      label(t, 300, y, 22, fg, true, "left", 391);
      label(v, 854, y, 21, accent, true, "right");
      bar(300, y + 22, 554, n);
    });
    box(886, 202, 258, 271, field, 18);
    label("Nhiệt độ CPU", 910, 234, 22, sub);
    label(temp + " °C", 910, 290, 46, fg, true);
    label(unit.wall + " W", 910, 353, 30, fg, true);
    label(Math.round(g.supply.rpm) + " RPM", 910, 399, 22, sub);
    label(
      rig.net.internet ? "Đã kết nối" : "Mất mạng",
      910,
      447,
      21,
      accent,
      true,
    );
    label(
      [rig.active ? "AI Core" : "", training ? "AI Lab" : ""]
        .filter(Boolean)
        .join(" + ") || "Đang nghỉ",
      1140,
      563,
      22,
      sub,
      true,
      "right",
    );
    power();
  } else if (i === 1) {
    const drive = drives[wm.drive] ?? drives[0];
    drives.forEach((d, k) =>
      choose(296, 214 + k * 71, 282, d.name, d === drive, () => (wm.drive = k)),
    );
    if (!drive) return;
    const { slot, total, used, volume } = drive;
    box(601, 214, 546, 370, field, 18);
    label(
      slot === pc.boot.drive ? "Ổ khởi động" : "Ổ dữ liệu",
      635,
      254,
      22,
      accent,
      true,
    );
    label(drive.name, 635, 307, 32, fg, true, "left", 455);
    label(
      (slot === "m2" ? "M.2" : slot.toUpperCase()) +
        "    ·    " +
        (total - used) +
        " GB trống / " +
        total +
        " GB",
      635,
      361,
      22,
      sub,
    );
    bar(635, 391, 472, used / total);
    label(
      volume
        ? "Aurora OS   ·   " + volume.percent + "%"
        : "Chưa cài hệ điều hành",
      635,
      451,
      23,
    );
    if (volume)
      label(
        "AI Lab   ·   " + (volume.lab?.history.length ?? 0) + " kết quả",
        635,
        498,
        22,
        sub,
      );
    if (slot === pc.boot.drive && ai)
      label(
        "AI Core   ·   " + generations[ai.gen].gb + " GB",
        635,
        544,
        22,
        sub,
      );
  } else if (i === 2) {
    const calc = g.os.calc;
    box(300, 201, 840, 76, field);
    label(calc.op ? calc.previous + " " + calc.op : "", 322, 239, 23, sub);
    label(calc.value, 1116, 239, 37, fg, true, "right", 495);
    [
      "C",
      "±",
      "⌫",
      "÷",
      "7",
      "8",
      "9",
      "×",
      "4",
      "5",
      "6",
      "−",
      "1",
      "2",
      "3",
      "+",
      "0",
      ".",
      "=",
    ].forEach((k, j) =>
      button(
        300 + (j % 4) * 212,
        289 + Math.floor(j / 4) * 62,
        j === 18 ? 416 : 204,
        54,
        k,
        () => calc.press(k),
        j === 18 ? accent : field,
        j === 18 ? on : j % 4 === 3 ? accent : fg,
      ),
    );
  } else if (i === 3) {
    ["Bình minh", "Cực quang", "Chạng vạng"].forEach((t, k) => {
      const x = 298 + k * 287,
        select = () => g.os.update(g, { ...g.os.volume(g)!, theme: k });
      box(x - 4, 244, 278, 158, k === disk.theme ? accent : line, 15);
      c.save();
      c.beginPath();
      c.roundRect(x, 248, 270, 150, 12);
      c.clip();
      c.drawImage(scenery(k), x, 248, 270, 150);
      c.restore();
      hit(x, 248, 270, 150, select);
      choose(x, 424, 270, t, k === disk.theme, select);
    });
    button(298, 529, 846, 54, "Giao diện và hiệu ứng kính", () => {
      wm.settings = 0;
      wm.open(6);
    });
  } else if (i === 4) {
    const tone = (v?: string) =>
      v === "#afc5e0"
        ? sub
        : v === "#75baff"
          ? accent
          : v === "#101318"
            ? on
            : v === "#ffc079" && u.light
              ? "#9b480b"
              : (v ?? fg);
    labWindow(g, c, {
      box: (x, y, w, h, col, r) =>
        box(x, y, w, h, ["#253241", "#263954"].includes(col) ? field : col, r),
      label: (t, x, y, s, col, b, a) => label(t, x, y, s, tone(col), b, a),
      button: (x, y, w, h, t, run, bg, col) => {
        const selected = bg === "#75baff" || bg === "#f2a444";
        button(
          x,
          y,
          w,
          h,
          t,
          run,
          selected ? accent : bg === "#963955" ? bg : field,
          selected ? on : bg === "#963955" ? "white" : tone(col),
        );
      },
    });
  } else if (i === 6) {
    const page = wm.settings;
    [
      "Giao diện",
      "Hiển thị",
      "Cá nhân hóa",
      "Hệ thống",
      "Lưu trữ",
      "Nguồn",
      "Âm thanh",
    ].forEach((t, k) =>
      choose(295, 202 + k * 59, 247, t, page === k, () => (wm.settings = k)),
    );
    const x = 580;
    if (page === 6) {
      const audio = g.audio,
        l = audio.levels;
      label("Âm thanh", x, 224, 28, fg, true);
      label(
        l.mute ? "Đã tắt âm" : "Đang phát",
        1120,
        224,
        19,
        l.mute ? sub : accent,
        true,
        "right",
      );
      (["master", "music", "sfx", "environment", "ui"] as const).forEach(
        (k, i) => {
          const y = 284 + 54 * i,
            v = l[k],
            pos = 778 + v * 2.54;
          label(
            ["Tổng", "Nhạc nền", "Hiệu ứng", "Môi trường", "Giao diện"][i],
            x,
            y,
            21,
            fg,
            true,
          );
          box(778, y - 4, 254, 8, line, 4);
          if (v) box(778, y - 4, v * 2.54, 8, accent, 4);
          box(pos - 11, y - 11, 22, 22, accent, 11);
          box(pos - 5, y - 5, 10, 10, on, 5);
          label(v + "%", 1120, y, 20, fg, true, "right");
          hit(
            778,
            y - 24,
            254,
            48,
            () => {},
            true,
            (f) => {
              const value = Math.round(f * 100);
              if (value === l[k]) return;
              audio.set({ [k]: value });
              audio.play("slider", undefined, 0.26, k === "master" ? "ui" : k);
            },
          );
        },
      );
      choose(x, 546, 166, l.mute ? "Bật âm" : "Tắt âm", l.mute, () => {
        audio.set({ mute: !l.mute });
        audio.play("toggle");
      });
      choose(
        758,
        546,
        176,
        l.spatial ? "3D · Bật" : "3D · Tắt",
        l.spatial,
        () => {
          audio.set({ spatial: !l.spatial });
          audio.play("toggle");
        },
      );
      choose(946, 546, 172, "Mặc định", false, () => {
        audio.set(defaults);
        audio.play("success");
      });
    } else if (page === 0) {
      ["Adaptive", "Light", "Dark"].forEach((t, k) =>
        choose(x + k * 191, 206, 181, t, p.mode === k, () => edit({ mode: k })),
      );
      (["opacity", "blur"] as const).forEach((key, k) => {
        const y = 319 + k * 88;
        label(k ? "Độ mờ nền" : "Độ đục kính", x, y, 22, fg, true);
        for (let j = 0; j < 5; j++) {
          const xx = 790 + j * 70;
          box(xx, y - 11, 58, 22, j <= p[key] ? accent : line, 7);
          hit(xx, y - 26, 64, 52, () => edit({ [key]: j }));
        }
      });
      label("Màu nhấn", x, 498, 22, fg, true);
      ["#3199fc", "#17ba92", "#9763ea", "#f4754c", "#e95296"].forEach(
        (v, k) => {
          const xx = 795 + k * 70;
          if (k === p.accent) box(xx - 5, 469, 58, 58, fg, 30);
          box(xx, 474, 48, 48, v, 24);
          hit(xx, 474, 48, 48, () => edit({ accent: k }));
        },
      );
      label(
        p.mode === 0
          ? "Tự chọn sáng hoặc tối theo hình nền."
          : "Chế độ cố định khi đổi hình nền.",
        x,
        564,
        20,
        sub,
      );
    } else if (page === 1) {
      label("Đồng hồ", x, 238, 26, fg, true);
      choose(x, 282, 258, "24 giờ", !p.clock12, () => edit({ clock12: false }));
      choose(x + 278, 282, 258, "12 giờ", p.clock12, () =>
        edit({ clock12: true }),
      );
      label("Chuyển động cửa sổ", x, 399, 26, fg, true);
      choose(x, 443, 258, "Bật", p.motion, () => edit({ motion: true }));
      choose(x + 278, 443, 258, "Tắt", !p.motion, () =>
        edit({ motion: false }),
      );
    } else {
      label(
        ["Hình nền", "Aurora OS 2.0", "Bộ nhớ trong", "Nguồn điện"][page - 2],
        x,
        260,
        34,
        fg,
        true,
      );
      label(
        [
          ["Bình minh", "Cực quang", "Chạng vạng"][disk.theme],
          fleet.byId[fleet.activeId].name + "   ·   " + memory + " GB RAM",
          drives.length + " ổ   ·   " + hardware(pc).tb + " TB",
          "Khởi động lại hoặc tắt PC này",
        ][page - 2],
        x,
        325,
        23,
        sub,
        false,
        "left",
        539,
      );
      if (page === 5) {
        button(x, 411, 254, 60, "Khởi động lại", () => g.os.restart(g));
        button(x + 270, 411, 230, 60, "Tắt máy", () => g.supply.start(g));
      } else
        button(
          x,
          415,
          503,
          59,
          ["Đổi hình nền", "Xem hiệu năng", "Duyệt ổ đĩa"][page - 2],
          () => wm.open([3, 0, 1][page - 2]),
          accent,
          on,
        );
    }
  }
}
