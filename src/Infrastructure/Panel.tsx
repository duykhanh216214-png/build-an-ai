import { price } from "../Workshop/outlets";
import {
  Zap,
  Network,
  Thermometer,
  X,
  Cable,
  Power,
  ArrowUpRight,
  Building2,
} from "lucide-react";
import type { Game } from "../Core/Game";
import { current, income, selected } from "../Fleet/model";
import { allocate } from "../Companion/compute";
import { upgradePrice, portCount } from "./room";
import { primary } from "../Companion/manager";
import { currency } from "../Economy/wallet";
import { manage, type Action } from "./actions";
import {
  blocked,
  network,
  meter,
  climate,
  thermalFactor,
  limits,
  ports,
  coolers,
  equipment,
  type Device,
} from "./room";
import "./panel.css";
function read(g: Game) {
  const d = g.data,
    r = d.rooms.garage,
    a = primary(d),
    train = !!a?.rate;
  const plan = allocate(d),
    m = meter(d, plan.running),
    n = plan.budgets[current(d)]?.net ?? network(r, 0, current(d)),
    t = climate(r.temperature);
  const issue = r.trip
    ? "Quá tải " + r.trip + " W · Giảm tải rồi đóng cầu dao"
    : blocked(r, current(d)) ||
      (t === 4 && d.pc.boot.stage !== "off"
        ? "Nguy hiểm · " + (limits.delay - r.hotSeconds) + " giây đến ngắt máy"
        : m.warning
          ? "Gần giới hạn điện"
          : t >= 2
            ? "Phòng nóng · AI giảm tốc"
            : !n.internet
              ? "Mất Internet · AI ngừng thu nhập"
              : train && n.factor < 1
                ? "Nghẽn mạng · AI giảm tốc"
                : "");
  return { d, r, a, m, n, t, issue, train, plan };
}
export function Indicator({ game: g }: { game: Game }) {
  const { issue, r } = read(g);
  if (g.view.focus === "desk" && !issue) return null;
  return (
    <button
      className={"infraHint glass " + (issue ? "warn" : "")}
      onClick={() => g.show("infrastructure")}
    >
      <Building2 size={16} />
      {issue || "Hạ tầng · " + r.temperature.toFixed(1) + " °C"}
      <kbd>H</kbd>
    </button>
  );
}
function bar(used: number, cap: number) {
  return (
    <div className="meter8">
      <div
        style={{
          width: Math.min(100, (100 * used) / Math.max(1, cap)) + "%",
          background: used >= cap * 0.85 ? "#e99a35" : undefined,
        }}
      />
    </div>
  );
}
export function Infrastructure({ game: g }: { game: Game }) {
  const { d, r, a, m, n, t, issue, train, plan } = read(g);
  const bay = String((selected(d)?.bay ?? 0) + 1).padStart(2, "0");
  const installed = d.workshop?.extra?.length ?? 0;
  function act(action: Action) {
    if (action === "socket" && !r.outlets.includes(current(d)))
      return g.hands.power(g);

    if(g.online){
      if(action==="cable"&&!r.cables.includes(current(d))&&!manage(d,action,r.stamp).rooms.garage.cables.includes(current(d))){g.show("fleet");g.overview.begin(g)}
      else void g.submit({kind:"infrastructure",action})
      return
    }
    g.data = manage(g.data, action, Date.now());
    if (action === "socket" || action === "cable") {
      const key = action === "socket" ? "outlets" : "cables";
      if (
        !r[key].includes(current(d)) &&
        !g.data.rooms.garage[key].includes(current(d))
      ) {
        g.show("fleet");
        g.overview.begin(g);
      }
    }
    g.os.revision++;
    g.refresh();
  }
  const row = (key: string, value: string) => (
    <div className="line8">
      {key}
      <b>{value}</b>
    </div>
  );
  function upgrade(k: Device) {
    const item = equipment[k],
      i = r[k] + 1,
      cost = upgradePrice(r, k);
    return (
      <button
        className="up8"
        data-poor={cost > d.cash}
        disabled={!cost || cost > d.cash}
        onClick={() => act(k)}
      >
        <ArrowUpRight size={16} />
        {i > 2
          ? "+ " +
            (k === "hub" ? "8 cổng" : item.values[2] + " " + item.unit) +
            " · " +
            item.label
          : cost
            ? k === "cooling"
              ? coolers[i]
              : item.label +
                (k === "hub" ? " " + ports[i] + " cổng" : "") +
                " · " +
                item.values[i] +
                " " +
                item.unit
            : item.label + " tối đa"}
        <b>{cost ? currency.format(cost) : "✓"}</b>
      </button>
    );
  }
  const used = +plan.used.toFixed(1);
  return (
    <div className="infra8" role="dialog" aria-label="Quản lý hạ tầng">
      <div className="shell8">
        <div className="title8">
          <Building2 />
          <div>
            <small>GARAGE 01　 /　 {selected(d)?.name ?? "Trống"}</small>
            <h2>Hạ tầng phòng máy</h2>
          </div>
          <strong>{currency.format(d.cash)}</strong>
          <button aria-label="Đóng hạ tầng" onClick={() => g.show(null)}>
            <X /> Esc
          </button>
        </div>
        <div className={"state8 " + (issue ? "warn" : "")}>
          {issue || "Hệ thống ổn định"}
          <b>AI Core　+{(income(d) / 100).toFixed(2) + " $"}/s</b>
        </div>
        <div className="grid8">
          <article>
            <h3>
              <Zap />
              Điện phòng
            </h3>
            <div className="big8">
              {m.total} <small>/ {m.limit} W</small>
            </div>
            {bar(m.total, m.limit)}
            {row("Còn dư", m.spare + " W")}
            {row("PC tại ổ cắm", m.watts + " W")}
            {row("Linh kiện / PSU", m.dc + " / " + m.max + " W")}
            {row("Thiết bị khác", m.devices + " W")}
            {row("Làm mát", m.cooling + " W")}
            <button aria-pressed={r.breaker} onClick={() => act("breaker")}>
              <Power size={16} />
              Cầu dao · {r.breaker ? "Đang đóng" : "Đã ngắt"}
            </button>
            <button
              aria-pressed={r.outlets.includes(current(d))}
              onClick={() => act("socket")}
            >
              <Cable size={16} />Ổ điện {bay} ·{" "}
              {r.outlets.includes(current(d)) ? "Đã cắm" : "Chưa cắm"}
            </button>
            <p>
              Ngắt khi vượt {m.limit} W. Sau khi cấp điện lại, bật PSU và khởi
              động tại bàn.
            </p>
            <button
              data-poor={d.cash < price}
              disabled={installed >= 3 || d.cash < price}
              onClick={() => {
                g.view.setFocus(null);
                g.show(null);
                g.hands.fitting = true;
                g.refresh();
              }}
            >
              <Zap size={16} />{" "}
              {installed >= 3 ? "Đã đủ ổ phụ" : "Mua và gắn ổ điện · $" + price}{" "}
              · {installed}/3
            </button>
            {upgrade("grid")}
          </article>
          <article>
            <h3>
              <Network />
              Mạng
            </h3>
            <div className="big8">
              {used} <small>/ {plan.uplink} Mbps</small>
            </div>
            {bar(used, plan.uplink)}
            {row("Cổng đã dùng", r.cables.length + " / " + portCount(r))}
            {row("Mạng nội bộ", n.lan + " Mbps")}
            {row("Bộ định tuyến", n.router + " Mbps")}
            {row("Gói Internet", n.plan + " Mbps")}
            {row(
              "Máy này / nhu cầu",
              a
                ? (plan.budgets[current(d)]?.allocated ?? 0).toFixed(1) +
                    " / " +
                    n.demand +
                    " Mbps"
                : "Chưa có AI",
            )}
            <button
              aria-pressed={r.cables.includes(current(d))}
              onClick={() => act("cable")}
            >
              <Cable size={16} />Ổ mạng {bay} ·{" "}
              {r.cables.includes(current(d)) ? "Đã cắm" : "Chưa cắm"}
            </button>
            <button aria-pressed={r.wan} onClick={() => act("wan")}>
              <Power size={16} />
              Internet · {r.wan ? "Bật" : "Tắt"}
            </button>
            <p>
              {n.internet ? "Đã kết nối" : "Mất kết nối"} ·{" "}
              {a
                ? "Hiệu năng theo mạng " + Math.round(n.factor * 100) + "%"
                : "AI Core cần Internet"}
              <br />
              {a && n.internet && n.factor < 1
                ? "Giới hạn bởi " +
                  [
                    plan.running.size > 1 && plan.demand > plan.uplink
                      ? "chia sẻ mạng"
                      : "",
                    plan.budgets[current(d)]?.nic < n.demand ? "card mạng" : "",
                    n.lan === n.capacity ? "bộ chuyển mạch" : "",
                    n.router === n.capacity ? "bộ định tuyến" : "",
                    n.plan === n.capacity ? "gói Internet" : "",
                  ]
                    .filter(Boolean)
                    .join(" và ")
                : "AI Lab chạy tại máy."}
            </p>
            {upgrade("plan")}
            {upgrade("router")}
            {upgrade("hub")}
          </article>
          <article>
            <h3>
              <Thermometer />
              Nhiệt độ
            </h3>
            <div className="big8">
              {r.temperature.toFixed(1)} °C{" "}
              <small>
                {["Tốt", "Bình thường", "Nóng", "Quá nhiệt", "Nguy hiểm"][t]}
              </small>
            </div>
            {bar(r.temperature, limits.danger)}
            {row("Môi trường", r.ambient + " °C")}
            {row("Nhiệt phát sinh", m.heat + " W")}
            {row("Thoát nhiệt", m.vent + " W/°C")}
            {row("Công suất lạnh", m.removal + " W")}
            {row(
              "Hiệu năng theo nhiệt",
              Math.round(thermalFactor(r.temperature) * 100) + "%",
            )}
            {["Tắt làm mát", ...coolers].map((name, i) => (
              <button
                key={name}
                aria-pressed={r.mode === i - 1}
                disabled={i - 1 > r.cooling}
                onClick={() => act(i - 1)}
              >
                {name}
                <b>
                  {i
                    ? equipment.cooling.values[i - 1] *
                      (i === 3 ? 1 + r.extensions.cooling : 1)
                    : 0}{" "}
                  W
                </b>
              </button>
            ))}
            <p>
              Trên {limits.danger} °C trong {limits.delay} giây sẽ ngắt máy. Bật
              lại khi còn {limits.resume} °C hoặc thấp hơn.
            </p>
            {upgrade("cooling")}
          </article>
        </div>
        <p>
          Nâng cấp một lần bằng số dư trong game. Chọn thiết bị làm mát sau khi
          mua.
        </p>
      </div>
    </div>
  );
}
