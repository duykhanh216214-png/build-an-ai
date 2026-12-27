import { selected } from "../Fleet/model";
import { Hardware } from "./Hardware";
import {
  Orbit,
  RotateCcw,
  Wrench,
  Eye,
  Zap,
  CircleDollarSign,
} from "lucide-react";
import { estimateWatts } from "../Companion/compute";
import { palette } from "../Assembly/StudioLights";
import { currency } from "../Economy/wallet";
import { PowerHud } from "./PowerHud";
import { Cable } from "lucide-react";
import {
  Box,
  Check,
  Circle,
  ChevronRight,
  Layers,
  Lightbulb,
  PackageOpen,
  Undo2,
} from "lucide-react";
import { lines } from "../Shop/catalog";
import {
  destinations,
  labels,
  part,
  progress,
  slots,
  type Slot,
} from "../Assembly/system";
import type { Game } from "../Core/Game";
import "./bench.css";
export function BenchHud({ game: g }: { game: Game }) {
  if (g.supply.panel) return <PowerHud game={g} />;
  const b = g.bench,
    { pc, stock } = g.data,
    m = pc.mounted;
  const st = g.studio,
    focus = part(m[st.solo ?? "frame"]);
  const value = slots.reduce((a, k) => a + (part(m[k])?.price ?? 0), 0);
  const back = () => {
    st.close();
    g.refresh();
  };
  const items = lines(stock).filter((p) => p.type !== "Dây Garage");
  const held = part(b.held);
  const tasks = progress(pc);
  const percent = Math.round(
    (100 * tasks.filter(Boolean).length) / tasks.length,
  );
  const board = part(m.board);
  const frame = part(m.frame);
  const ram = [part(m.ram1), part(m.ram2)].reduce(
    (n, p) => n + (p?.type === "RAM" ? p.sticks : 0),
    0,
  );
  const ok = held && b.aimed && !b.reason(g);
  const staged = b.staged(g);
  const hint =
    b.error ||
    (held
      ? ok
        ? "E · Lắp " + held.name
        : b.reason(g)
      : b.overTray
        ? "E · Cầm " + staged?.name
        : b.hint ||
          (!m.frame
            ? items.some((p) => p.type === "Case")
              ? "Chọn case để đặt lên bàn"
              : "Mua case trong cửa hàng"
            : !pc.open
              ? "C · Mở nắp để lắp linh kiện"
              : "Chọn linh kiện rồi đưa đến vị trí lắp"));
  function row(slot: Slot) {
    const p = part(m[slot]);
    return (
      <div
        className={"slotRow" + (p ? " installed03" : "")}
        key={slot + (p?.id ?? "")}
      >
        <button
          data-focus={slot}
          aria-pressed={st.active && (st.solo ?? "frame") === slot}
          className={p ? "fitted" : ""}
          disabled={!p || !!held}
          title={p ? "Xem " + p.name : labels[slot]}
          onClick={() => st.focus(g, slot)}
        >
          {p ? <Check /> : <Circle />}
          <div>
            {labels[slot]}
            {p && <small>{p.name}</small>}
          </div>
          {!p && (
            <em>
              {slot === "fan" && frame?.type === "Case"
                ? "Có sẵn ×" + frame.included
                : slot === "fan" ||
                    slot === "pad" ||
                    slot === "nic" ||
                    slot === "ram2" ||
                    (slot === "ram1" && ram > 0) ||
                    (["sata", "hdd", "m2"].includes(slot) &&
                      (m.hdd || m.sata || m.m2))
                  ? "Tùy chọn"
                  : "Trống"}
            </em>
          )}
        </button>
        {p && (
          <button
            className="eject"
            title={"Tháo " + p.name}
            disabled={!!held}
            onClick={() => b.detach(g, slot)}
          >
            <Undo2 />
          </button>
        )}
      </div>
    );
  }
  return (
    <div className={"bench builder" + (st.active ? " studio" : "")}>
      <div className="mode glass">
        <strong>PC BUILDER</strong>
        {g.data.fleet.bays > 1 && (
          <button onClick={() => g.show("fleet")}>
            {selected(g.data)?.name.slice(0, 16)} · M
          </button>
        )}
        {m.frame && !held && (
          <>
            <button aria-pressed={!st.active} onClick={back}>
              <Wrench /> Lắp ráp
            </button>
            <button aria-pressed={st.active} onClick={() => st.focus(g)}>
              <Orbit /> Xem 360°
            </button>
            <kbd>Z</kbd>
          </>
        )}
      </div>
      <div className="tray glass">
        {st.active && focus && (
          <div className="inspect" key={focus.id}>
            <small>{st.solo ? focus.type : "THÙNG MÁY"}</small>
            <h3>{focus.name}</h3>
            <p>{focus.spec}</p>
            <b>{currency.format(focus.price)}</b>
            <button className="buy" onClick={() => st.focus(g)}>
              <RotateCcw />
              {st.solo ? "Toàn bộ PC" : "Đặt lại góc"} <kbd>R</kbd>
            </button>
            {!pc.open && !st.solo && (
              <button
                className="buy"
                id="glassToggle"
                onClick={() => {
                  st.removed = !st.removed;
                  g.refresh();
                }}
              >
                <Eye />
                {st.removed ? "Hiện kính" : "Ẩn kính"}
              </button>
            )}
            <button
              className="buy finish"
              onClick={() => {
                if(g.online){void g.submit({kind:"lighting",rgb:st.rgb,graphite:!st.graphite},()=>st.finish());return}
                st.finish();
                g.refresh();
              }}
            >
              Vỏ máy · {st.graphite ? "Graphite" : "Frost"} ↔
            </button>
            <p>RGB · {pc.boot.stage === "off" ? "Đang tắt" : "Đang bật"}</p>
            <div className="swatches">
              {palette.map((c, i) => (
                <button
                  key={c}
                  title={
                    ["Băng", "Tím", "Hồng", "Cam", "Ngọc", "Chuyển màu"][i]
                  }
                  style={{
                    background:
                      i === 5 ? "conic-gradient(#f7a,#ff9,#6df,#a7f,#f7a)" : c,
                  }}
                  aria-pressed={i === st.rgb}
                  onClick={() => {
                    if(g.online){void g.submit({kind:"lighting",rgb:i,graphite:st.graphite},()=>st.lighting(i));return}
                    st.lighting(i);
                    g.refresh();
                  }}
                />
              ))}
            </div>
          </div>
        )}
        <h2>
          <PackageOpen />
          Linh kiện
        </h2>
        <p>Trỏ vào món đồ và nhấn E</p>
        <div className="benchList">
          {items
            .sort(
              (a, b) => Number(b.type === "Case") - Number(a.type === "Case"),
            )
            .map((p) => (
              <button
                key={p.id}
                className={held?.id === p.id ? "chosen" : ""}
                data-part={p.id}
                onMouseEnter={() => {
                  b.hover = p.id;
                  if (p.type !== "Case" && !b.held) {
                    b.selected = p.id;
                    b.error = "";
                    g.refresh();
                  }
                }}
                onMouseLeave={() => {
                  if (b.hover === p.id) b.hover = undefined;
                }}
                onClick={() => b.choose(g, p.id)}
              >
                <Hardware part={p} />
                <div>
                  <small style={{ color: p.color }}>{p.type}</small>
                  {p.name}
                </div>
                <em>×{p.qty}</em>
              </button>
            ))}
          {!items.length && <p>Kho linh kiện trống</p>}
        </div>
        <button className="buy" onClick={() => g.show("shop")}>
          Mua linh kiện
          <ChevronRight />
        </button>
      </div>
      <div className="build glass">
        {pc.boot.stage !== "off" && (
          <button
            className="buy"
            style={{ marginBottom: 8 }}
            onClick={() => g.supply.key(g, "F2")}
          >
            Màn hình<kbd>F2</kbd>
          </button>
        )}
        <button
          className="buy wireMode"
          style={{ margin: "0 0 12px" }}
          onClick={() => g.supply.open(g)}
        >
          <Cable />
          Dây & nguồn<kbd>V</kbd>
        </button>
        <h2>
          <Layers />
          Cấu hình <b>{percent}%</b>
        </h2>
        <progress max="100" value={percent} />
        <p>
          {pc.complete
            ? "Đã lắp đủ"
            : m.board
              ? "Tương thích"
              : "Chờ mainboard"}{" "}
          · RAM {ram}/{board?.type === "Mainboard" ? board.slots : 4}
        </p>
        <div className="totals">
          <span title="Giá cấu hình">
            <CircleDollarSign size={16} />
            {currency.format(value)}
          </span>
          <span title="Công suất ước tính">
            <Zap size={15} />
            {frame ? estimateWatts(pc) : 0} W
          </span>
        </div>
        <div className="benchList">{slots.map(row)}</div>
        <p>Chọn để xem · ↶ để tháo</p>
      </div>
      {pc.complete && (
        <div className="done glass">
          <Check />
          {pc.boot.stage === "off"
            ? "Đã lắp đủ · V để kiểm tra nguồn"
            : "Tương thích · Đang hoạt động"}
        </div>
      )}
      {held &&
        destinations(held)
          .filter((s) => !m[s])
          .map((s) => (
            <div
              key={s}
              id={"snap-" + s}
              className={"snap " + (b.aimed === s ? (ok ? "good" : "bad") : "")}
            />
          ))}
      <div
        className={"tip glass " + (b.error ? "warn" : ok ? "valid" : "")}
        role="status"
      >
        {g.saveFailed
          ? "Không thể lưu tiến trình"
          : b.busy
            ? "Đang thao tác…"
            : b.error ||
              (st.active
                ? "Kéo để xoay   ·   Chuột phải để dịch   ·   Cuộn để zoom"
                : hint)}
      </div>
      <footer className="glass">
        {held ? (
          <>
            <kbd>E</kbd>Lắp
            <i />
            <kbd>R</kbd>Xoay
            <i />
            <kbd>X</kbd>Trả lại
          </>
        ) : (
          <>
            <button onClick={() => b.key(g, "KeyL")}>
              <Lightbulb />
              {g.data.lamp ? "Tắt" : "Bật"} đèn bàn<kbd>L</kbd>
            </button>
            {m.frame && (
              <>
                <i />
                <button onClick={() => b.toggle(g)}>
                  <Box />
                  {pc.open ? "Đóng nắp" : "Mở nắp"}
                  <kbd>C</kbd>
                </button>
              </>
            )}
          </>
        )}
        <i />
        <button
          onClick={() => {
            g.supply.leave(g);
          }}
        >
          <kbd>Q</kbd>Rời bàn
        </button>
      </footer>
    </div>
  );
}
