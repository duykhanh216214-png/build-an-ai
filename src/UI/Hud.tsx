import { updatePreference } from "../Data/preferences"
import { cable } from "../Workshop/items";
import { NewGame } from "./NewGame";
import { Summary, Welcome, Hints, Evolution } from "./Console";
import { income, at } from "../Fleet/model";
import { primary } from "../Companion/manager";
import {
  MonitorCog,
  Cpu,
  Truck,
  PackageCheck,
  Wallet,
  Sun,
  Pause,
  Play,
  Mouse,
  MousePointer2,
} from "lucide-react";
import type { Game } from "../Core/Game";
import { currency } from "../Economy/wallet";

import "./style.css";
import { BenchHud } from "./BenchHud";
import { drop } from "../Environment/layout";

export function Hud({ game, pause }: { game: Game; pause: () => void }) {
  const {
    data,
    manager: { active },
    paused,
    locked,
    view: { focus },
  } = game;
  const ai = primary(data),
    rate = income(data);
  if (game.welcome) return <Welcome game={game} />;
  const h = game.hands;
  const target = focus ?? active;
  const hand = !focus && (h.busy || h.hint);
  const shipping = data.orders.find((o) => o.seconds > 0);
  const status = game.delivered
    ? "Hàng đã đến cửa • Ngắm kiện và nhấn E"
    : shipping
      ? shipping.seconds === 1 && drop.distanceToPoint(game.position) < 0.43
        ? "Lùi khỏi cửa để nhận hàng"
        : "Giao đến Garage • " + shipping.seconds + "s"
      : "";
  const label =
    target === "machine"
      ? "Quản lý · " + (at(data, game.manager.bay)?.name ?? "Vị trí trống")
      : target === "service"
        ? "Quản lý hạ tầng"
        : target === "delivery"
          ? "Nhận hàng vào kho"
          : target === "desk"
            ? focus
              ? data.lamp
                ? "Tắt đèn bàn"
                : "Bật đèn bàn"
              : "Bàn làm việc"
            : target === "shelf"
              ? focus
                ? "Rời kệ"
                : "Xem kệ hàng"
              : focus
                ? "Đóng thùng hàng"
                : data.open
                  ? "Xem thùng hàng"
                  : "Mở thùng hàng";
  const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
  return (
    <>
      <Evolution game={game} />
      <header className={focus === "desk" ? "station" : ""}>
        <div className="glass money">
          <Wallet />
          <div className="balance">
            <span className="cashValue" key={data.cash}>
              {currency.format(data.cash)}
            </span>
            {(ai || !!rate) && (
              <small key={ai?.earned} className="income">
                +${((paused ? 0 : rate) / 100).toFixed(2)}/s
              </small>
            )}
          </div>
        </div>
        <div className="time glass">
          <Sun color="#ffd16a" />
          Ngày {pad(data.minutes / 1440 + 1)}
          <i />
          {pad((data.minutes / 60) % 24)}:{pad(data.minutes % 60)}
        </div>
        <button className="glass" onClick={pause} aria-label="Tạm dừng">
          <Pause size={19} fill="white" />
        </button>
      </header>

      {!paused && focus === "desk" && <BenchHud game={game} />}
      {!paused && focus !== "desk" && (
        <>
          {(status || game.notice || game.saveFailed) && (
            <button
              key={game.notice || String(game.delivered)}
              role="status"
              className="glass shipping"
              onClick={() => game.show("orders")}
            >
              {game.delivered || game.notice ? <PackageCheck /> : <Truck />}
              {game.saveFailed
                ? "Không lưu được trên thiết bị"
                : game.notice || status}
              <kbd>O</kbd>
            </button>
          )}
          <div className={target ? "aim ready" : "aim"} />
          {hand && (
            <div className="hand21">
              <strong style={{ color: h.error ? "#ff998d" : "#fff" }}>
                {h.error || h.hint}
              </strong>
              {h.wire && (
                <span>
                  {h.distance.toFixed(2)} / {cable(h.wire.sku)!.length} m
                </span>
              )}
              <div>
                Nhấp trái {h.aim && !h.busy ? " · F cầm PC · E tương tác" : ""}
                {h.pc ? " · R xoay 15°" : ""}
                {h.wire ? " · Z lùi điểm" : ""}
                {h.busy ? " · Q hủy" : ""}
              </div>
            </div>
          )}
          {!hand && target && (
            <aside className="glass">
              <kbd>E</kbd>
              {label}
              {focus && (
                <>
                  <i />
                  <kbd>F</kbd>
                  {data.taken[focus] ? "Trả" : "Lấy"}{" "}
                  {focus === "crate" ? "hộp linh kiện" : "hộp carton"}
                </>
              )}
            </aside>
          )}
          {!hand && (game.hints || focus) && (
            <footer className="glass">
              {focus ? (
                <>
                  <kbd>Q</kbd>Quay lại
                </>
              ) : (
                <>
                  <span>
                    {Array.from("WASD", (s) => (
                      <kbd key={s}>{s}</kbd>
                    ))}
                  </span>
                  Di chuyển
                  <i />
                  <kbd>Shift</kbd>Chạy
                  <i />
                  <kbd>Space</kbd>Nhảy
                </>
              )}
              <i />
              <Mouse size={18} />
              {locked ? "Nhìn quanh" : "Nhấp để khóa chuột"}
              {focus ? (
                <>
                  <i />
                  <MousePointer2 size={17} />
                  Lăn để thu phóng
                </>
              ) : (
                <>
                  <i />
                  <kbd>E</kbd>Tương tác
                </>
              )}
            </footer>
          )}
        </>
      )}
      {paused && (
        <section>
          <article className="glass">
            <small>
              <Cpu size={24} /> BUILD AN AI &nbsp; / &nbsp; GARAGE
            </small>
            <h1>Tạm dừng</h1>
            <Summary game={game} />
            <div className="quality">
              <span>
                <MonitorCog size={19} /> Độ phân giải 3D
              </span>
              <div>
                {[0.75, 1, 1.5, 0].map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={game.quality === v}
                    onClick={() => {
                      game.quality = v;
                      game.resolution.cap = 1;
                      try {
                        updatePreference("quality",v);
                      } catch {}
                      game.refresh();
                    }}
                  >
                    {["Tiết kiệm", "Chuẩn", "Cao", "Tự động"][i]}
                  </button>
                ))}
              </div>
              <p>
                {game.resolution.fps > 0
                  ? game.resolution.fps.toFixed(1) + " FPS   ·   "
                  : ""}
                {game.quality === 0
                  ? "Tự giảm độ phân giải khi FPS thấp"
                  : "Giới hạn mật độ điểm ảnh ×" + game.quality}
              </p>
            </div>
            <Hints game={game} />
            <button onClick={pause}>
              <Play size={18} fill="currentColor" />
              Tiếp tục
            </button>
            <NewGame game={game} />
            <p>Nhấn Esc để quay lại</p>
          </article>
        </section>
      )}
    </>
  );
}
