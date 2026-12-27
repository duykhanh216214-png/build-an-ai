import { attached, cold, rewire, type Boot } from "../Power/ports";
import { psuWarning } from "./performance";
import { lookup, type Part } from "../Shop/catalog";
import type { Save } from "../Data/game";
export type ID = Part["id"];
export const part = lookup;
// Millimetres relative to the centre of the work mat. Height is the seating surface.
export const seats = {
  frame: [0, 0, 0, 550, 490],
  board: [-111, 18, -65, 260, 304],
  cpu: [-146, 34, -140, 54, 54],
  ram1: [-59, 32, -136, 34, 136],
  ram2: [-19, 32, -136, 34, 136],
  pad: [-146, 42, -140, 40, 40],
  nic: [-174, 32, 74, 106, 20],
  cooler: [-146, 43.5, -140, 114, 114],
  m2: [-125, 31, -35, 90, 24],
  gpu: [-102, 34, 32, 320, 49],
  power: [-166, 10, 163, 180, 94],
  hdd: [31, 10, 163, 148, 99],
  sata: [170, 10, 163, 102, 76],
  fan: [144, 10, -140, 120, 120],
} as const;
export type Slot = keyof typeof seats;
export type PC = {
  boot: Boot;
  mounted: Partial<Record<Slot, ID>>;
  open: boolean;
  complete: boolean;
};
export const emptyPC = (): PC => ({
  mounted: {},
  boot: cold(),
  open: false,
  complete: false,
});
export const labels: Record<Slot, string> = {
  frame: "Case",
  board: "Mainboard",
  cpu: "CPU",
  ram1: "RAM 1–2",
  ram2: "RAM 3–4",
  pad: "Đệm nhiệt",
  nic: "Card mạng",
  cooler: "Tản CPU",
  gpu: "GPU",
  m2: "SSD M.2",
  hdd: "HDD",
  sata: "SSD SATA",
  power: "PSU",
  fan: "Quạt case",
};
export const slots = Object.keys(seats) as Slot[];
export function destinations(p: Part): Slot[] {
  switch (p.type) {
    case "Tản phụ":
      return ["pad"];
    case "Card mạng":
      return ["nic"];
    case "Case":
      return ["frame"];
    case "Mainboard":
      return ["board"];
    case "CPU":
      return ["cpu"];
    case "Tản nhiệt":
      return ["cooler"];
    case "GPU":
      return ["gpu"];
    case "RAM":
      return ["ram1", "ram2"];
    case "SSD":
      return [p.port === "M.2" ? "m2" : "sata"];
    case "HDD":
      return ["hdd"];
    case "PSU":
      return ["power"];
    case "Quạt":
      return ["fan"];
  }
}
export function progress({ mounted: m }: PC) {
  const frame = part(m.frame);
  return [
    !!m.frame,
    !!m.board,
    !!m.cpu,
    !!(m.ram1 || m.ram2),
    !!m.cooler,
    !!m.gpu,
    !!m.power,
    !!(m.m2 || m.sata || m.hdd),
    !!m.fan || (frame?.type === "Case" && frame.included > 0),
  ];
}
// Evaluate the swept footprint before dropping a part vertically. A board
// carries its socket parts, and the heatsink sits directly on top of the CPU.
export function obstructed(pc: PC, slot: Slot) {
  const [x, , z, w, d] = seats[slot];
  return slots.some((other) => {
    if (
      slot === "board" ||
      !pc.mounted[other] ||
      other === "frame" ||
      other === "board" ||
      (["cooler", "cpu", "pad"].includes(slot) &&
        ["cooler", "cpu", "pad"].includes(other))
    )
      return false;
    const [ox, , oz, ow, od] = seats[other];
    return Math.abs(ox - x) * 2 < ow + w && Math.abs(oz - z) * 2 < od + d;
  });
}
const forms = ["Mini-ITX", "Micro-ATX", "ATX"];
export const fits = (board: string, chassis: string) =>
  forms.indexOf(board) >= 0 && forms.indexOf(board) <= forms.indexOf(chassis);
export function issue(pc: PC, p: Part, s: Slot) {
  const m = pc.mounted,
    frame = part(m.frame),
    board = part(m.board);
  if (!destinations(p).includes(s)) return "Sai vị trí lắp";
  if (m[s]) return "Vị trí đã có linh kiện";
  if (p.type === "Case") return "";
  if (frame?.type !== "Case") return "Đặt case lên bàn trước";
  if (!pc.open) return "Mở nắp case bằng phím C";
  if (obstructed(pc, s)) return "Vị trí bị linh kiện khác che khuất";
  const psu = psuWarning({ ...pc, mounted: { ...m, [s]: p.id } });
  if (psu) return psu;
  if (p.type === "Mainboard")
    return !fits(p.form, frame.form)
      ? "Case không hỗ trợ kích thước mainboard"
      : "";
  if (p.type === "PSU")
    return p.form !== frame.psu || p.length > frame.maxPSU
      ? "PSU không vừa khoang nguồn"
      : "";
  if (p.type === "Quạt")
    return p.size !== frame.fan ? "Sai kích thước quạt" : "";
  if (board?.type !== "Mainboard") return "Lắp mainboard trước";
  switch (p.type) {
    case "Card mạng":
      return board.extra < p.pcie ? "Cần khe PCIe phụ x" + p.pcie : "";
    case "Tản phụ":
      return !m.cpu ? "Lắp CPU trước" : "";
    case "CPU":
      return p.socket !== board.socket
        ? "CPU " + p.socket + " không khớp socket " + board.socket
        : "";
    case "Tản nhiệt":
      return !m.cpu
        ? "Lắp CPU trước"
        : !p.sockets.some((x) => x === board.socket)
          ? "Tản nhiệt không hỗ trợ " + board.socket
          : p.radiator > frame.radiator
            ? "Case chỉ hỗ trợ két đến " + frame.radiator + " mm"
            : p.height > frame.height
              ? "Chiều cao tản vượt giới hạn " + frame.height + " mm"
              : (lookup(m.cpu) as Extract<Part, { type: "CPU" }>)?.watts >
                  p.cooling
                ? "Tản không đủ công suất cho CPU"
                : "";
    case "RAM": {
      if (p.ddr !== board.ddr)
        return "RAM DDR" + p.ddr + " không khớp DDR" + board.ddr;
      let gb = p.gb as number,
        used = p.sticks as number;
      for (const ram of [part(m.ram1), part(m.ram2)])
        if (ram?.type === "RAM") {
          gb += ram.gb;
          used += ram.sticks;
        }
      if (
        used > board.slots ||
        (s === "ram2" && board.slots < 4 && p.sticks > 1)
      )
        return "Không đủ khe RAM";
      return gb > board.maxGB ? "Vượt giới hạn " + board.maxGB + " GB RAM" : "";
    }
    case "GPU":
      return p.pcie > board.pcie
        ? "Thiếu khe PCIe x" + p.pcie
        : p.length > frame.maxGPU
          ? "GPU dài hơn " + frame.maxGPU + " mm"
          : "";
    case "SSD":
    case "HDD":
      return p.port === "M.2"
        ? board.m2
          ? ""
          : "Thiếu khe M.2"
        : Number(!!m.sata) + Number(!!m.hdd) >= board.sata
          ? "Không còn cổng SATA"
          : "";
  }
}
function commit(data: Save, pc: PC, id: ID, delta: number) {
  const stock = { ...data.stock };
  const n = (stock[id] ?? 0) + delta;
  if (n) stock[id] = n;
  else delete stock[id];
  return {
    ...data,
    stock,
    pc: rewire(
      { ...pc, complete: progress(pc).every(Boolean) },
      data.pc.boot.wires,
    ),
  };
}
export function install(data: Save, id: ID, slot: Slot) {
  const p = part(id);
  if (
    (slot === "pad" && data.pc.mounted.cooler) ||
    data.pc.boot.psu ||
    !p ||
    !data.stock[id] ||
    issue(data.pc, p, slot)
  )
    return data;
  return commit(
    data,
    { ...data.pc, mounted: { ...data.pc.mounted, [slot]: id } },
    id,
    -1,
  );
}
export function remove(data: Save, s: Slot) {
  const id = data.pc.mounted[s];
  if (
    data.pc.boot.psu ||
    attached(data.pc, s) ||
    !id ||
    (s === "pad" && data.pc.mounted.cooler) ||
    (!data.pc.open && s !== "frame")
  )
    return data;
  const mounted = { ...data.pc.mounted };
  delete mounted[s];
  const pc = { ...emptyPC(), mounted, open: true };
  for (const slot of slots) {
    const item = part(mounted[slot]);
    if (
      item &&
      issue({ ...pc, mounted: { ...mounted, [slot]: undefined } }, item, slot)
    )
      return data;
  }
  return commit(data, { ...pc, open: s !== "frame" }, id, 1);
}
export function restorePC(value: PC | undefined): PC {
  const pc = emptyPC();
  if (!value) return pc;
  pc.open = true;
  for (const s of slots) {
    const p = part(value.mounted?.[s]);
    if (p && !issue(pc, p, s)) pc.mounted[s] = p.id;
  }
  pc.open = !!pc.mounted.frame && !!value.open;
  pc.complete = progress(pc).every(Boolean);
  return pc;
}
export function liquidCooler(id?: string) {
  const p = part(id);
  return p?.type === "Tản nhiệt" && p.radiator > 0;
}
