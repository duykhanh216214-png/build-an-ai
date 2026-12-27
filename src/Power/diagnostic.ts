import { issue, part, slots, labels, type PC } from "../Assembly/system";
import { available, cold, ports, rewire, type Wire, type Drive } from "./ports";
export const drives: Drive[] = ["m2", "sata", "hdd"];
export function hardware(pc: PC) {
  const m = pc.mounted;
  const memory = [part(m.ram1), part(m.ram2)].reduce(
    (n, p) => n + (p?.type === "RAM" ? p.gb : 0),
    0,
  );
  const disks = drives.filter((s) => m[s]);
  const tb = disks.reduce((n, id) => {
    const p = part(m[id]);
    return n + (p && "tb" in p ? p.tb : 0);
  }, 0);
  const frame = part(m.frame);
  const fans = (frame?.type === "Case" ? frame.included : 0) + Number(!!m.fan);
  return { memory, disks, tb, fans };
}
export function check(pc: PC) {
  const m = pc.mounted;
  const faults: string[] = [];
  for (const s of [
    "frame",
    "board",
    "cpu",
    "power",
    "cooler",
    "gpu",
  ] as const) {
    if (!m[s])
      faults.push(
        s === "cpu"
          ? "Không nhận CPU. Lắp CPU đúng socket."
          : "Thiếu " + labels[s] + ". Lắp vào đúng vị trí.",
      );
  }
  if (!m.ram1 && !m.ram2)
    faults.push("Chưa có RAM. Lắp ít nhất một bộ đúng chuẩn DDR.");
  for (const s of slots) {
    const p = part(m[s]);
    if (!p) {
      if (m[s]) faults.push("Không nhận " + labels[s] + ". Tháo và lắp lại.");
      continue;
    }
    const why = issue(
      { ...pc, open: true, mounted: { ...m, [s]: undefined } },
      p,
      s,
    );
    if (why)
      faults.push(labels[s] + " · " + why + ". Thay linh kiện tương thích.");
  }
  for (const k of available(pc))
    if (!pc.boot.wires.includes(k))
      faults.push("Nối " + ports[k].label + " vào " + ports[k].name + ".");
  const storage = !hardware(pc).disks.length
    ? "Không nhận ổ lưu trữ. Lắp M.2 hoặc ổ SATA."
    : "";
  return { faults, storage, errors: storage ? [...faults, storage] : faults };
}
export function connect(pc: PC, wire: Wire, port: Wire) {
  if (!pc.open || pc.boot.psu || wire !== port || !available(pc).includes(wire))
    return pc;
  const wires = pc.boot.wires;
  return rewire(
    pc,
    wires.includes(wire) ? wires.filter((k) => k !== wire) : [...wires, wire],
  );
}
export function switchPSU(pc: PC) {
  if (pc.boot.psu) return rewire(pc, pc.boot.wires);
  if (check(pc).faults.length) return pc;
  return { ...pc, boot: { ...pc.boot, psu: true } };
}
export function power(pc: PC): PC {
  if (!pc.boot.psu) return pc;
  if (pc.boot.stage !== "off")
    return { ...pc, boot: { ...pc.boot, stage: "off", drive: null } };
  if (check(pc).faults.length) return pc;
  return { ...pc, boot: { ...pc.boot, stage: "post" } };
}
export function post(pc: PC): PC {
  if (!pc.boot.psu || pc.boot.stage !== "post") return pc;
  return {
    ...pc,
    boot: { ...pc.boot, stage: check(pc).errors.length ? "fault" : "bios" },
  };
}
export function prepare(pc: PC, drive: Drive): PC {
  if (
    !pc.boot.psu ||
    pc.boot.stage !== "bios" ||
    check(pc).errors.length ||
    !pc.mounted[drive]
  )
    return pc;
  return { ...pc, boot: { ...pc.boot, stage: "ready", drive } };
}
export function restoreBoot(pc: PC, saved?: PC["boot"]): PC {
  if (!saved || !Array.isArray(saved.wires)) return { ...pc, boot: cold() };
  let clean = rewire(pc, saved.wires);
  if (saved.psu !== true) return clean;
  clean = switchPSU(clean);
  if (
    !clean.boot.psu ||
    !["post", "bios", "ready", "fault"].includes(saved.stage)
  )
    return clean;
  clean = power(clean);
  if (saved.stage === "post") return clean;
  clean = post(clean);
  if (saved.stage === "ready" && saved.drive && drives.includes(saved.drive))
    return prepare(clean, saved.drive);
  return clean;
}
