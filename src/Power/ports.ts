import type { PC, Slot } from "../Assembly/system";
export type Point = [number, number, number];
type Port = {
  label: string;
  name: string;
  requires: Slot[];
  color: string;
  path: Point[];
};
// The first end is fixed to its device. Waypoints follow the chassis channels;
// the last point is the keyed socket selected by the player.
export const ports = {
  atx: {
    label: "ATX 24-pin",
    name: "ATX_PWR",
    requires: ["power", "board"],
    color: "#72d6ff",
    path: [
      [-99, 124, 137],
      [-81, 124, 112],
      [-77, 117, 91],
      [65, 83, 87],
      [81, 71, -117],
      [35, 73, -137],
      [10, 43, -137],
    ],
  },
  eps: {
    label: "CPU EPS 8-pin",
    name: "CPU_PWR",
    requires: ["power", "board"],
    color: "#f4bd67",
    path: [
      [-228, 133, 116],
      [-249, 160, 89],
      [-256, 183, 5],
      [-252, 87, -178],
      [-232, 67, -210],
      [-210, 49, -207],
    ],
  },
  pcie: {
    label: "GPU PCIe",
    name: "GPU_PWR",
    requires: ["power", "gpu"],
    color: "#c1acff",
    path: [
      [-91, 90, 155],
      [-71, 119, 111],
      [25, 169, 95],
      [30, 192, 49],
      [3, 166, 34],
    ],
  },
  cpuFan: {
    label: "Quạt CPU",
    name: "CPU_FAN",
    requires: ["cooler", "board"],
    color: "#71ebcb",
    path: [
      [-93, 152, -173],
      [-82, 154, -192],
      [-78, 102, -212],
      [-84, 31, -207],
    ],
  },
  hub: {
    label: "Quạt case",
    name: "SYS_FAN1",
    requires: ["frame", "board"],
    color: "#72edcf",
    path: [
      [240, 53, -78],
      [214, 41, -68],
      [66, 52, -65],
      [9, 30, -62],
    ],
  },
  extra: {
    label: "Quạt phụ",
    name: "SYS_FAN2",
    requires: ["fan", "board"],
    color: "#72edcf",
    path: [
      [87, 27, -164],
      [65, 32, -209],
      [40, 42, -217],
      [8, 29, -206],
    ],
  },
  front: {
    label: "Nút nguồn + LED",
    name: "F_PANEL",
    requires: ["frame", "board"],
    color: "#fc969a",
    path: [
      [259, 189, 80],
      [229, 178, 84],
      [221, 68, 88],
      [115, 56, 85],
      [28, 47, 88],
      [-40, 30, 78],
    ],
  },
  usb: {
    label: "USB mặt trước",
    name: "USB_FRONT",
    requires: ["frame", "board"],
    color: "#72bafa",
    path: [
      [256, 30, 74],
      [232, 35, 69],
      [180, 43, 61],
      [90, 42, 54],
      [48, 64, -15],
      [10, 31, -22],
    ],
  },
  hddData: {
    label: "Dữ liệu HDD",
    name: "SATA_1",
    requires: ["board", "hdd"],
    color: "#ff896f",
    path: [
      [-4, 31, 78],
      [0, 58, 96],
      [47, 59, 103],
      [50, 36, 124],
    ],
  },
  hddPower: {
    label: "Nguồn HDD",
    name: "HDD_PWR",
    requires: ["power", "hdd"],
    color: "#f4bd67",
    path: [
      [-91, 66, 184],
      [-67, 65, 164],
      [-63, 61, 119],
      [-12, 36, 124],
    ],
  },
  ssdData: {
    label: "Dữ liệu SSD",
    name: "SATA_2",
    requires: ["board", "sata"],
    color: "#ff896f",
    path: [
      [11, 31, 68],
      [46, 68, 76],
      [152, 65, 98],
      [194, 23, 134],
    ],
  },
  ssdPower: {
    label: "Nguồn SSD",
    name: "SSD_PWR",
    requires: ["power", "sata"],
    color: "#f4bd67",
    path: [
      [-91, 40, 191],
      [-55, 46, 215],
      [121, 46, 219],
      [146, 23, 192],
    ],
  },
} satisfies Record<string, Port>;
export type Wire = keyof typeof ports;
export type Stage = "off" | "post" | "fault" | "bios" | "ready";
export type Drive = "m2" | "hdd" | "sata";
export type Boot = {
  wires: Wire[];
  psu: boolean;
  stage: Stage;
  drive: Drive | null;
};
export const cold = (): Boot => ({
  wires: [],
  psu: false,
  stage: "off",
  drive: null,
});
export const keys = Object.keys(ports) as Wire[];
export const available = (pc: PC) =>
  keys.filter((k) => ports[k].requires.every((s) => pc.mounted[s]));
export const attached = (pc: PC, s: Slot) =>
  pc.boot.wires.some((k) => (ports[k] as Port).requires.includes(s));
export function rewire(pc: PC, wires: Wire[]) {
  return {
    ...pc,
    boot: { ...cold(), wires: available(pc).filter((k) => wires.includes(k)) },
  };
}
export const socket = (k: Wire) => ports[k].path.at(-1)!;
