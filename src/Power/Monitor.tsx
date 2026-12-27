import { sheen, dial } from "../OS/finish";
import { desktop, type Target } from "../OS/display";
import type { ThreeEvent } from "@react-three/fiber";
import { useMemo, useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, Vector3 } from "three";
import { part } from "../Assembly/system";
import type { Game } from "../Core/Game";
import { status } from "../Online/public";
import { hardware, check } from "./diagnostic";

const green = "#55cfa5",
  white = "#f3f8ff",
  muted = "#9aafc5",
  orange = "#ffba78";
function draw(c: CanvasRenderingContext2D, g: Game) {
  const pc = g.data.pc,
    {
      mounted: m,
      boot: { stage, psu, drive },
    } = pc;
  const { memory, tb, fans, disks } = hardware(pc);
  const { rpm, temperature, seconds } = g.supply;
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, 9);
    c.fill();
    sheen(c, x, y, w, h);
  }
  function text(str: string, x: number, y: number, size = 26, color = white, bold = false) {
    c.fillStyle = color;
    c.font = (bold ? "bold " : "") + size + 'px "Be Vietnam Pro",sans-serif';
    c.fillText(str, x, y);
  }
  c.fillStyle = "#101318";
  c.fillRect(0, 0, 1440, 780);
  if (
    !g.data.rooms.garage.breaker ||
    !g.data.rooms.garage.outlets.includes(g.data.fleet.activeId)
  ) {
    c.fillStyle = "#070c12";
    c.fillRect(0, 0, 1440, 780);
    return;
  }
  if (stage === "off") {
    if (m.frame) {
      c.fillStyle = "#070c12";
      c.fillRect(0, 0, 1440, 780);
      text(
        psu ? "PSU ON   /   STANDBY" : "NO SIGNAL",
        578,
        390,
        30,
        psu ? orange : "#354556",
        true,
      );
      return;
    }
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = "hsl(" + (164 + i * 1.6) + " 90% 62%)";
      c.lineWidth = 3;
      c.beginPath();
      for (let x = 0; x < 1440; x += 3)
        c.lineTo(x, 374 + i * 4.6 + Math.sin(x * 0.0048 + i * 0.067) * Math.sin(x * 0.0021) * 280);
      c.stroke();
    }
    return;
  }
  if (g.online?.visiting) {
    const active = g.data.fleet.activeId,
      a = g.online.activity[active];
    const gradient = c.createLinearGradient(0, 0, 1440, 780);
    gradient.addColorStop(0, "#19243d");
    gradient.addColorStop(1, "#123f45");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 1440, 780);
    text("A E R A   /   G A R A G E", 88, 112, 32, green, true);
    text(g.data.fleet.byId[active].name, 88, 345, 56, white, true);
    text(status(a), 88, 464, 64, white, true);
    const value = a.progress ?? a.aurora;
    if (value !== null) {
      rect(88, 522, 1260, 18, "#354c5e");
      if (value > 0) rect(88, 522, 12.6 * value, 18, a.paused ? orange : green);
    }
    text("Chế độ tham quan", 88, 690, 32, muted);
    return;
  }
  c.fillStyle = "#142335";
  c.fillRect(0, 0, 1440, 102);
  rect(44, 29, 44, 44, green);
  text("AI", 52, 62, 24, "#09202b", true);
  text("BUILD AN AI", 110, 64, 32, white, true);
  text("UEFI  /  TỔNG QUAN", 405, 61, 24, muted, true);
  const failed = stage === "fault";
  text(
    failed ? "POST DỪNG" : stage === "post" ? "ĐANG KIỂM TRA" : "POST THÀNH CÔNG",
    1084,
    62,
    26,
    failed ? orange : green,
    true,
  );
  if (stage === "post") {
    const step = Math.min(1, seconds / 3);
    text("Đang khởi động", 488, 328, 54, white, true);
    rect(298, 392, 844, 15, "#293b51");
    rect(298, 392, Math.max(2, 844 * step), 15, green);
    text(
      ["Kiểm tra CPU và RAM", "Nhận diện GPU và quạt", "Quét ổ lưu trữ"][
        Math.min(2, Math.floor(step * 3))
      ],
      500,
      474,
      30,
      muted,
    );
    return;
  }
  rect(42, 140, 810, 462, "#1a2029");
  rect(884, 140, 512, 462, "#1a2029");
  text("NHẬN DIỆN PHẦN CỨNG", 77, 198, 23, green, true);
  const board = part(m.board);
  const rows = [
    ["Mainboard", board?.name],
    ["CPU", part(m.cpu)?.name],
    [
      "Bộ nhớ",
      memory
        ? memory + " GB" + (board?.type === "Mainboard" ? "  /  DDR" + board.ddr : "")
        : undefined,
    ],
    ["GPU", part(m.gpu)?.name],
    ["Lưu trữ", tb ? tb + " TB  /  " + disks.length + " ổ" : undefined],
    ["Nguồn", part(m.power)?.name],
  ];
  rows.forEach(([name, val], i) => {
    const y = 261 + i * 58;
    if (i % 2 === 0) rect(60, y - 37, 770, 54, "#222d3a");
    rect(72, y + 17, 733, 2, "#2d4155");
    text(name!, 77, y, 25, muted);
    text(val ?? "Không nhận", 314, y, 26, val ? white : orange, true);
    rect(790, y - 17, 13, 13, val ? green : orange);
  });
  text("GIÁM SÁT", 922, 198, 23, green, true);
  text("Nhiệt độ CPU", 922, 260, 25, muted);
  text(Math.round(temperature) + " °C", 922, 334, 59, white, true);
  dial(c, 1278, 292, 68, temperature / 100, temperature > 80 ? orange : "#6ac6ff");
  text("CPU", 1252, 301, 23, white, true);
  rect(922, 390, 426, 2, "#3a5472");
  for (let i = 0; i < 25; i++)
    rect(922 + i * 17, 360, 12, 10, i < temperature / 4 ? green : "#2d4155");
  dial(c, 1286, 472, 49, rpm / 3000, green);
  text("RPM", 1264, 479, 19, muted, true);
  text("Quạt CPU", 922, 445, 25, muted);
  text(Math.round(rpm) + " RPM", 922, 508, 47, white, true);
  text("Quạt case  ·  " + fans + " đang quay", 922, 563, 23, green);
  rect(42, 634, 1354, 104, failed ? "#39271e" : "#103238");
  if (failed) text(check(pc).errors[0] ?? "Kiểm tra phần cứng", 75, 697, 27, orange, true);
  else {
    text(
      stage === "ready"
        ? g.os.volume(g)
          ? "Aurora OS 1.0  ·  Ổ khởi động"
          : "Sẵn sàng cài hệ điều hành"
        : "Chọn ổ đích bên dưới màn hình",
      75,
      678,
      26,
      green,
      true,
    );
    text(
      (drive ? [drive] : disks).map((s) => part(m[s])?.name).join("     /     "),
      75,
      718,
      23,
      white,
    );
  }
}
export function Monitor({ game: g }: { game: Game }) {
  const display = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1440;
    c.height = 780;
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return { map, ctx: c.getContext("2d")! };
  }, []);
  const targets = useRef<Target[]>([]);
  function target(e: ThreeEvent<MouseEvent>) {
    if (
      g.online?.visiting ||
      !g.view.monitor ||
      g.paused ||
      g.tab ||
      !e.uv ||
      g.os.bios ||
      g.os.volume(g)?.percent !== 100
    )
      return;
    const x = e.uv.x * 1440,
      y = (1 - e.uv.y) * 780;
    return targets.current
      .slice()
      .reverse()
      .find((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h);
  }
  const slider = useRef<Target | null>(null);
  function slide(t: Target, u: number) {
    t.slide?.(Math.min(1, Math.max(0, (u * 1440 - t.x) / t.w)));
    g.os.revision++;
  }
  const drag = useRef<{
    id: number;
    dx: number;
    dy: number;
    moved: boolean;
  } | null>(null);
  const hover = useRef("");
  const id = (t?: Target) => (t ? [t.x, t.y, t.w, t.h].join("/") : "");
  const stamp = useRef("");
  useEffect(() => () => display.map.dispose(), [display]);
  const point = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    if (g.studio.active || g.catalogView.active) return;
    const field = document.getElementById("ai-name");
    if (field) {
      const pos = (u: number, v: number) =>
        point
          .set(-1.41 + (u / 1440 - 0.5) * 1.337, 1.584 + (0.5 - v / 780) * 0.726, -3.649)
          .project(camera);
      const scale = g.os.windows.stack.find((w) => w.id === 5)?.max ? 1.03 : 1;
      const fieldPoint = (x: number, y: number) =>
        pos(720 + (223.2 + x * 0.69 - 720) * scale, 365 + (123 + y * 0.69 - 365) * scale);
      const left = ((fieldPoint(634, 494).x + 1) * size.width) / 2,
        top = ((1 - point.y) * size.height) / 2;
      const width = ((fieldPoint(1355, 576).x + 1) * size.width) / 2 - left,
        height = ((1 - point.y) * size.height) / 2 - top;
      Object.assign(field.style, {
        left: left + "px",
        top: top + "px",
        width: width + "px",
        height: height + "px",
        fontSize: height * 0.39 + "px",
        visibility: height > 10 && width > 0 ? "visible" : "hidden",
      });
    }
    const pc = g.data.pc;
    const { stage, psu, drive } = pc.boot;
    const { seconds, rpm, temperature } = g.supply;
    const key = [
      g.view.monitor && !g.paused && !g.tab ? hover.current : "",
      g.data.rooms.garage.breaker,
      g.data.fleet.activeId,
      g.data.rooms.garage.outlets.includes(g.data.fleet.activeId),
      g.os.revision,
      g.os.bios,
      g.online?.visiting ? JSON.stringify(g.online.activity[g.data.fleet.activeId]) : "",
      g.os.volume(g)?.percent === 100 ? g.data.minutes : 0,
      stage,
      psu,
      drive,
      !!pc.mounted.frame,
      stage === "post"
        ? Math.floor(seconds * 6)
        : stage === "off"
          ? 0
          : Math.round(rpm) + "/" + Math.round(temperature),
    ].join();
    if (key === stamp.current && !g.os.windows.anim) return;
    stamp.current = key;
    targets.current = [];
    if (g.online?.visiting || !desktop(display.ctx, g, targets.current)) draw(display.ctx, g);
    const active = targets.current.find((t) => id(t) === hover.current);
    if (active && !active.passive && g.view.monitor && !g.paused && !g.tab) {
      const { x, y, w, h } = active,
        c = display.ctx;
      c.save();
      c.beginPath();
      c.roundRect(x + 2, y + 2, w - 4, h - 4, 11);
      c.strokeStyle = "#90c9ff9a";
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = "#ffe7c215";
      c.fill();
      c.restore();
    }
    display.map.needsUpdate = true;
  });
  return (
    <mesh
      position={[-1.41, 1.584, -3.649]}
      onPointerDown={(e) => {
        drag.current = null;
        const t = target(e);
        slider.current = t?.slide && e.button === 0 ? t : null;
        if (slider.current && e.uv) {
          slide(slider.current, e.uv.x);
          return;
        }
        const id = t?.drag;
        if (id === undefined || e.button !== 0 || !e.uv) return;
        const pane = g.os.windows.stack.find((w) => w.id === id);
        if (pane)
          drag.current = {
            id,
            dx: e.uv.x * 1440 - pane.x,
            dy: (1 - e.uv.y) * 780 - pane.y,
            moved: false,
          };
      }}
      onContextMenu={(e) => {
        if (
          !e.uv ||
          g.online?.visiting ||
          !g.view.monitor ||
          g.paused ||
          g.tab ||
          g.os.bios ||
          g.os.volume(g)?.percent !== 100
        )
          return;
        e.nativeEvent.preventDefault();
        const w = g.os.windows;
        w.context = [Math.min(1110, e.uv.x * 1440), Math.min(552, (1 - e.uv.y) * 780)];
        w.menu = "context";
        g.audio.play("context");
        g.os.revision++;
        g.refresh();
      }}
      onPointerUp={() => {
        slider.current = null;
      }}
      onClick={(e) => {
        if (drag.current?.moved) {
          drag.current = null;
          return;
        }
        const t = target(e);
        if (t) {
          g.os.windows.business.focus = -1;
          if (t.slide) return;
          g.audio.action(g.os.windows, (e.uv?.x ?? 0) * 1440, (1 - (e.uv?.y ?? 0)) * 780, t.run);
          g.os.revision++;
          g.refresh();
        }
      }}
      onPointerMove={(e) => {
        if (slider.current && e.buttons === 1 && e.uv && g.view.monitor && !g.paused && !g.tab) {
          slide(slider.current, e.uv.x);
          return;
        }
        const move = drag.current;
        if (move && e.buttons === 1 && e.uv && g.view.monitor && !g.tab && !g.paused) {
          const pane = g.os.windows.stack.find((w) => w.id === move.id);
          if (pane && !pane.max) {
            pane.x = Math.max(-247, Math.min(247, 1440 * e.uv.x - move.dx));
            pane.y = Math.max(-32, Math.min(51, 780 * (1 - e.uv.y) - move.dy));
            move.moved = true;
            g.os.revision++;
          }
          return;
        }
        const item = target(e);
        hover.current = item?.passive ? "" : id(item);
        g.os.windows.hover =
          item?.y === 684 ? (item.x < 100 ? 9 : Math.round((item.x + 56 - 258) / 132)) : -1;
        if (g.canvas)
          g.canvas.style.cursor =
            item?.drag !== undefined ? "move" : hover.current ? "pointer" : "";
      }}
      onPointerOut={() => {
        hover.current = "";
        g.os.windows.hover = -1;
        if (g.canvas) g.canvas.style.cursor = "";
      }}
    >
      <planeGeometry args={[1.337, 0.726]} />
      <meshBasicMaterial map={display.map} toneMapped={false} />
    </mesh>
  );
}
