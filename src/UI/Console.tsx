import { updatePreference } from "../Data/preferences"
import { NewGame } from "./NewGame";
import { useEffect, useRef, useState } from "react";
import {
  Cpu,
  Play,
  SlidersHorizontal,
  Activity,
  Keyboard,
  CircleDollarSign,
  Box,
  Timer,
} from "lucide-react";
import type { Game } from "../Core/Game";
import { primary } from "../Companion/manager";
import { currency } from "../Economy/wallet";
import { progress } from "../Assembly/system";

export function Welcome({ game: g }: { game: Game }) {
  const ai = primary(g.data);
  return (
    <div className="welcome">
      <div className="brand">
        <Cpu /> AERA SYSTEMS
      </div>
      <div className="splash">
        <small>GARAGE &nbsp; / &nbsp; 01</small>
        <h1>
          BUILD AN <strong>AI</strong>
        </h1>
        <p>
          {ai
            ? ai.name + "  ·  Gen " + ai.gen
            : "Lắp máy tính, tạo AI và bắt đầu huấn luyện."}
        </p>
        <div className="launch">
          <button onClick={() => g.lock()}>
            <Play fill="currentColor" /> Vào Garage
          </button>
          <button onClick={() => g.pause(true)}>
            <SlidersHorizontal /> Cài đặt
          </button>
          <NewGame game={g} />
        </div>
      </div>
      <div className="launchInfo">
        <CircleDollarSign />
        {currency.format(g.data.cash)} <i />
        <Timer />
        Ngày {Math.floor(g.data.minutes / 1440) + 1}
      </div>
    </div>
  );
}
export function Summary({ game: g }: { game: Game }) {
  const ai = primary(g.data),
    tasks = progress(g.data.pc);
  return (
    <div className="summary03">
      <span>
        <Box /> Lắp máy{" "}
        <b>
          {tasks.filter(Boolean).length}/{tasks.length}
        </b>
      </span>
      <span>
        <Activity /> {ai?.name ?? "AI"}{" "}
        <b>{ai ? "Gen " + ai.gen : "Chưa tạo"}</b>
      </span>
    </div>
  );
}
export function Hints({ game: g }: { game: Game }) {
  return (
    <button
      className="hintToggle"
      aria-pressed={g.hints}
      onClick={() => {
        g.hints = !g.hints;
        try {
          updatePreference("hints",g.hints);
        } catch {}
        g.refresh();
      }}
    >
      <Keyboard size={20} />
      Hướng dẫn phím <b>{g.hints ? "Bật" : "Tắt"}</b>
    </button>
  );
}
export function Evolution({ game: g }: { game: Game }) {
  const gen = primary(g.data)?.gen;
  const prev = useRef(gen);
  const [level, set] = useState<number>();
  useEffect(() => {
    const old = prev.current;
    prev.current = gen;
    if (gen == null || old == null || gen <= old) return;
    set(gen);
    const id = setTimeout(() => set(undefined), 2600);
    return () => clearTimeout(id);
  }, [gen]);
  return level != null ? (
    <div className="evolution glass" role="status">
      <Activity />
      AI đã tiến hóa · Gen {level}
    </div>
  ) : null;
}
