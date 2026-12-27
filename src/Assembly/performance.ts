import { lookup } from "../Shop/catalog";
import { balance as b } from "../Companion/config";
import type { PC } from "./system";

export function estimateWatts({ mounted: m }: PC) {
  const gpu = lookup(m.gpu),
    cpu = lookup(m.cpu),
    nic = lookup(m.nic),
    frame = lookup(m.frame),
    sink = lookup(m.cooler);
  return (
    b.baseWatts +
    (gpu?.type === "GPU" ? gpu.watts : 0) +
    (cpu?.type === "CPU" ? cpu.watts : 0) +
    ((frame?.type === "Case" ? frame.included : 0) + Number(!!m.fan)) *
      b.fanWatts +
    (Number(!!m.ram1) + Number(!!m.ram2)) * b.ramWatts +
    (nic?.type === "Card mạng" ? nic.watts : 0) +
    (sink?.type === "Tản nhiệt" && sink.radiator ? 7 : 0) +
    (m.hdd ? 9 : 0) +
    (m.sata ? 4 : 0)
  );
}
export function psuWarning(pc: PC) {
  const supply = lookup(pc.mounted.power);
  const needed = Math.ceil(estimateWatts(pc) * b.safety);
  return supply?.type === "PSU" && supply.watts < needed
    ? "Cần PSU từ " + needed + " W (gồm 20% dự phòng)"
    : "";
}

export function acceleration({ mounted: m, boot }: PC) {
  const gpu = lookup(m.gpu),
    cpu = lookup(m.cpu),
    board = lookup(m.board),
    drive = boot.drive && lookup(m[boot.drive]);
  const generation = board?.type === "Mainboard" ? board.generation : 3;
  const ram = [lookup(m.ram1), lookup(m.ram2)].filter((p) => p?.type === "RAM");
  const bus = Math.max(
    0.8,
    1 -
      0.09 *
        Math.max(0, (gpu?.type === "GPU" ? gpu.generation : 3) - generation),
  );
  const memory = ram.length
    ? Math.pow(Math.min(...ram.map((p) => p.speed)) / 5600, 0.15)
    : 1;
  const compute =
    (cpu?.type === "CPU" ? cpu.compute : 0) *
    (gpu?.type === "GPU" ? gpu.compute : 0) *
    bus *
    memory;
  const max = [0, 0, 1800, 3500, 7400, 14500][generation];
  const io =
    !drive || !("tb" in drive)
      ? 1
      : drive.type === "HDD"
        ? b.hdd * Math.pow(drive.speed / 190, 0.3)
        : drive.port === "SATA"
          ? b.sata * Math.pow(drive.speed / 550, 0.4)
          : Math.pow(Math.min(max, drive.speed) / 5000, 0.16);
  return { compute, io };
}
export function dissipation(pc: PC) {
  const m = pc.mounted,
    c = lookup(m.cooler),
    fan = lookup(m.fan),
    pad = lookup(m.pad),
    frame = lookup(m.frame);
  return (
    (fan?.type === "Quạt" ? Math.sqrt(fan.cfm / 60) * b.extraFan : 0) +
    (frame?.type === "Case" ? (frame.included - 3) * 1.3 : 0) +
    (c?.type === "Tản nhiệt" ? (c.cooling - 160) * 0.083 : 0) +
    (pad?.type === "Tản phụ" ? pad.delta : 0)
  );
}
export function ethernet(pc: PC) {
  const card = lookup(pc.mounted.nic),
    board = lookup(pc.mounted.board);
  return card?.type === "Card mạng"
    ? card.mbps
    : board?.type === "Mainboard"
      ? board.lan
      : 0;
}
