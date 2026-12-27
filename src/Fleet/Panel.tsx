import { useEffect, useState, useRef } from "react";
import {
  Monitor,
  RotateCcw,
  Move3d,
  Cable,
  Power,
  Plus,
  Copy,
  Trash2,
  LayoutGrid,
  Box,
  Server,
  Wallet,
  PenLine,
  X,
  Zap,
  Activity,
  Thermometer,
  Network,
  Play,
  Pause,
  Wrench,
  Archive,
} from "lucide-react";
import type { Game } from "../Core/Game";
import { currency } from "../Economy/wallet";
import { hardware } from "../Power/diagnostic";
import { part, slots, progress } from "../Assembly/system";
import { catalog, lines, total } from "../Shop/catalog";
import { allocate } from "../Companion/compute";
import { generations } from "../Companion/config";
import { meter, portCount, blocked } from "../Infrastructure/room";
import { manage } from "../Infrastructure/actions";
import { current, selected, desks, income, profile, type Desk } from "./model";
import { numberOf } from "./layout";
import { bayCost, quote, machineCost } from "./actions";
import "./panel.css";

const money = currency.format;
type Modal =
  "rename" | "create" | "delete" | "copy" | "assign" | "transfer" | "bay";
const rate = (n: number) => "+$" + (n / 100).toFixed(2) + "/s";
const bare = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d");
export function FleetPanel({ game: g }: { game: Game }) {
  const d = g.data,
    r = d.rooms.garage,
    o = g.overview,
    f = d.fleet,
    x = selected(d),
    id = current(d),
    a = profile(d);
  const plan = allocate(d),
    metered = meter(d, plan.running);
  const [dialog, open] = useState<Modal>(),
    [name, setName] = useState(""),
    [frame, setFrame] = useState("case");
  const [query, search] = useState(""),
    [status, filter] = useState("all"),
    [order, sort] = useState("bay"),
    [level, tier] = useState("all"),
    [task, program] = useState("all");
  const [target, dest] = useState(""),
    [bay, position] = useState(-1);
  const scroll = useRef<HTMLDivElement>(null);
  const all = desks(d).sort((a, b) => a.bay - b.bay);
  const library = Object.values(f.library);
  const empty = all.filter((v) => v.id !== id && !profile(v.stored ?? d));
  const byBay = new Map(all.map((x) => [x.bay, x]));
  const vacant = Array.from({ length: f.bays }, (_, i) => i).filter(
    (i) => !byBay.has(i),
  );
  const q = quote(d, dialog === "copy", frame);
  const command = g.command;
  const mode = (list: boolean) => {
    o.list = list;

    o.message = "";
    g.refresh();
  };
  function start(type: Modal) {
    o.message = "";
    dest(type === "assign" ? library[0]?.id : empty[0]?.id);
    let number = f.next;
    const next = () => "PC " + String(number).padStart(2, "0");
    while (all.some((v) => v.name.toLowerCase() === next().toLowerCase()))
      number++;
    setName(type === "rename" ? (x?.name ?? "") : next());
    position(vacant[0] ?? f.bays);
    setFrame("case");
    open(type);
  }
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.code !== "Escape" || !dialog) return;
      e.stopImmediatePropagation();
      open(undefined);

      o.message = "";
      g.refresh();
    };
    window.addEventListener("keydown", close, true);
    return () => window.removeEventListener("keydown", close, true);
  }, [o, g, dialog]);
  useEffect(() => {
    scroll.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [id, x?.bay, o.list]);
  const action = (kind: "cable" | "socket") => {
    if (kind === "socket" && !r.outlets.includes(id)) return g.hands.power(g);

    o.message = "";
    if (
      kind === "cable" &&
      !r.cables.includes(id) &&
      r.cables.length >= portCount(r)
    )
      o.message = "Hết cổng LAN · Nâng cấp bộ chuyển mạch trong Hạ tầng.";
    else {
      if(g.online){
        if(kind==="cable"&&!r.cables.includes(id)&&!manage(d,kind,d.rooms.garage.stamp).rooms.garage.cables.includes(id))o.begin(g)
        else void g.submit({kind:"infrastructure",action:kind})
        return
      }
      g.data = manage(d, kind, Date.now());
      if (
        !(kind === "socket" ? r.outlets : r.cables).includes(id) &&
        !(
          kind === "socket"
            ? g.data.rooms.garage.outlets
            : g.data.rooms.garage.cables
        ).includes(id)
      )
        o.begin(g);
    }
    g.os.revision++;
    g.refresh();
  };
  const rows = all.map((desk) => {
    const state = desk.stored ?? d,
      { pc } = state,
      ai = profile(state),
      m = pc.mounted;
    const rig = plan.budgets[desk.id],
      unit = metered.units[desk.id],
      { tb, memory } = hardware(pc);
    const error = blocked(r, desk.id) || (ai?.running ? rig.error : "");
    const live = pc.boot.stage !== "off";
    const installing = pc.boot.drive && m[pc.boot.drive];
    const volume = installing ? state.os.volumes[installing] : undefined;
    const status = error
      ? "warn"
      : rig.active
        ? "earning"
        : live
          ? "on"
          : !pc.complete
            ? "build"
            : "off";
    const text =
      error ||
      (rig.active
        ? "Đang chạy AI"
        : !live
          ? pc.complete
            ? "Đã tắt"
            : "Đang lắp"
          : rig.online
            ? "Aurora OS"
            : pc.boot.stage === "post"
              ? "Đang POST"
              : pc.boot.stage === "fault"
                ? "Lỗi POST"
                : volume
                  ? "Cài đặt " + volume.percent + "%"
                  : "BIOS");
    const temp = desk.temperature ?? ai?.temperature ?? r.temperature;
    const parts = slots.map((k) => part(m[k]));
    const match = bare(
      [
        desk.name,
        desk.id,
        ai?.name,
        ...parts.map((p) => p && p.brand + " " + p.name + " " + p.spec),
        memory + " GB RAM",
        tb + " TB",
      ].join(" "),
    );
    return {
      desk,
      pc,
      ai,
      m,
      rig,
      unit,
      tb,
      memory,
      status,
      text,
      live,
      temp,
      match,
      price: parts.reduce((n, p) => n + (p?.price ?? 0), 0),
    };
  });
  type Row = (typeof rows)[number];
  const row = rows.find((v) => v.desk.id === id);
  const list = rows.filter(
    (v) =>
      (status === "all" ||
        v.status === status ||
        (status === "online" && v.live) ||
        (status === "offline" && !v.live)) &&
      (level === "all" ||
        (level === "low"
          ? v.rig.potential < 1
          : level === "mid"
            ? v.rig.potential >= 1 && v.rig.potential < 2
            : v.rig.potential >= 2)) &&
      (task === "all" ||
        (task === "no"
          ? !v.ai
          : v.rig.active && v.ai?.program === Number(task))) &&
      v.match.includes(bare(query.trim())),
  );
  if (order !== "bay")
    list.sort((a, b) =>
      order === "speed"
        ? b.rig.potential - a.rig.potential
        : order === "income"
          ? (b.ai?.rate ?? 0) - (a.ai?.rate ?? 0)
          : b.unit.wall - a.unit.wall,
    );
  function select(v: Desk) {
    o.list = false;
    command({ type: "select", id: v.id });
  }
  function summary(v: Row) {
    return (
      <div className="facts9">
        <div>
          CPU<b>{part(v.m.cpu)?.name ?? "—"}</b>
        </div>
        <div>
          GPU<b>{part(v.m.gpu)?.name ?? "—"}</b>
        </div>
        <div>
          RAM<b>{v.memory} GB</b>
        </div>
        <div>
          Ổ đĩa<b>{v.tb} TB</b>
        </div>
      </div>
    );
  }
  function metrics(v: Row) {
    return (
      <div className="metrics9">
        <span>
          <Zap />
          {v.unit.wall} W
        </span>
        <span>
          <Thermometer />
          {v.temp.toFixed(1)} °C
        </span>
        <span>
          <Network />
          {v.rig.net.internet
            ? v.rig.allocated.toFixed(1) + " Mbps"
            : "Mất mạng"}
        </span>
      </div>
    );
  }
  async function submit() {
    if (!dialog) return;
    const ok =
      dialog === "delete"
        ? command({ type: dialog, confirm: id })
        : dialog === "rename"
          ? command({ type: dialog, name })
          : dialog === "assign" || dialog === "transfer"
            ? command({ type: dialog, id: target })
            : dialog === "bay"
              ? command({ type: dialog })
              : command({ type: dialog, name, frame, bay });
    if (await ok) {
      open(undefined);
      mode(false);
    }
  }
  const buying = dialog === "create" || dialog === "copy";
  const charge = buying ? q.cost : dialog === "bay" ? bayCost : 0;
  const warning = r.trip
    ? "Cầu dao đã ngắt · " + r.trip + " W"
    : r.thermal
      ? "Ngắt do quá nhiệt"
      : !r.breaker
        ? "Cầu dao đang ngắt"
        : metered.warning
          ? "Gần giới hạn điện"
          : "";
  return (
    <div
      className={"fleet9 " + (o.list ? "list9" : "")}
      role="dialog"
      aria-label="Quản lý máy tính"
    >
      <div className="bar9 pane9">
        <span className="title9">
          <Server /> GARAGE <b>{all.length} PC</b>
        </span>
        <button aria-pressed={!o.list} onClick={() => mode(false)}>
          <Box />
          3D
        </button>
        <button aria-pressed={o.list} onClick={() => mode(true)}>
          <LayoutGrid />
          Danh sách
        </button>
        <button
          className="hot9"
          onClick={() => {
            o.begin(g);
            g.refresh();
          }}
        >
          Bố trí
        </button>
        <button className="infr9" onClick={() => g.show("infrastructure")}>
          <Zap />
          {metered.total} / {metered.limit} W{" "}
          <span>
            <Thermometer />
            {r.temperature.toFixed(1)} °C
          </span>
        </button>
        <div className="balance9">
          <Wallet />
          {money(d.cash)}
          <em>{rate(income(d))}</em>
        </div>
        <button className="hot9" onClick={() => start("create")}>
          <Plus />
          Tạo PC
        </button>
        <button aria-label="Đóng quản lý" onClick={() => g.show(null)}>
          <X />
        </button>
      </div>
      {(warning || g.saveFailed || o.message) && !dialog && (
        <button className="msg9" onClick={() => g.show("infrastructure")}>
          {g.saveFailed ? "Chưa lưu được dữ liệu" : o.message || warning}
        </button>
      )}
      {o.list ? (
        <div className="directory9 pane9">
          <div className="filters9">
            <input
              aria-label="Tìm cấu hình"
              placeholder="Tên PC, AI, CPU, GPU, DDR…"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Trạng thái"
              value={status}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="all">Mọi trạng thái</option>
              <option value="online">Bật nguồn</option>
              <option value="offline">Tắt nguồn</option>
              <option value="earning">Đang chạy AI</option>
              <option value="warn">Cần xử lý</option>
              <option value="build">Đang lắp</option>
            </select>
            <select
              aria-label="Hiệu năng"
              value={level}
              onChange={(e) => tier(e.target.value)}
            >
              <option value="all">Mọi hiệu năng</option>
              <option value="low">Dưới 1×</option>
              <option value="mid">1× đến dưới 2×</option>
              <option value="high">Từ 2×</option>
            </select>
            <select
              aria-label="AI đang chạy"
              value={task}
              onChange={(e) => program(e.target.value)}
            >
              <option value="all">Mọi AI</option>
              <option value="no">Chưa gán AI</option>
              {generations.map((v, i) => (
                <option key={i} value={i}>
                  {v.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Thứ tự"
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              <option value="bay">Theo vị trí</option>
              <option value="income">Thu nhập cao</option>
              <option value="speed">Hiệu năng cao</option>
              <option value="power">Công suất cao</option>
            </select>
          </div>
          <div className="cards9">
            {list.map((v) => (
              <button
                key={v.desk.id}
                data-machine={v.desk.id}
                aria-pressed={id === v.desk.id}
                onClick={() => select(v.desk)}
              >
                <div className="name9">
                  {v.m.frame ? (
                    <img alt="" src={"./catalog/" + v.m.frame + ".webp"} />
                  ) : (
                    <Box />
                  )}
                  <div>
                    <strong>{v.desk.name}</strong>
                    <span className={v.status}>
                      {numberOf(v.desk.bay)} · {v.text}
                    </span>
                  </div>
                </div>
                {summary(v)}
                {metrics(v)}
                <div className="ai9">
                  <Activity />
                  {v.ai?.name ?? "Chưa gán AI"} <em>{rate(v.ai?.rate ?? 0)}</em>
                </div>
                <small>
                  {part(v.m.frame)?.name ?? "Bàn trống"} · Hiệu năng{" "}
                  {v.rig.potential.toFixed(2)}×
                </small>
              </button>
            ))}
            {!list.length && <p>Không tìm thấy máy phù hợp.</p>}
          </div>
        </div>
      ) : (
        <>
          <div className="top9">
            <button
              className="pane9"
              title="Đặt lại camera"
              onClick={() => o.home(g)}
            >
              <RotateCcw />
              Đặt lại góc
            </button>
            <button className="pane9" onClick={() => start("bay")}>
              <Plus />
              Vị trí · {money(bayCost)}
            </button>
          </div>
          {row && x ? (
            <div className="detail9 pane9" key={id}>
              <small>
                PC {numberOf(x.bay)} ·{" "}
                {d.workshop!.places[id].support < 0
                  ? "SÀN"
                  : d.workshop!.places[id].support === 0
                    ? "BÀN"
                    : "KỆ " + numberOf(d.workshop!.places[id].support)}
                　 /　{" "}
                {row.pc.complete
                  ? "ĐÃ LẮP ĐỦ"
                  : progress(row.pc).filter(Boolean).length + " / 9 LINH KIỆN"}
              </small>
              <div className="name9">
                <h2>{x.name}</h2>
                <button aria-label="Đổi tên" onClick={() => start("rename")}>
                  <PenLine />
                </button>
              </div>
              <div className={"state9 " + row.status}>
                <i />
                {row.text}
                <b>{row.rig.potential.toFixed(2)}×</b>
              </div>
              {summary(row)}
              {metrics(row)}
              <div className="buttons9">
                <button
                  title="Lắp ráp và nâng cấp linh kiện trong PC Builder"
                  className="hot9"
                  onClick={() => g.builder()}
                >
                  <Wrench />
                  Vào máy
                </button>
                <button onClick={() => command({ type: "power" })}>
                  <Power />
                  {row.live ? "Tắt máy" : "Bật máy"}
                </button>
              </div>
              <button
                className="wide9"
                title={
                  row.rig.online
                    ? "Mở Desktop Aurora OS của máy đang chọn"
                    : "Hãy bật máy và cài Aurora OS trước"
                }
                disabled={!row.rig.online}
                onClick={() => g.desktop()}
              >
                <Monitor /> Bàn làm việc
              </button>
              {!row.rig.online && (
                <button className="wide9" onClick={() => g.builder(true)}>
                  <Cable />
                  Dây, nguồn & BIOS
                </button>
              )}
              <div className="group9">
                <div className="ai9">
                  <Activity />
                  {a?.name ?? "AI Core"} <em>{rate(a?.rate ?? 0)}</em>
                </div>
                <p>
                  {a
                    ? "Gen " +
                      a.gen +
                      " · " +
                      generations[a.program].name +
                      (a.running ? "" : " · Tạm dừng")
                    : "Tạo AI trên Aurora OS hoặc gán từ thư viện."}
                </p>
                {a ? (
                  <div className="buttons9">
                    <button
                      onClick={() =>
                        command({ type: a.running ? "pause" : "run" })
                      }
                    >
                      {a.running ? (
                        <>
                          <Pause />
                          Dừng AI
                        </>
                      ) : (
                        <>
                          <Play />
                          Chạy AI
                        </>
                      )}
                    </button>
                    <button
                      disabled={a.running || !empty.length}
                      onClick={() => start("transfer")}
                    >
                      Chuyển
                    </button>
                    <button
                      title="Cất vào thư viện AI"
                      aria-label="Cất AI"
                      disabled={a.running}
                      onClick={() => command({ type: "store" })}
                    >
                      <Archive />
                    </button>
                  </div>
                ) : (
                  !!library.length && (
                    <button className="wide9" onClick={() => start("assign")}>
                      <Archive />
                      Gán AI · {library.length} trong thư viện
                    </button>
                  )
                )}
              </div>
              <div className="buttons9">
                <button
                  aria-pressed={r.outlets.includes(id)}
                  onClick={() => action("socket")}
                >
                  <Cable />
                  {r.outlets.includes(id) ? "Đã cắm điện" : "Cắm điện"}
                </button>
                <button
                  aria-pressed={r.cables.includes(id)}
                  onClick={() => action("cable")}
                >
                  <Network />
                  {r.cables.includes(id) ? "Đã cắm LAN" : "Cắm LAN"}
                </button>
              </div>
              <button
                className="wide9"
                onClick={() => g.show("infrastructure")}
              >
                <Zap />
                Hạ tầng · {r.cables.length}/{portCount(r)} cổng LAN
              </button>
              <div className="buttons9 bottom9">
                <button
                  onClick={() => {
                    o.begin(g);
                    o.editor.carry(g);
                    o.message = "";
                    g.refresh();
                  }}
                >
                  <Move3d />
                  Cầm PC
                </button>
                <button disabled={!row.m.frame} onClick={() => start("copy")}>
                  <Copy />
                  Sao chép
                </button>
                <button
                  className="danger9"
                  title="Xóa máy"
                  aria-label="Xóa máy"
                  onClick={() => start("delete")}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
          ) : (
            <div className="detail9 pane9">
              <h2>Garage trống</h2>
              <p>Tạo PC để đặt máy lên bàn.</p>
              <button className="hot9" onClick={() => start("create")}>
                Tạo máy đầu tiên
              </button>
            </div>
          )}
          <div className="strip9 pane9">
            <div className="label9">
              Kéo để xoay · Cuộn để zoom · Nhấp chọn máy
              <b>{f.bays} vị trí</b>
            </div>
            <div ref={scroll} className="bays9">
              {Array.from({ length: f.bays }, (_, i) => {
                const v = byBay.get(i);
                return (
                  <button
                    key={i}
                    data-bay={i}
                    aria-pressed={x?.bay === i}
                    disabled={!v}
                    onClick={() => {
                      if (v) select(v);
                    }}
                  >
                    <b>{numberOf(i)}</b>
                    {v?.name ?? "Trống"}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
      {dialog && (
        <div className="veil9" onKeyDown={(e) => e.stopPropagation()}>
          <form
            className="pane9"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <small>GARAGE　 /　 {x?.name ?? "01"}</small>
            <h2>
              {
                {
                  create: "Tạo PC",
                  copy: "Sao chép cấu hình",
                  rename: "Đổi tên máy",
                  delete: "Xóa " + x?.name + "?",
                  assign: "Gán AI",
                  transfer: "Chuyển AI",
                  bay: "Thêm vị trí",
                }[dialog]
              }
            </h2>
            {(buying || dialog === "rename") && (
              <label>
                Tên máy
                <input
                  required
                  autoFocus
                  maxLength={32}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            {dialog === "create" && (
              <label>
                Case
                <select
                  value={frame}
                  onChange={(e) => setFrame(e.target.value)}
                >
                  {catalog
                    .filter((p) => p.type === "Case")
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ·{" "}
                        {d.stock[p.id] ? "Có trong kho" : money(p.price)}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {buying && (
              <>
                <label>
                  Vị trí
                  <select
                    value={bay}
                    onChange={(e) => position(Number(e.target.value))}
                  >
                    {(vacant.length ? vacant : [f.bays]).map((i) => (
                      <option key={i} value={i}>
                        {numberOf(i)} ·{" "}
                        {i === 0
                          ? "Bàn làm việc"
                          : i === f.bays
                            ? "Kệ mới"
                            : "Ô trống"}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  Khởi tạo {money(machineCost)} · Vị trí {money(q.extra)} · Mua
                  linh kiện {money(total(q.missing))}
                </p>
                <div className="receipt9">
                  {[
                    ...lines(q.used).map(
                      (p) => p.qty + " × " + p.name + " · Từ kho",
                    ),
                    ...lines(q.missing).map(
                      (p) =>
                        p.qty + " × " + p.name + " · " + money(p.price * p.qty),
                    ),
                  ].map((s) => (
                    <div key={s}>{s}</div>
                  ))}
                </div>
                <p>
                  {dialog === "copy"
                    ? "Sao chép linh kiện và dây bên trong case. Mua dây điện và Ethernet ở cửa hàng, nối trong Bố trí rồi cài lại OS."
                    : "Mở Builder để lắp linh kiện. Mua dây điện và Ethernet, sau đó chọn Bố trí để kết nối."}{" "}
                  {r.cables.length >= portCount(r) &&
                    "Hết cổng LAN, cần nâng cấp hạ tầng."}
                </p>
              </>
            )}
            {dialog === "delete" && (
              <p>
                Linh kiện đã lắp sẽ trở về kho. AI được dừng và cất vào thư
                viện. Hệ điều hành và dữ liệu AI Lab trên máy này sẽ bị xóa vĩnh
                viễn. Không hoàn lại phí tạo máy.
              </p>
            )}
            {dialog === "bay" && (
              <p>
                Mở vị trí {numberOf(f.bays)} trên kệ. Có thể đặt máy mới hoặc di
                chuyển máy đang có.
              </p>
            )}
            {dialog === "assign" && (
              <label>
                AI trong thư viện
                <select value={target} onChange={(e) => dest(e.target.value)}>
                  {library.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} · Gen {v.gen}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {dialog === "transfer" && (
              <label>
                Chuyển {a?.name} đến
                <select value={target} onChange={(e) => dest(e.target.value)}>
                  {empty.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {(o.message || charge > d.cash) && (
              <p role="alert">
                {o.message || "Thiếu " + money(charge - d.cash)}
              </p>
            )}
            <div className="buttons9">
              <button
                type="button"
                onClick={() => {
                  open(undefined);
                  o.message = "";
                }}
              >
                Hủy
              </button>
              <button
                type="submit"
                data-poor={charge > d.cash}
                disabled={charge > d.cash}
                className={dialog === "delete" ? "danger9" : "hot9"}
              >
                {dialog === "delete" ? "Xác nhận xóa" : "Xác nhận"}
                {charge > 0 && " · " + money(charge)}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
