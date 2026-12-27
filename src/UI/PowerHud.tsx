import { primary } from "../Companion/manager";
import {
  Cable,
  Check,
  Power,
  Monitor,
  ShieldCheck,
  TriangleAlert,
  ArrowLeft,
  HardDrive,
  Bolt,
} from "lucide-react";
import type { Game } from "../Core/Game";
import { available, ports } from "../Power/ports";
import { check, hardware } from "../Power/diagnostic";
import { part } from "../Assembly/system";
import "./power.css";
export function PowerHud({ game: g }: { game: Game }) {
  const {
    supply: s,
    data: { pc },
    bench: b,
  } = g;
  const {
    boot: { stage, psu, wires },
    mounted: m,
  } = pc;
  const list = available(pc);
  const running = stage !== "off";
  const { errors } = check(pc);
  const disk = g.os.volume(g),
    installed = disk?.percent === 100;
  const text = {
    off: psu ? "Đang chờ Power" : "Chưa cấp nguồn",
    post: "Đang kiểm tra POST",
    bios: "POST thành công",
    fault: "POST dừng",
    ready: installed
      ? "Aurora OS"
      : disk
        ? "Đang cài " + disk.percent + "%"
        : "Sẵn sàng cài HĐH",
  }[stage];
  const hint = g.saveFailed
    ? "Không thể lưu trên thiết bị"
    : s.message ||
      (!m.frame
        ? "Hãy lắp case trước"
        : !pc.open && !psu
          ? "Mở nắp để nối dây"
          : psu
            ? text
            : "Chọn dây rồi nhấp vào cổng trên PC");
  if (g.view.monitor)
    return (
      <div className="bench power firmware">
        {installed &&
          !g.os.bios &&
          g.os.windows.active === 5 &&
          !g.os.windows.menu &&
          !primary(g.data) && (
            <input
              id="ai-name"
              placeholder="Ví dụ  ·  NOVA"
              aria-label="Tên AI"
              autoComplete="off"
              maxLength={32}
              defaultValue={g.personal.draft}
              onChange={(e) => {
                g.personal.draft = e.target.value;
                g.os.revision++;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.stopPropagation();
                  g.personal.action(g, "create");
                }
              }}
            />
          )}
        <footer className="glass">
          <button onClick={() => s.screen(g)}>
            <ArrowLeft />
            Về case<kbd>F2</kbd>
          </button>
          {stage === "bios" &&
            hardware(pc).disks.map((d) => (
              <button
                key={d}
                className="disk"
                onClick={() => s.selectDrive(g, d)}
              >
                <HardDrive />
                {part(m[d])?.name}
              </button>
            ))}
          {stage === "ready" && !disk && (
            <>
              <button className="disk install" onClick={() => g.os.install(g)}>
                Cài Aurora OS
              </button>
              <button onClick={() => g.os.change(g)}>Đổi ổ</button>
              <span>
                <Check />
                Đã chọn ổ đích
              </span>
            </>
          )}
          {installed && !g.os.bios && (
            <button
              className="personal-toggle"
              onClick={() => {
                g.os.windows.active === 5
                  ? g.os.windows.home()
                  : g.os.windows.open(5);
                g.os.revision++;
                g.refresh();
              }}
            >
              {g.os.windows.active === 5 ? "Desktop" : "AI Core"}
            </button>
          )}
          {installed && g.os.bios && (
            <button onClick={() => g.os.change(g)}>Đổi ổ</button>
          )}
          {installed && (
            <button
              className="disk desktop"
              onClick={() => {
                g.os.windows.home();
                g.os.bios = !g.os.bios;
                g.refresh();
              }}
            >
              {g.os.bios ? "Desktop" : "BIOS"}
            </button>
          )}
          {disk && !installed && <span>Đang cài Aurora OS</span>}
          {g.saveFailed && <span>Không thể lưu</span>}
          <button onClick={() => s.start(g)}>
            <Power />
            Tắt máy
          </button>
        </footer>
      </div>
    );
  return (
    <div className="bench power" data-stage={stage}>
      <div className="tray glass">
        <h2>
          <Cable />
          Dây kết nối
          <b>
            {wires.length}/{list.length}
          </b>
        </h2>
        <p>
          {s.selected ? "Nhấp cổng hoặc nhấn E" : "Chọn dây để cắm hoặc tháo"}
        </p>
        <div className="benchList">
          {!list.length && <p>Lắp linh kiện để hiện dây.</p>}
          {list.map((id, i) => (
            <button
              key={id}
              data-wire={id}
              className={s.selected === id ? "chosen" : ""}
              onClick={() => s.choose(g, id)}
            >
              <span style={{ color: ports[id].color }}>{i + 1}</span>
              <div>
                {ports[id].label}
                <small>{ports[id].name}</small>
              </div>
              {wires.includes(id) && <Check />}
            </button>
          ))}
        </div>
        <button className="buy" onClick={() => s.open(g, false)}>
          <ArrowLeft />
          Lắp ráp<kbd>V</kbd>
        </button>
      </div>
      <div className="build glass">
        <h2>
          <ShieldCheck />
          Kiểm tra PC
        </h2>
        <div className="inspection">
          <b>{text}</b>
          <div>
            <span>PSU</span>
            {psu ? "ON" : "OFF"}
          </div>
          <div>
            <span>Máy tính</span>
            {running ? "ON" : "OFF"}
          </div>
        </div>
        <div className="benchList">
          {errors.length ? (
            errors.map((msg, i) => (
              <div className="fault" key={i}>
                <TriangleAlert />
                {msg}
              </div>
            ))
          ) : (
            <p className="valid">Đã nhận đủ linh kiện và dây.</p>
          )}
        </div>
        <button className="buy" onClick={() => s.verify(g)}>
          Kiểm tra lại
        </button>
        <button className="buy" onClick={() => s.psu(g)}>
          {psu ? "Tắt" : "Bật"} PSU
        </button>
        <button className="buy" onClick={() => s.start(g)}>
          <Power />
          {running ? "Tắt máy" : "Bật máy"}
        </button>
      </div>
      {m.power && (
        <button
          id="pin-psu"
          title="Công tắc PSU"
          className={"switch " + (psu ? "on" : "")}
          onClick={() => s.psu(g)}
        >
          <Bolt />
          PSU
        </button>
      )}
      {m.frame && (
        <button
          id="pin-power"
          title="Nút Power trên case"
          className={"switch " + (running ? "on" : "")}
          onClick={() => s.start(g)}
        >
          <Power />
          Power
        </button>
      )}
      {pc.open &&
        !psu &&
        !b.busy &&
        list.map((k, i) => (
          <button
            key={k}
            id={"pin-" + k}
            title={ports[k].name}
            className={
              "jack " +
              (s.selected === k ? "target" : wires.includes(k) ? "linked" : "")
            }
            onMouseEnter={() => {
              s.hover = k;
            }}
            onMouseLeave={() => {
              s.hover = undefined;
            }}
            onClick={() => s.plug(g, k)}
          >
            {wires.includes(k) ? <Check /> : i + 1}
          </button>
        ))}
      <div className={"tip glass " + (s.failed ? "warn" : "")} role="status">
        {b.busy ? "Đang thao tác…" : hint}
      </div>
      <footer className="glass">
        {m.frame && (
          <button onClick={() => s.key(g, "KeyC")}>
            {pc.open ? "Đóng nắp" : "Mở nắp"}
            <kbd>C</kbd>
          </button>
        )}
        {running && (
          <button onClick={() => s.screen(g)}>
            <Monitor />
            Màn hình<kbd>F2</kbd>
          </button>
        )}
        {s.selected && (
          <button onClick={() => s.key(g, "KeyX")}>
            Trả dây<kbd>X</kbd>
          </button>
        )}
        <button onClick={() => s.leave(g)}>
          Rời bàn<kbd>Q</kbd>
        </button>
      </footer>
    </div>
  );
}
