import type { Save } from "../Data/game";
import { stateOf, replace } from "../Fleet/model";
import {
  capacity,
  evaluate,
  models,
  epochs,
  emptyLab,
  start,
  type Run,
} from "../AI/training";
import { network, blocked } from "../Infrastructure/room";
export const kinds = [
  "Chatbot",
  "Computer Vision",
  "Voice AI",
  "Data Analysis",
  "Advanced AI",
];
export const projects = [
  ["Trợ lý đổi trả", "Phân loại câu hỏi đổi hàng từ điểm từ khóa."],
  ["Kiểm tra bao bì", "Phát hiện sai lệch qua hai đặc trưng biên ảnh."],
  ["Tổng đài thông minh", "Tìm đoạn có giọng nói theo năng lượng dải âm."],
  ["Dự báo bán hàng", "Phân loại xu hướng từ giá và lượng đơn."],
  ["Cảnh báo nhà máy", "Phát hiện sự cố từ tương tác hai cảm biến."],
  ["Hỗ trợ đặt vé", "Nhận diện ý định hủy vé qua từ khóa hội thoại."],
  ["Thị giác kho hàng", "Phân loại kiện móp theo biên ngang và dọc."],
  ["Lọc âm cuộc họp", "Phân biệt lời thoại và nhiễu nền trong cuộc họp."],
  ["Dòng tiền bán lẻ", "Dự báo chiều dòng tiền từ hai chỉ số bán lẻ."],
  ["Giám sát lưới điện", "Phân lớp tín hiệu ghép từ hai trạm đo."],
];
export const clients = [
  "Mộc Studio",
  "Vega Logistics",
  "Linh Audio",
  "An Phú",
  "Atlas Works",
  "Sao Mai",
  "Kite Labs",
  "Orion Việt",
];
export const levels = [
  "Beginner",
  "Growing Company",
  "Professional",
  "Enterprise",
  "Industry Leader",
];
export const tier = (rep: number) =>
  [5, 15, 35, 70].filter((n) => rep >= n).length;
export const states = {
  available: "Chờ nhận",
  accepted: "Đã nhận",
  running: "Đang train",
  ready: "Sẵn sàng",
  completed: "Đã giao",
  failed: "Thất bại",
  expired: "Hết hạn",
  declined: "Từ chối",
};
export type Deal = {
  id: number;
  customer: number;
  project: number;
  kind: number;
  source: "hub" | "mail";
  difficulty: number;
  min: number;
  accuracy: number;
  loss: number;
  price: number;
  rep: number;
  due: number;
  duration: number;
  status: keyof typeof states;
  rare: boolean;
  weights?: number[];
  pc?: string;
  drive?: string;
  model?: number;
  result?: {
    accuracy: number;
    loss: number;
    model: number;
    set: number;
    contract: number;
    epochs: number;
  };
  paid?: number;
  stars?: number;
  finished?: number;
  reminded?: boolean;
};
type Message = {
  id: number;
  deal: number;
  title: string;
  text: string;
  time: number;
  sent: boolean;
  read: boolean;
  archive: boolean;
};
export type Business = {
  serial: number;
  rep: number;
  nextMail: number;
  nextMarket: number;
  deals: Deal[];
  mail: Message[];
};
export const freshBusiness = (): Business => ({
  serial: 0,
  rep: 0,
  nextMail: 0,
  nextMarket: 0,
  deals: [],
  mail: [],
});
export function restoreBusiness(b?: Business) {
  if (
    !b ||
    !Array.isArray(b.deals) ||
    !Array.isArray(b.mail) ||
    ![b.rep, b.serial, b.nextMail, b.nextMarket].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
    return freshBusiness();
  const ids = new Set<number>();
  const deals = b.deals.filter((c) => {
    if (
      !c ||
      !Number.isSafeInteger(c.id) ||
      ids.has(c.id) ||
      !projects[c.project] ||
      !clients[c.customer] ||
      c.kind !== c.project % 5 ||
      !Object.hasOwn(states, c.status) ||
      ![c.price, c.rep, c.due, c.duration, c.min, c.accuracy, c.loss].every(
        Number.isFinite,
      )
    )
      return false;
    ids.add(c.id);
    return true;
  });
  return {
    ...b,
    deals,
    mail: b.mail.filter(
      (m) =>
        m &&
        ids.has(m.deal) &&
        typeof m.title === "string" &&
        typeof m.text === "string",
    ),
    serial: deals.reduce((n, c) => Math.max(n, c.id), b.serial),
  };
}
export const active = (c: Deal) =>
  ["running", "ready", "accepted"].includes(c.status);
export function task(d: Save, c: Deal) {
  const s = c.pc && stateOf(d, c.pc);
  const job = s && c.drive && s.os.volumes[c.drive]?.lab?.job;
  return job && job.contract === c.id ? job : undefined;
}
function letter(
  b: Business,
  c: Deal,
  time: number,
  title: string,
  text: string,
  sent = false,
) {
  b.mail.unshift({
    id: (b.mail[0]?.id ?? 0) + 1,
    deal: c.id,
    title,
    text,
    time,
    sent,
    read: sent,
    archive: false,
  });
}
export function terms(kind:number,difficulty:number,customer:number,source:Deal["source"],rare:boolean,t:number,variation:number) {
  const min = difficulty >= 3 ? 2 : difficulty >= 1 ? 1 : 0
  return {
    min,
    accuracy:
      kind === 1 && difficulty === 0 && customer === 7 && source === "mail"
        ? 0.94
        : [0.88, 0.86, 0.9, 0.91, 0.8][kind] + difficulty * 0.02,
    loss: [0.16, 0.23, 0.15, 0.09, 0.29][kind] - 0.016 * difficulty,
    price: Math.round(
      (160 + variation + kind * 35) *
        (1 + difficulty * 0.85 + t * 0.18) *
        (rare ? 2 : 1),
    ),
    rep: 3 + difficulty + (rare ? 3 : 0),
    duration: 30 + 15 * min + (kind === 4 ? 30 : 0),
  }
}
function offer(b: Business, now: number, source: Deal["source"]) {
  const t = tier(b.rep),
    random = (n: number) => Math.floor(Math.random() * n);
  const rare = source === "mail" && t >= 2 && random(6 - t) === 0;
  const difficulty = rare ? t : random(t + 1);

  const pool = difficulty >= 2 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3];
  const names = projects.map((_, i) => i).filter((i) => pool.includes(i % 5));
  const free = names.filter(
    (i) =>
      !b.deals.some(
        (c) => (active(c) || c.status === "available") && c.project === i,
      ),
  );
  const different = free.filter(
    (i) =>
      !b.deals.some(
        (c) =>
          c.source === source && c.status === "available" && c.kind === i % 5,
      ),
  );
  const options = different.length ? different : free.length ? free : names;
  const project = options[random(options.length)],
    kind = project % 5;
  let customer = random(clients.length);
  for (
    let k = 0;
    k < clients.length &&
    b.deals
      .slice(0, 15)
      .some((c) => c.customer === customer && c.project === project);
    k++
  )
    customer = (customer + 1) % clients.length;
  const c: Deal = {
    id: ++b.serial,
    project,
    kind,
    customer,
    source,
    rare,
    difficulty,
    ...terms(kind, difficulty, customer, source, rare, t, random(100)),
    due: now + (source === "hub" ? 24 : 36),
    status: "available",
  };
  b.deals.unshift(c);
  if (source === "mail")
    letter(
      b,
      c,
      now,
      rare ? "Dự án đặc biệt" : random(2) ? "Mời hợp tác" : "Yêu cầu mới",
      projects[project][1],
    );
}
function assignLab(d: Save, id: string, drive: string, job?: Run) {
  const s = stateOf(d, id)!,
    os = s.os,
    disk = os.volumes[drive],
    lab = disk.lab ?? emptyLab();
  return replace(d, id, {
    os: {
      ...os,
      volumes: {
        ...os.volumes,
        [drive]: {
          ...disk,
          lab: {
            ...lab,
            model: job?.model ?? lab.model,
            set: job?.set ?? 0,
            job,
          },
        },
      },
    },
  });
}
export function qualifies(c: Deal) {
  const r = c.result;
  if (
    !r ||
    !Array.isArray(c.weights) ||
    c.weights.length !== 4 * models[r.model]?.width + 1 ||
    !c.weights.every(Number.isFinite) ||
    r.set !== 3 + c.kind
  )
    return false;
  const checked = evaluate(c.weights, r.set);
  return (
    checked.accuracy === r.accuracy &&
    Math.abs(checked.loss - r.loss) < 1e-10 &&
    r.contract === c.id &&
    r.model === c.model &&
    r.model >= c.min &&
    r.epochs === epochs &&
    r.accuracy >= c.accuracy &&
    r.loss <= c.loss
  );
}
export function reconcile(d: Save): Save {
  const now = d.minutes,
    old = d.business;
  const changed = old.deals
    .filter((c) => active(c) || c.status === "available")
    .filter((c) => {
      const job = task(d, c);
      return (
        now >= c.due ||
        (active(c) && !c.reminded && c.due - now <= 5) ||
        (c.status === "running" && (!job || job.scores.length === epochs))
      );
    });
  if (!changed.length && now < old.nextMarket && now < old.nextMail) return d;
  const b = { ...old, mail: [...old.mail], deals: [...old.deals] };
  for (const prior of changed) {
    const c = { ...prior },
      job = task(d, c);
    b.deals[b.deals.indexOf(prior)] = c;
    if (now >= c.due) {
      delete c.weights;
      c.status = active(c) ? "failed" : "expired";
      if (c.status === "failed")
        letter(
          b,
          c,
          now,
          "Trễ hạn",
          "Đã đóng hợp đồng. Không có khoản thanh toán.",
        );
    } else {
      if (!c.reminded && c.due - now <= 5) {
        letter(
          b,
          c,
          now,
          "Sắp đến hạn",
          "Còn tối đa 5 phút trong game để bàn giao.",
        );
        c.reminded = true;
      }
      if (c.status !== "running" || (job && job.scores.length < epochs))
        continue;
      if (job) c.weights = job.weights;
      if (job)
        c.result = {
          ...job.scores.at(-1)!,
          epochs: job.scores.length,
          contract: job.contract!,
          model: job.model,
          set: job.set,
        };
      c.status = job && qualifies(c) ? "ready" : "accepted";
      letter(
        b,
        c,
        now,
        job ? "Kết quả AI Lab" : "Đã dừng",
        c.status === "ready"
          ? "Đủ điều kiện. Mở Contract Hub để bàn giao."
          : "Hãy chọn lại máy hoặc mô hình và huấn luyện lại.",
      );
    }
    if (job) d = assignLab(d, c.pc!, c.drive!);
  }
  const t = tier(b.rep);
  if (now >= b.nextMarket) {
    const count = b.deals.filter(
      (c) => c.status === "available" && c.source === "hub",
    ).length;
    for (let i = count; i < 4 + t; i++) offer(b, now, "hub");
    b.nextMarket = now + 8;
  }
  if (now >= b.nextMail) {
    offer(b, now, "mail");
    b.nextMail = now + 24 - 3 * t + Math.floor(Math.random() * 8);
  }
  // Discard stale marketplace listings only. Keep the inbox, decisions and receipts.
  b.deals = b.deals.filter(
    (c) => c.status !== "expired" || c.source === "mail" || c.due > now - 24,
  );
  return { ...d, business: b };
}
export function problem(d: Save, id: string, model: number, c: Deal) {
  const s = stateOf(d, id);
  if (!s) return "Chọn PC";
  if (d.business.deals.some((x) => x.status === "running" && x.pc === id))
    return "PC đã được phân công";
  const { pc, os } = s,
    key = pc.boot.drive && pc.mounted[pc.boot.drive],
    disk = key && os.volumes[key];
  if (
    !disk ||
    disk.percent !== 100 ||
    pc.boot.stage !== "ready" ||
    !pc.boot.psu
  )
    return "PC chưa vào Aurora OS";
  if (disk.lab?.job) return "AI Lab đang bận · đóng lượt cũ";
  if (!Number.isInteger(model) || model < c.min || model > 2)
    return "Cần mô hình cao hơn";
  return (
    blocked(d.rooms.garage, id) ||
    (!network(d.rooms.garage, 0, id).internet ? "Kiểm tra mạng" : "") ||
    capacity(pc, model, c.kind + 3).error
  );
}
export function act(
  input: Save,
  id: number,
  action: "accept" | "decline" | "train" | "deliver",
  pc = "",
  model = 0,
): Save {
  let d = reconcile(input);
  const old = d.business.deals.find((c) => c.id === id);
  if (!old || !network(d.rooms.garage, 0, d.fleet.activeId).internet) return d;
  const c = { ...old },
    now = d.minutes,
    b = {
      ...d.business,
      mail: [...d.business.mail],
      deals: d.business.deals.map((x) => (x === old ? c : x)),
    };
  if (action === "accept" || action === "decline") {
    if (c.status !== "available") return d;
    c.status = action === "accept" ? "accepted" : "declined";
    if (action === "accept") c.due = now + c.duration;
    letter(
      b,
      c,
      now,
      states[c.status],
      action === "accept"
        ? "Tôi xác nhận nhận dự án."
        : "Cảm ơn bạn. Tôi xin phép từ chối dự án này.",
      true,
    );
  } else if (action === "train") {
    if (c.status !== "accepted" || problem(d, pc, model, c)) return d;
    const s = stateOf(d, pc)!,
      drive = s.pc.mounted[s.pc.boot.drive!]!;
    const job = start(s.pc, { ...emptyLab(), model, set: c.kind + 3 }).job;
    if (!job) return d;
    Object.assign(c, {
      status: "running",
      pc,
      drive,
      model,
      weights: undefined,
      result: undefined,
    });
    d = assignLab(d, pc, drive, { ...job, contract: id });
  } else {
    if (
      c.status !== "ready" ||
      !qualifies(c) ||
      c.paid !== undefined ||
      now >= c.due
    )
      return d;
    delete c.weights;
    c.finished = now;
    c.status = "completed";
    c.stars =
      3 +
      Number(c.result!.accuracy >= c.accuracy + 0.035) +
      Number(c.due - now >= c.duration / 2);
    c.paid = Math.round(c.price * (1 + 0.05 * (c.stars - 3)));
    b.rep += c.rep + c.stars - 3;
    d = { ...d, cash: (Math.round(d.cash * 100) + 100 * c.paid) / 100 };
    letter(b, c, now, "Bàn giao", "Đã gửi mô hình và kết quả kiểm định.", true);
    letter(
      b,
      c,
      now,
      "Đánh giá " + c.stars + "/5",
      "Đã thanh toán $" +
        c.paid +
        " · +" +
        (c.rep + c.stars - 3) +
        " uy tín. " +
        (c.stars === 5
          ? "Vượt chuẩn và đúng hẹn!"
          : "Cảm ơn bạn đã hoàn thành."),
    );
  }
  return { ...d, business: b };
}
