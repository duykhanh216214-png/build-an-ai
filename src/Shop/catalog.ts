import { products, type Part } from "./products";
export { tiers, type Part } from "./products";
import { leads } from "../Workshop/items";
export const catalog = products;
export const goods = [...products, ...leads];
export type Goods = (typeof goods)[number];
const index = new Map(catalog.map((p) => [p.id, p]));
export const lookup = (id?: string) => (id ? index.get(id) : undefined);
export function details(p: Goods): [string, string] {
  switch (p.type) {
    case "Dây Garage":
      return [p.spec, "Dùng trong chế độ bố trí Garage"];
    case "CPU":
      return [
        p.cores + " nhân / " + p.threads + " luồng · AI ×" + p.compute,
        "Socket " + p.socket + " · tản từ " + p.watts + " W",
      ];
    case "GPU":
      return [
        p.vram + " GB VRAM · AI ×" + p.compute,
        "PCIe " +
          p.generation +
          ".0 x" +
          p.pcie +
          " · " +
          p.watts +
          " W · " +
          p.length +
          " mm",
      ];
    case "Mainboard":
      return [
        p.slots + " DIMM · tối đa " + p.maxGB + " GB · LAN " + p.lan + " Mbps",
        "PCIe " +
          p.generation +
          ".0 x16" +
          (p.extra ? " + x" + p.extra : " · không khe phụ") +
          " · " +
          p.m2 +
          " M.2 · " +
          p.sata +
          " SATA",
      ];
    case "Case":
      return [
        "GPU ≤ " + p.maxGPU + " mm · PSU " + p.psu + " ≤ " + p.maxPSU + " mm",
        "Tản cao ≤ " +
          p.height +
          " mm · AIO ≤ " +
          p.radiator +
          " mm · quạt " +
          p.fan +
          " mm",
      ];
    case "RAM":
      return [
        p.gb + " GB · " + p.speed + " MT/s",
        "Dùng " + p.sticks + " khe DDR" + p.ddr + " · chạy theo bộ chậm nhất",
      ];
    case "HDD":
    case "SSD":
      return [
        p.speed + " MB/s · " + (p.price / p.tb).toFixed(0) + " $/TB",
        p.port === "SATA"
          ? "Dùng một cổng SATA và dây nguồn"
          : "Cần khe M.2 · giới hạn theo PCIe",
      ];
    case "PSU":
      return [
        Math.round(p.efficiency * 100) + "% hiệu suất trong game",
        p.form + " · tải khuyến nghị ≤ " + Math.floor(p.watts / 1.2) + " W",
      ];
    case "Tản nhiệt":
      return [
        "Tải nhiệt " + p.cooling + " W · " + p.sockets.join(" / "),
        p.radiator
          ? "Cần chỗ gắn két " + p.radiator + " mm"
          : "Cần khoảng trống " + p.height + " mm",
      ];
    case "Quạt":
      return [
        "Lưu lượng " + p.cfm + " CFM · giảm nhiệt khi chạy AI",
        "Khung " + p.size + " mm · độ ồn " + p.noise + " dBA",
      ];
    case "Tản phụ":
      return [
        p.medium + " · giảm " + p.delta + " °C khi tải",
        "Gắn trên CPU trước khi lắp tản",
      ];
    case "Card mạng":
      return [
        "Thay cổng tích hợp · tối đa " + p.mbps + " Mbps",
        "Cần khe phụ x" + p.pcie + " · vẫn chia sẻ băng thông",
      ];
  }
}
export type Items = Partial<Record<Part["id"], number>>;
export const lines = (items: Items) =>
  goods.filter((p) => items[p.id]).map((p) => ({ ...p, qty: items[p.id]! }));
export const count = (items: Items) =>
  lines(items).reduce((n, p) => n + p.qty, 0);
export const total = (items: Items) =>
  lines(items).reduce((n, p) => n + p.qty * p.price, 0);
