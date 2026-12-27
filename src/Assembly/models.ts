import {
  pcb,
  brass,
  copper,
  ink,
  graphite,
  alloy,
  stamp,
  group,
  T,
  box,
  panel,
  paint,
  finish,
} from "./parts/finish";
import { chassis, lid } from "./parts/chassis";
import { motherboard, processor, memory } from "./parts/board";
import { graphics, psu, storage } from "./parts/graphics";
import { tower, liquid, fan } from "./parts/cooling";
import type { Part } from "../Shop/catalog";
import { batch } from "../Core/shapes";
const Group = T.Group;
export { lid };
export function mat() {
  const g = new Group();
  box(g, "#132535", 0, -3, 0, 1220, 6, 556, 3);
  const grid = paint(
    2048,
    960,
    (c) => {
      const bg = c.createLinearGradient(0, 0, 320, 960);
      bg.addColorStop(0, "#16424d");
      bg.addColorStop(1, "#082530");
      c.fillStyle = bg;
      c.fillRect(0, 0, 2048, 960);
      c.strokeStyle = "#ffffff80";
      c.lineWidth = 3;
      c.setLineDash([9, 6]);
      c.strokeRect(12, 12, 2024, 936);
      c.setLineDash([]);
      c.strokeStyle = "#87d9dc44";
      c.lineWidth = 1;
      for (let x = 0; x < 2048; x += 40) c.strokeRect(x, 0, 40, 960);
      for (let y = 0; y < 960; y += 40) c.strokeRect(0, y, 2048, 40);
      c.strokeStyle = "#79dcc9";
      c.lineWidth = 4;
      c.strokeRect(548, 47, 952, 866);
      for (const [x, y] of [
        [548, 47],
        [1500, 47],
        [548, 913],
        [1500, 913],
      ]) {
        c.fillStyle = "#ffac45";
        c.fillRect(x, y, x < 1000 ? 80 : -80, 9);
        c.fillRect(x, y, 9, y < 500 ? 80 : -80);
      }
      c.lineWidth = 2;
      c.strokeStyle = "#9bdce0ab";
      for (let i = 0; i < 3; i++) {
        const x = 1544 + i * 152;
        c.strokeRect(x, 48, 134, 134);
        c.font = "20px monospace";
        c.fillStyle = "#aad1d7";
        c.fillText(["M 2.5", "M 3", "6 - 32"][i], x + 18, 158);
        c.beginPath();
        c.arc(x + 67, 96, 24 + i * 3, 0, 7);
        c.stroke();
        c.fillRect(x + 54, 94, 26, 4);
        c.fillRect(x + 65, 83, 4, 26);
      }
      c.font = "bold 28px monospace";
      c.fillText("ESD    /    SAFE AREA", 1567, 883);
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(270, 485, 128 + i * 18, 0, Math.PI * (1.2 + i * 0.13));
        c.stroke();
      }
      c.fillStyle = "#b8eef3";
      c.font = "bold 34px monospace";
      c.fillText("AERA   /   LAB", 50, 83);
      c.font = "24px monospace";
      c.fillText("01   //   ATX", 50, 125);
      for (let i = 0; i < 96; i++)
        c.fillRect(i * 21 + 23, 924, 2, i % 5 ? 9 : 21);
    },
    true,
  );
  panel(g, grid, 0, 0.1, 0, 1219, 555).rotation.x = -Math.PI / 2;
  return batch(g);
}

export function model(p: Part) {
  const g = new Group();
  switch (p.type) {
    case "Case":
      chassis(g, p.included, p.name);
      break;
    case "Mainboard":
      motherboard(g, p);
      break;
    case "GPU":
      graphics(g, p);
      break;
    case "CPU":
      processor(g, p);
      break;
    case "RAM":
      memory(g, p);
      break;
    case "PSU":
      psu(g, p);
      g.scale.x = Math.min(1.06, p.length / 150);
      break;
    case "SSD":
    case "HDD":
      storage(g, p);
      break;
    case "Tản nhiệt":
      if (p.radiator) liquid(g, p.radiator);
      else {
        tower(g);
        g.scale.y = Math.min(1.26, p.height / 152);
      }
      break;
    case "Tản phụ":
      box(g, graphite, 0, 0.45, 0, 37, 1, 37, 0.38);
      for (let i = -16; i <= 16; i += 1.5)
        box(g, p.tier >= 3 ? copper : alloy, 0, 1, i, 36, 0.15, 0.68);
      box(g, ink, 0, 1.12, 0, 31, 0.2, 11);
      stamp(g, p.name, 0, 1.3, 0, 26, 6, "#e2faff");
      break;
    case "Card mạng": {
      const face = group(g, 0, 30, 0);
      face.rotation.x = Math.PI / 2;
      box(face, pcb, 0, 0, 0, 98, 2, 51, 1);
      box(face, ink, 12, 2, 0, 55, 3, 39);
      for (let j = 0; j < 14; j++)
        box(face, p.tier < 3 ? alloy : copper, j * 3.7 - 12, 5, 0, 1.6, 5, 37);
      for (let j = 0; j < 10; j++)
        box(face, brass, -40 + j * 2, 0, 26, 1.3, 2.4, 7);
      box(face, alloy, -49, 0, 0, 2, 19, 65);
      box(face, alloy, -41, 5, 0, 21, 13, 16);
      box(face, ink, -52, 5, 0, 1, 10, 13);
      box(face, ink, 12, 8, 0, 46, 0.9, 16);
      stamp(face, p.name, 12, 8.7, 0, 41, 10, "#f4ffff");
      for (let j = 0; j < 8; j++) box(face, brass, -52.55, 3, 4 - j, 1, 1, 0.4);
      break;
    }
    case "Quạt":
      fan(g, 0, 0, 0, p.size);
      break;
  }
  return finish(g);
}
