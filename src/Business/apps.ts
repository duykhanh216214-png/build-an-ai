import type { Game } from "../Core/Game";
import type { Surface } from "../OS/glass";
import {
  act,
  active,
  task,
  clients,
  projects,
  kinds,
  states,
  tier,
  levels,
  problem,
  type Deal,
} from "./contracts";
import { desks, stateOf } from "../Fleet/model";
import { allocate } from "../Companion/compute";
import { network } from "../Infrastructure/room";
import { models, epochs, capacity } from "../AI/training";
import { settle } from "../Companion/manager";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
const name = (c: Deal) => projects[c.project][0];
const pct = (v: number) => (v * 100).toFixed(1) + "%";
const difficulty = ["Dễ", "Vừa", "Khó", "Chuyên sâu", "Đặc biệt"];
export function businessApp(i: number, g: Game, u: Surface) {
  const { label, box, hit, field, fg, accent, on, line, sub, glyph } = u;
  const wm = g.os.windows,
    s = wm.business,
    d = g.data,
    b = d.business,
    idx = i - 7,
    now = d.minutes;
  const online = network(d.rooms.garage, 0, d.fleet.activeId).internet;
  const txt = (
    t: string,
    x: number,
    y: number,
    w: number,
    size = 19,
    color = fg,
    bold = false,
  ) => label(t, x, y, size, color, bold, "left", w);
  const btn = (
    x: number,
    y: number,
    w: number,
    t: string,
    run: () => void,
    selected = false,
    h = 42,
  ) => {
    box(x, y, w, h, selected ? accent : field, 11);
    label(
      t,
      x + w / 2,
      y + h / 2,
      18,
      selected ? on : fg,
      true,
      "center",
      w - 12,
    );
    hit(x, y, w, h, run);
  };
  const detail = (c: Deal) => {
    s.detail = c.id;
    s.pc = d.fleet.activeId;
    s.model = c.min;
  };
  const action = (c: Deal, a: Parameters<typeof act>[2]) => {
    const confirm=()=>{
    if (a === "train") {
      const os = g.terminals.at(s.pc).os;
      os.work = 0;
      os.labPage = "job";
      os.revision++;
    }
    if (a === "deliver")
      g.notify(
        "Đã bàn giao · +$" +
          g.data.business.deals.find((x) => x.id === c.id)?.paid,
      );
    if (a === "decline") {
      s.detail = 0;
      return;
    }
    if (a === "accept") {
      detail(c);
      s.hub = 1;
      s.page[1] = 0;
      s.search[1] = "";
      wm.open(8);
    }
    g.os.revision++
    }
    if(g.online){
     void g.submit({kind:"contract",action:a,id:c.id,pc:s.pc,model:s.model},confirm)
     return
    }
    const next = act(g.data, c.id, a, s.pc, s.model);
    if (next === g.data) return;
    g.data = settle(next, Date.now());
    confirm()
  };
  const query = norm(s.search[idx].trim());
  function search(x: number, w: number) {
    box(x, 198, w, 43, field);
    glyph(14, x + 24, 220, 22, sub);
    txt(
      s.search[idx] + (s.focus === idx ? "│" : "") || "Tìm kiếm",
      x + 46,
      220,
      w - 80,
      18,
      sub,
    );
    hit(x, 198, w, 43, () => (s.focus = idx));
    if (s.search[idx]) {
      glyph(12, x + w - 21, 219, 19);
      hit(x + w - 40, 198, 40, 43, () => {
        s.search[idx] = "";
        s.page[idx] = 0;
      });
    }
  }
  function page(total: number, n: number, x: number, y: number) {
    const last = Math.max(0, Math.ceil(total / n) - 1),
      p = Math.min(last, s.page[idx]);
    label(p + 1 + " / " + (last + 1), x + 95, y + 18, 17, sub, true, "center");
    if (p) btn(x, y, 53, "‹", () => (s.page[idx] = p - 1), false, 36);
    if (p < last)
      btn(x + 137, y, 53, "›", () => (s.page[idx] = p + 1), false, 36);
    return p * n;
  }
  const left = (c: Deal) => Math.max(0, c.due - now) + " phút";
  const stamp = (n: number) =>
    "N" +
    (1 + Math.floor(n / 1440)) +
    "  " +
    String(Math.floor(n / 60) % 24).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0");
  const find = (id: number) => b.deals.find((c) => c.id === id)!;
  const matches = (c: Deal, t = "") =>
    norm(
      [name(c), clients[c.customer], kinds[c.kind], t, "#" + c.id].join(" "),
    ).includes(query);
  const terms = (c: Deal) =>
    "Đúng ≥ " +
    pct(c.accuracy) +
    "   ·   Loss ≤ " +
    c.loss.toFixed(3) +
    "   ·   " +
    epochs +
    " vòng";
  const price = (c: Deal) => "$" + (c.paid ?? c.price);
  txt(
    levels[tier(b.rep)] + "   /   " + b.rep + " uy tín",
    637,
    141,
    345,
    20,
    accent,
    true,
  );
  if (i === 7) {
    const mail = b.mail.filter(
      (m) =>
        (s.folder === 2
          ? m.archive
          : !m.archive && m.sent === (s.folder === 1)) &&
        matches(find(m.deal), m.title + " " + m.text),
    );
    ["Hộp thư", "Đã gửi", "Lưu trữ"].forEach((t, j) =>
      btn(
        290 + 123 * j,
        198,
        116,
        t,
        () => {
          s.folder = j;
          s.page[0] = s.mail = 0;
        },
        s.folder === j,
      ),
    );
    search(684, 465);
    const offset = page(mail.length, 4, 364, 566);
    if (!mail.length) txt("Không có thư phù hợp", 298, 295, 355);
    const update = (id: number, archive = false) => {
      if(g.online){void g.submit({kind:"mail",id,archive});return}
      const old = g.data.business;
      g.data = {
        ...g.data,
        business: {
          ...old,
          mail: old.mail.map((m) =>
            m.id === id
              ? { ...m, read: true, archive: archive ? !m.archive : m.archive }
              : m,
          ),
        },
      };
    };
    mail.slice(offset, offset + 4).forEach((m, k) => {
      const y = 255 + k * 77,
        c = find(m.deal);
      if (s.mail === m.id) box(290, y, 352, 70, field);
      box(310, y + 13, 42, 42, s.mail === m.id ? accent : line, 21);
      label(
        clients[c.customer][0],
        331,
        y + 34,
        20,
        s.mail === m.id ? on : fg,
        true,
        "center",
      );
      if (!m.read) box(296, y + 15, 10, 10, accent);
      txt(
        (m.sent ? "Tới " : "") + clients[c.customer],
        364,
        y + 21,
        155,
        18,
        fg,
        !m.read,
      );
      txt(stamp(m.time), 527, y + 21, 110, 15, sub);
      txt(
        m.title + " · " + name(c),
        364,
        y + 49,
        266,
        17,
        m.read ? sub : accent,
        !m.read,
      );
      hit(290, y, 352, 70, () => {
        s.mail = m.id;
        update(m.id);
      });
    });
    box(656, 258, 2, 330, line);
    const m = mail.slice(offset, offset + 4).find((m) => m.id === s.mail);
    if (!m) {
      glyph(16, 905, 382, 55, sub);
      txt("Chọn thư để đọc", 821, 446, 232, 20, sub);
      return;
    }
    const c = find(m.deal);
    txt(m.title + "   /   #" + c.id, 682, 282, 304, 19, accent, true);
    btn(1002, 259, 145, m.archive ? "Khôi phục" : "Lưu trữ", () => {
      update(m.id, true);
      s.mail = 0;
    });
    txt(name(c), 682, 333, 463, 28, fg, true);
    txt(
      clients[c.customer] + "   ·   " + kinds[c.kind],
      682,
      373,
      465,
      20,
      sub,
    );
    txt(m.text, 682, 421, 463, 19);
    txt(terms(c), 682, 459, 463, 18, sub);
    txt(
      price(c) +
        "   ·   " +
        (c.status === "available"
          ? "Phản hồi trong " + left(c) + "   /   Làm " + c.duration + " phút"
          : states[c.status]),
      682,
      500,
      462,
      19,
      accent,
      true,
    );
    if (c.status === "available" && online) {
      btn(
        682,
        541,
        210,
        "Nhận hợp đồng",
        () => {
          update(m.id);
          action(c, "accept");
        },
        true,
        49,
      );
      btn(906, 541, 149, "Từ chối", () => action(c, "decline"), false, 49);
    } else
      btn(
        682,
        541,
        286,
        online ? "Mở Contract Hub  →" : "Xem chi tiết · Ngoại tuyến",
        () => {
          detail(c);
          wm.open(8);
        },
        true,
        49,
      );
    return;
  }
  const c = find(s.detail);
  if (c) {
    btn(290, 198, 124, "‹  Trở lại", () => (s.detail = 0));
    txt(
      clients[c.customer] + "   /   #" + c.id + "   /   " + states[c.status],
      440,
      220,
      474,
      20,
      sub,
      true,
    );
    label(price(c), 1144, 220, 27, accent, true, "right");
    txt(name(c), 290, 280, 474, 29, fg, true);
    txt(
      kinds[c.kind] + "   ·   " + difficulty[c.difficulty],
      290,
      321,
      433,
      20,
      accent,
      true,
    );
    txt(projects[c.project][1], 290, 362, 447, 19);
    txt(terms(c), 290, 403, 446, 18, fg, true);
    const min = models[c.min];
    txt(
      "Tối thiểu " +
        min.name +
        "   /   " +
        min.vram +
        " GB VRAM   /   " +
        min.ram +
        " GB RAM",
      290,
      442,
      445,
      18,
      sub,
    );
    txt(
      "Thưởng +" + c.rep + " uy tín   ·   Tối đa +10% và +2 uy tín",
      290,
      483,
      443,
      18,
      sub,
    );
    txt(
      "+5% mỗi mục: giao trước nửa hạn, vượt 3,5 điểm %.",
      290,
      514,
      445,
      17,
      sub,
    );
    txt(
      c.status === "available"
        ? "Phản hồi " + left(c) + "   ·   Làm " + c.duration + " phút"
        : "Hạn " + stamp(c.due) + (active(c) ? "   ·   Còn " + left(c) : ""),
      290,
      564,
      446,
      20,
      fg,
      true,
    );
    box(758, 258, 391, 338, field, 19);
    const info = (t: string, y: number, color = fg, size = 20) =>
      txt(t, 782, y, 342, size, color, true);
    if (c.status === "available") {
      info("Yêu cầu dự án", 298);
      info("Dữ liệu khách hàng · 128 mẫu kiểm định", 344, sub, 17);
      info(
        c.kind === 1 && c.accuracy >= 0.94
          ? "Nên chọn MLP Plus để đạt chuẩn."
          : "Chọn máy và mô hình sau khi nhận.",
        381,
        sub,
        18,
      );
      if (!online) {
        info("Kiểm tra kết nối Internet", 480);
        return;
      }
      btn(782, 446, 342, "Nhận hợp đồng", () => action(c, "accept"), true, 55);
      btn(782, 516, 342, "Từ chối", () => action(c, "decline"), false, 54);
    } else if (c.status === "accepted") {
      const pcs = desks(d),
        pc = pcs.find((x) => x.id === s.pc) ?? pcs[0];
      const err = problem(d, pc.id, s.model, c);
      info(
        c.result
          ? "Chưa đạt · " +
              pct(c.result.accuracy) +
              " / " +
              c.result.loss.toFixed(3)
          : "Phân công",
        288,
      );
      const pick = (y: number, t: string, fn: (n: number) => void) => {
        btn(780, y, 48, "‹", () => fn(-1));
        label(t, 952, y + 21, 20, fg, true, "center", 221);
        btn(1077, y, 48, "›", () => fn(1));
      };
      if (pcs.length > 1)
        pick(
          316,
          pc.name,
          (n) =>
            (s.pc = pcs[(pcs.indexOf(pc) + n + pcs.length) % pcs.length].id),
        );
      else info(pc.name, 337);
      if (c.min < 2)
        pick(
          370,
          models[s.model].name,
          (n) =>
            (s.model =
              c.min + ((s.model - c.min + n + 3 - c.min) % (3 - c.min))),
        );
      else info(models[c.min].name, 391);
      info("AI Core trên máy này sẽ tạm nghỉ.", 441, sub, 17);
      info(!online ? "Mất Internet" : err || "Máy sẵn sàng", 482, accent, 18);
      if (!err && online)
        btn(
          782,
          520,
          344,
          "Bắt đầu huấn luyện",
          () => action(c, "train"),
          true,
          54,
        );
    } else {
      info(
        c.pc
          ? (d.fleet.byId[c.pc]?.name ?? c.pc) +
              "   /   " +
              models[c.model!].name
          : states[c.status],
        299,
      );
      const j = task(d, c),
        r = c.result ?? j?.scores.at(-1);
      if (r) {
        info("Độ chính xác     " + pct(r.accuracy), 349);
        info("Loss                   " + r.loss.toFixed(4), 389);
      }
      if (j) {
        const n = j.scores.length,
          rig = allocate(d).budgets[c.pc!];
        box(782, 425, 340, 10, line);
        if (n) box(782, 425, (340 * n) / epochs, 10, accent);
        const machine = stateOf(d, c.pc!)!,
          reason = capacity(machine.pc, j.model, j.set).error;
        info(
          n +
            "/" +
            epochs +
            " vòng   ·   " +
            (j.paused
              ? "Tạm dừng"
              : reason ||
                (!rig.contractFactor ? "Kiểm tra nguồn / mạng" : "Đang chạy")),
          474,
          sub,
          18,
        );
        if (c.pc === d.fleet.activeId)
          btn(782, 520, 343, "Mở AI Lab", () => wm.open(4), true, 54);
        else info("Mở AI Lab trên PC được giao", 548, sub, 17);
      } else if (c.status === "ready") {
        info(online ? "Đã đạt yêu cầu" : "Kiểm tra Internet", 459, accent);
        if (online)
          btn(782, 520, 343, "Bàn giao", () => action(c, "deliver"), true, 54);
      } else if (c.stars) {
        info(
          "Đánh giá " +
            c.stars +
            "/5   ·   +" +
            (c.rep + c.stars - 3) +
            " uy tín",
          462,
          accent,
        );
        info("Đã giao " + stamp(c.finished!), 526, sub);
      }
    }
    return;
  }
  const counts = b.deals.filter(active).length;
  ["Sàn dự án", "Công việc · " + counts, "Lịch sử"].forEach((t, k) =>
    btn(
      290 + 153 * k,
      198,
      145,
      t,
      () => {
        s.hub = k;
        s.page[1] = 0;
        s.search[1] = "";
      },
      s.hub === k,
    ),
  );
  search(763, 386);
  const f = s.filters;
  const board = s.hub === 0;
  if (board) {
    const choices = [
      ["Loại AI", ...kinds],
      ["Độ khó", ...difficulty],
      ["Giá", "≥ $250", "≥ $500", "≥ $1000"],
      ["Hạn", "≤ 30 phút", "≤ 45 phút", "≤ 60 phút"],
      ["VRAM", "≤ 4 GB", "≤ 8 GB", "≤ 12 GB"],
      ["Mới nhất", "Giá cao", "Sắp hết hạn"],
    ];
    choices.forEach((items, k) =>
      btn(
        290 + k * 144,
        252,
        137,
        items[f[k]] + " ›",
        () => {
          f[k] = (f[k] + 1) % items.length;
          s.page[1] = 0;
        },
        !!f[k],
        37,
      ),
    );
  }
  const list = b.deals.filter(
    (x) =>
      matches(x) &&
      (board
        ? x.status === "available" &&
          x.source === "hub" &&
          (!f[0] || x.kind === f[0] - 1) &&
          (!f[1] || x.difficulty === f[1] - 1) &&
          x.price >= [0, 250, 500, 1000][f[2]] &&
          (!f[3] || x.duration <= 15 + 15 * f[3]) &&
          (!f[4] || x.min < f[4])
        : s.hub === 1
          ? active(x)
          : !active(x) && x.status !== "available"),
  );
  if (board && f[5])
    list.sort((a, b) => (f[5] === 1 ? b.price - a.price : a.due - b.due));
  const off = page(list.length, 4, 958, 572);
  txt(
    !online
      ? "Ngoại tuyến"
      : board
        ? "Cập nhật sau " +
          (b.nextMarket - now) +
          " phút   ·   " +
          list.length +
          " dự án"
        : "Thời gian tính theo đồng hồ trong game",
    292,
    589,
    593,
    17,
    sub,
  );
  if (!list.length)
    txt(
      board
        ? "Không có dự án phù hợp. Thử đổi bộ lọc."
        : "Chưa có hợp đồng trong mục này.",
      315,
      398,
      760,
      22,
      sub,
    );
  list.slice(off, off + 4).forEach((x, k) => {
    const a = 290 + 434 * (k % 2),
      y = (board ? 301 : 260) + 133 * Math.floor(k / 2);
    box(a, y, 423, 123, field, 16);
    txt(name(x), a + 16, y + 24, 285, 20, fg, true);
    box(a + 310, y + 7, 101, 32, line, 12);
    label(price(x), a + 397, y + 24, 21, accent, true, "right");
    txt(
      clients[x.customer] +
        "   /   " +
        kinds[x.kind] +
        "   /   " +
        difficulty[x.difficulty],
      a + 16,
      y + 56,
      390,
      17,
      sub,
    );
    const j = task(d, x);
    txt(
      board
        ? "≥ " +
            pct(x.accuracy) +
            "  ·  " +
            x.duration +
            " phút  ·  " +
            models[x.min].vram +
            " GB VRAM"
        : states[x.status] +
            (x.pc ? " · " + (d.fleet.byId[x.pc]?.name ?? x.pc) : "") +
            (j
              ? " · " + Math.floor((j.scores.length * 100) / epochs) + "%"
              : "") +
            (active(x) ? " · " + left(x) : ""),
      a + 16,
      y + 94,
      270,
      17,
      fg,
      true,
    );
    btn(a + 301, y + 75, 108, "Chi tiết", () => detail(x), false, 37);
  });
}
