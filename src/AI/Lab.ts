import { allocate } from "../Companion/compute";
import type { Game } from "../Core/Game";
import {
  capacity,
  models,
  sets,
  start,
  emptyLab,
  epochs,
  validation,
  predict,
  type Lab,
} from "./training";
type Tools = {
  box: (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r?: number,
  ) => void;
  label: (
    value: string,
    x: number,
    y: number,
    size?: number,
    color?: string,
    bold?: boolean,
    align?: CanvasTextAlign,
  ) => void;
  button: (
    x: number,
    y: number,
    w: number,
    h: number,
    name: string,
    run: () => void,
    bg?: string,
    color?: string,
  ) => void;
};
const mint = "#75baff",
  ink = "#101318",
  muted = "#afc5e0",
  gold = "#ffc079",
  blue = "#f2a444";
const pct = (n: number) => (n * 100).toFixed(1) + "%";
export function labWindow(
  g: Game,
  c: CanvasRenderingContext2D,
  { box, label, button }: Tools,
) {
  const os = g.os,
    lab = os.volume(g)?.lab ?? emptyLab();
  const { job, model, set, history } = lab;
  const pc = g.data.pc,
    cap = capacity(pc, model, set);
  const save = (next: Lab) => os.saveLab(g, next);
  const step = job?.scores.length ?? 0,
    done = step === epochs;
  const factor =
    job?.contract && !job.paused
      ? allocate(g.data).budgets[g.data.fleet.activeId].contractFactor
      : 1;
  const eta = Math.ceil(((epochs - step) * cap.seconds) / (factor || 1));
  const spec =
    cap.card + "  ·  " + cap.vram + " GB VRAM  ·  " + cap.memory + " GB RAM";
  label(
    job?.contract ? "Hợp đồng #" + job.contract : "Phân loại điểm",
    432,
    145,
    23,
    muted,
  );
  button(
    720,
    117,
    210,
    51,
    os.labPage === "history" ? "Quay lại" : "Lịch sử  ·  " + history.length,
    () => {
      os.labPage = os.labPage === "history" ? "job" : "history";
    },
  );
  if (os.labPage === "history") {
    label("5 lần hoàn thành gần nhất", 300, 231, 25, mint, true);
    if (!history.length)
      label(
        "Chưa có kết quả. Hãy huấn luyện mô hình đầu tiên.",
        300,
        335,
        26,
        muted,
      );
    history.forEach((r, i) => {
      const y = 264 + i * 67,
        score = r.scores.at(-1)!;
      box(296, y, 850, 57, "#253241", 12);
      label(models[r.model].name, 318, y + 29, 24, undefined, true);
      label(sets[r.set].name, 522, y + 29, 24, muted);
      label("Loss " + score.loss.toFixed(3), 778, y + 29, 23, muted);
      label(pct(score.accuracy), 1123, y + 29, 24, mint, true, "right");
    });
    return;
  }
  if (!job) {
    label("MÔ HÌNH", 300, 222, 22, mint, true);
    label(spec, 1142, 222, 22, muted, false, "right");
    models.forEach((m, i) => {
      const x = 296 + i * 288;
      button(
        x,
        250,
        273,
        59,
        m.name,
        () => save({ ...lab, model: i }),
        model === i ? mint : "#233c58",
        model === i ? ink : undefined,
      );
      c.save();
      c.strokeStyle = model === i ? ink : mint;
      c.lineWidth = 2;
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 2; k++) {
          c.beginPath();
          c.moveTo(x + 20, 270 + k * 18);
          c.lineTo(x + 35, 264 + j * 15);
          c.stroke();
        }
      for (let j = 0; j < 3; j++)
        box(x + 31, 260 + j * 15, 8, 8, model === i ? ink : mint);
      for (let j = 0; j < 2; j++)
        box(x + 16, 266 + j * 18, 8, 8, model === i ? ink : mint);
      c.restore();
      label(
        m.width + " nơ-ron  ·  " + m.vram + " GB VRAM",
        x + 137,
        334,
        20,
        muted,
        false,
        "center",
      );
    });
    label("DỮ LIỆU", 300, 389, 22, mint, true);
    label(
      epochs + " vòng  ·  128 mẫu kiểm tra riêng",
      1142,
      389,
      22,
      muted,
      false,
      "right",
    );
    sets.slice(0, 3).forEach((d, i) => {
      const x = 296 + i * 288;
      button(
        x,
        416,
        273,
        59,
        d.name,
        () => save({ ...lab, set: i }),
        set === i ? blue : "#233c58",
        set === i ? ink : undefined,
      );
      // Plot a thumbnail of the same validation distribution as the running job.
      box(x + 7, 423, 48, 45, "#101c2d", 7);
      for (const p of validation[i]) {
        c.fillStyle = p.label ? blue : mint;
        c.fillRect(x + 30 + p.x * 15, 444 + p.y * 15, 2.6, 2.6);
      }
      label(d.size + " mẫu", x + 137, 500, 21, muted, false, "center");
    });
    label(
      cap.error ||
        Math.round(cap.rate) + " mẫu/giây   ·   Dự kiến " + eta + " giây",
      300,
      565,
      25,
      cap.error ? gold : muted,
    );
    if (cap.error) {
      box(835, 534, 310, 62, "#263954");
      label("Thiếu bộ nhớ", 990, 565, 24, gold, true, "center");
    } else
      button(
        835,
        534,
        310,
        62,
        "Huấn luyện",
        () => save(start(pc, lab)),
        mint,
        ink,
      );
    return;
  }
  if (os.labPage === "confirm") {
    label("Hủy lần huấn luyện này?", 720, 290, 35, undefined, true, "center");
    label(
      "Tiến trình hiện tại sẽ bị xóa. Kết quả cũ vẫn được giữ.",
      720,
      358,
      25,
      muted,
      false,
      "center",
    );
    button(412, 446, 290, 64, "Quay lại", () => {
      os.labPage = "job";
    });
    button(
      732,
      446,
      290,
      64,
      "Xác nhận hủy",
      () => save({ ...lab, job: undefined }),
      "#963955",
    );
    return;
  }
  const score = job.scores.at(-1);
  label(
    models[model].name + "   /   " + sets[set].name,
    296,
    227,
    29,
    undefined,
    true,
  );
  label(
    done
      ? "Hoàn thành"
      : cap.error ||
          (job.paused
            ? "Tạm dừng"
            : !factor
              ? "Kiểm tra kết nối mạng"
              : "Còn khoảng " + eta + " giây"),
    1143,
    227,
    24,
    done ? mint : gold,
    true,
    "right",
  );
  const unit = 848 / epochs;
  for (let i = 0; i < epochs; i++)
    box(296 + i * unit, 264, unit - 4, 15, i < step ? mint : "#324760", 3);
  label(
    "Vòng " +
      step +
      " / " +
      epochs +
      "   ·   " +
      Math.floor((step * 100) / epochs) +
      "%",
    296,
    313,
    25,
    mint,
    true,
  );
  label("Chính xác " + (score ? pct(score.accuracy) : "—"), 626, 313, 24);
  label(
    "Loss " + (score ? score.loss.toFixed(3) : "—"),
    1144,
    313,
    24,
    blue,
    true,
    "right",
  );
  box(296, 335, 848, 4, "#344051");
  if (step > 0) box(296, 335, (848 * step) / epochs, 4, mint);
  // Decision regions and actual labels on the validation set.
  const w = job.weights;
  for (let i = 0; i < 40; i++)
    for (let j = 0; j < 24; j++) {
      c.fillStyle =
        predict(w, (i - 19.5) / 15, (j - 11.5) / 11) > 0.5
          ? "#384777"
          : "#164344";
      c.fillRect(296 + i * 7, 345 + j * 7, 7, 7);
    }
  for (const p of validation[set]) {
    c.fillStyle = p.label ? blue : mint;
    c.beginPath();
    c.arc(436 + p.x * 105, 429 + p.y * 77, 3.5, 0, 7);
    c.fill();
  }
  box(595, 345, 549, 168, "#09172a");
  label("Sai số trên tập kiểm tra", 618, 374, 21, "#b3caec");
  const max = Math.max(0.1, ...job.scores.map((s) => s.loss));
  for (let i = 0; i < 3; i++) box(618, 403 + 44 * i, 501, 1, "#26415c");
  c.beginPath();
  c.strokeStyle = blue;
  c.lineWidth = 4;
  job.scores.forEach((s, i) =>
    c.lineTo(618 + (i * 501) / (epochs - 1), 492 - (88 * s.loss) / max),
  );
  c.stroke();
  if (step > 1) {
    c.lineTo(618 + ((step - 1) * 501) / (epochs - 1), 493);
    c.lineTo(618, 493);
    c.closePath();
    const shade = c.createLinearGradient(0, 400, 0, 493);
    shade.addColorStop(0, "#e99a3599");
    shade.addColorStop(1, "#e99a3500");
    c.fillStyle = shade;
    c.fill();
  }
  if (score) {
    const x = 618 + ((step - 1) * 501) / (epochs - 1);
    c.lineTo(x, 492);
    c.lineTo(618, 492);
    c.closePath();
    const fill = c.createLinearGradient(0, 402, 0, 492);
    fill.addColorStop(0, "#ffaf4855");
    fill.addColorStop(1, "#ffaf4800");
    c.fillStyle = fill;
    c.fill();
    box(x - 5, 487 - (88 * score.loss) / max, 10, 10, blue, 5);
  }
  if (done)
    button(
      875,
      535,
      269,
      60,
      "Lượt mới",
      () => save({ ...lab, job: undefined }),
      mint,
      ink,
    );
  else {
    button(926, 535, 218, 60, "Hủy lượt", () => {
      save({ ...lab, job: { ...job, paused: true } });
      os.labPage = "confirm";
    });
    if (!cap.error)
      button(
        677,
        535,
        235,
        60,
        job.paused ? "Tiếp tục" : "Tạm dừng",
        () => save({ ...lab, job: { ...job, paused: !job.paused } }),
        mint,
        ink,
      );
  }
  label(
    done
      ? "Đã lưu kết quả và trọng số"
      : cap.card + "  ·  " + Math.round(cap.rate * factor) + " mẫu/giây",
    296,
    566,
    23,
    muted,
  );
}
