import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import {
  X,
  Users,
  MessagesSquare,
  LogOut,
  Warehouse,
  Globe2,
  LockKeyhole,
  ChevronRight,
  UserRound,
  Hand,
  PartyPopper,
  Wrench,
  ThumbsUp,
  History,
  ArrowLeft,
  DoorOpen,
} from "lucide-react";
import { emotes, type Profile, type Member } from "./protocol";
import { message } from "./api";
import type { GameDataService } from "./GameDataService";
import { CharacterEditor } from "./Account";
import { Chip, Directory, Messages, type Mode } from "./Social";
import { status } from "./public";
import { currency } from "../Economy/wallet";
type Receipt = {
  kind: string;
  delta_cents: string;
  balance_cents: string;
  created_at: string;
  revision: string;
};
const names: Record<string, string> = {
  buy: "Mua hàng",
  outlet: "Ổ điện",
  pulse: "Thu nhập AI",
  reset: "Chơi mới",
  new: "Mở Garage",
  import: "Nhập v23",
  infrastructure: "Hạ tầng",
  fleet: "Quản lý PC",
  contract: "Hợp đồng",
  ai: "AI Core",
  mail: "Aurora Mail",
  install: "Lắp linh kiện",
  collect: "Nhận hàng",
  remove: "Tháo linh kiện",
  lighting: "Ánh sáng",
  plug: "Cắm dây",
  unplug: "Rút dây",
  lift: "Nhấc PC",
  place: "Đặt PC",
  lamp: "Đèn bàn",
  cover: "Vỏ case",
  internal: "Đấu dây",
  drive: "Ổ đĩa",
  desktop: "Aurora OS",
  os: "Cài hệ điều hành",
  power: "Power",
  psu: "Nguồn",
  lab: "AI Lab",
};
function Ledger({ s }: { s: GameDataService }) {
  const [rows, set] = useState<Receipt[]>([]),
    [more, has] = useState(true),
    [failure, warn] = useState("");
  async function load(before?: string) {
    try {
      const list = await s.api.request<Receipt[]>("/history" + (before ? "?before=" + before : ""));
      set((rows) => [...rows, ...list]);
      has(list.length === 40);
    } catch (e) {
      warn(message(e));
    }
  }
  useEffect(() => {
    void load();
  }, [s]);
  return (
    <>
      {rows.map((row) => (
        <div key={row.revision} className="ow-entry">
          <div>
            {names[row.kind.split(".")[0]] ?? row.kind}
            <small>{new Date(row.created_at).toLocaleString("vi-VN")}</small>
          </div>
          <div>
            {+row.delta_cents > 0 ? "+" : ""}
            {currency.format(+row.delta_cents / 100)}
            <small>Còn {currency.format(+row.balance_cents / 100)}</small>
          </div>
        </div>
      ))}
      {failure && <p role="alert">{failure}</p>}
      {more && rows.length > 0 && (
        <button onClick={() => void load(rows.at(-1)?.revision)}>Xem thêm</button>
      )}
    </>
  );
}
type Tab = "room" | "people" | "chat" | "edit" | "ledger";
export function Overlay({ service: s, exit }: { service: GameDataService; exit: () => void }) {
  const [tab, open] = useState<Tab>(),
    [to, recipient] = useState<Member>(),
    [search, directory] = useState<{ mode: Mode; focus?: Member }>({ mode: "all" });
  const [error, warn] = useState(""),
    [alert, toast] = useState(""),
    [updating, lock] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    locked = useRef(false);
  const handle = (next?: Tab) => {
    if (next && !s.overlay) {
      locked.current = !!document.pointerLockElement;
      if (locked.current) document.exitPointerLock();
    }
    s.overlay = !!next;
    open(next);
    warn("");
    if (!next && locked.current)
      document
        .querySelector("main canvas")
        ?.requestPointerLock()
        ?.catch(() => {});
  };
  const people = (mode: Mode, focus?: Member) => {
    directory({ mode, focus });
    handle("people");
  };
  const chat = (m?: Member) => {
    recipient(m);
    handle("chat");
  };
  useSyncExternalStore(s.subscribe, s.stamp);
  const info = s.info!,
    own = s.owner === s.profile.id;
  const panel = !!tab;
  const last = s.messages.at(-1);
  useEffect(() => {
    if (!last || last.sender === s.profile.id || tab === "chat") return;
    toast((last.recipient ? "Tin riêng · " : "") + last.username + "　" + last.body);
    const timer = setTimeout(() => toast(""), 4800);
    return () => clearTimeout(timer);
  }, [last]);
  useEffect(() => {
    if (!s.social) return;
    toast("Danh sách bạn bè hoặc lời mời vừa thay đổi.");
    const timer = setTimeout(() => toast(""), 4800);
    return () => clearTimeout(timer);
  }, [s.social]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Escape" && panel) {
        e.preventDefault();
        e.stopImmediatePropagation();
        handle();
        return;
      }
      if (
        panel ||
        document.querySelector("dialog[open]") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (e.key === "Tab" || (!s.inMenu && e.key === "Enter") || (e.key === "Escape" && !own)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) e.key === "Enter" ? chat() : handle("room");
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [s, panel, own]);
  async function toggle() {
    const { id, ...v } = s.profile;
    lock(true);
    try {
      s.profile = await s.api.request<Profile>("/profile", { ...v, publicAccess: !v.publicAccess });
      s.changed();
    } catch (e) {
      warn(message(e));
    } finally {
      lock(false);
    }
  }
  const tabNames = {
    room: "Phòng",
    people: "Cộng đồng",
    chat: "Trò chuyện",
    edit: "Hồ sơ",
    ledger: "Lịch sử",
  };
  const nav = () => s.navigate?.(s.owner ? undefined : s.profile.id);
  return (
    <div className="ow ow-hud">
      {!panel && (
        <>
          {!own && (
            <>
              <button className="ow-location" onClick={() => handle("room")}>
                <i />
                <div>
                  {s.visiting ? "Garage · " + info.label : info.label}
                  <small>
                    {s.visiting ? "Khách tham quan" : "Khu công nghệ"}　·　{info.members.length}/
                    {info.capacity}
                  </small>
                </div>
                <ChevronRight />
              </button>
              <button className="ow-travel" onClick={nav}>
                {s.visiting ? <Globe2 /> : <Warehouse />}
                {s.visiting ? "Về khu chung" : "Garage của tôi"}
              </button>
              <div className="ow-crosshair" />
              {s.near && (
                <button onClick={nav} className="ow-near">
                  <kbd>E</kbd> Vào Garage
                </button>
              )}
            </>
          )}
          {(!own || !s.inMenu) && (
            <div className="ow-dock">
              <button aria-label="Cộng đồng" onClick={() => handle("room")}>
                <Users />
                {info.members.length}
                <kbd>Tab</kbd>
              </button>
              <button aria-label="Trò chuyện" onClick={() => chat()}>
                <MessagesSquare />
              </button>
            </div>
          )}
          {alert && !s.inMenu && (
            <button
              className="ow-toast"
              onClick={() => (last?.recipient ? people("messages") : chat())}
            >
              {alert}
            </button>
          )}
        </>
      )}
      <dialog
        ref={dialog}
        className={tab === "edit" ? "ow-panel ow-edit" : "ow-panel"}
        onCancel={(e) => {
          e.preventDefault();
          handle();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) handle();
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="ow-wrap">
          <div className="ow-title">
            {tab === "edit" || tab === "ledger" ? (
              <button className="ow-icon" onClick={() => handle("room")}>
                <ArrowLeft />
              </button>
            ) : null}
            <h2>{tab && tabNames[tab]}</h2>
            <button className="ow-icon" aria-label="Đóng" onClick={() => handle()}>
              <X />
            </button>
          </div>
          {tab !== "edit" && tab !== "ledger" && (
            <nav>
              {(["room", "people", "chat"] as const).map((k) => (
                <button
                  key={k}
                  aria-pressed={tab === k}
                  onClick={() =>
                    k === "people" ? people("all") : k === "chat" ? chat() : handle(k)
                  }
                >
                  {tabNames[k]}
                </button>
              ))}
            </nav>
          )}
          {tab === "room" && (
            <>
              <div className="ow-player">
                <Chip member={s.profile} />
                <div>
                  {s.profile.username}
                  <small>{s.profile.publicAccess ? "Garage công khai" : "Garage riêng tư"}</small>
                </div>
                <button className="ow-icon" title="Hồ sơ" onClick={() => handle("edit")}>
                  <UserRound />
                </button>
              </div>
              <button className="ow-primary ow-cta" onClick={nav}>
                {s.owner ? <Globe2 /> : <Warehouse />}
                {s.owner ? "Về khu chung" : "Garage của tôi"}
              </button>
              <div className="ow-actions">
                <button onClick={() => people("public")}>
                  <DoorOpen />
                  Ghé Garage
                </button>
                <button onClick={() => people("invites")}>Lời mời</button>
              </div>
              <h3>
                {s.owner ? "Garage · " + info.label : info.label}　{info.members.length}/
                {info.capacity}
              </h3>
              {s.visiting && <p>Bạn có thể đi lại, xem thiết bị và trò chuyện tại đây.</p>}
              {info.members
                .filter((m) => m.id !== s.profile.id)
                .map((m) => (
                  <button className="ow-player" key={m.id} onClick={() => people("all", m)}>
                    <Chip member={m} />
                    <div>
                      {m.username}
                      {m.id === s.owner && <small>Chủ Garage</small>}
                    </div>
                    <ChevronRight />
                  </button>
                ))}
              {info.members.length === 1 && <p>Hiện chỉ có bạn trong phòng.</p>}
              <div className="ow-gestures">
                {[Hand, PartyPopper, ThumbsUp, Wrench].map((Icon, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      s.emote(emotes[i]);
                      handle();
                    }}
                  >
                    <Icon />
                    {["Chào", "Vui", "Gật đầu", "Làm việc"][i]}
                  </button>
                ))}
              </div>
              {s.visiting && (
                <>
                  <h3>Hoạt động công khai</h3>
                  {!info.members.some((x) => x.id === s.owner) && (
                    <p>Chủ Garage đang ở nơi khác. Đây là trạng thái lưu lần cuối.</p>
                  )}
                  <ul className="ow-stations">
                    {Object.entries(s.activity).map(([id, a]) => (
                      <li key={id}>
                        <span>{s.state.fleet.byId[id]?.name}</span>
                        <strong data-active={a.online || (a.progress !== null && !a.paused)}>
                          {status(a)}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h3>Garage của tôi</h3>
              <button className="ow-line" disabled={updating} onClick={toggle}>
                {s.profile.publicAccess ? <Globe2 /> : <LockKeyhole />}
                {s.profile.publicAccess ? "Đặt về riêng tư" : "Mở cửa công khai"}
              </button>
              <button className="ow-line" onClick={() => handle("ledger")}>
                <History />
                Lịch sử giao dịch
              </button>
              <button className="ow-line" onClick={exit}>
                <LogOut />
                Đăng xuất
              </button>
            </>
          )}
          {tab === "people" && (
            <Directory
              key={search.mode + search.focus?.id}
              initial={search}
              service={s}
              chat={chat}
            />
          )}
          {tab === "chat" && (
            <Messages
              key={to?.id}
              service={s}
              to={to}
              choose={(m) => (m ? people("messages") : chat())}
            />
          )}
          {tab === "edit" && (
            <CharacterEditor
              profile={s.profile}
              api={s.api}
              done={(p) => {
                s.profile = p;
                handle("room");
              }}
              back={() => handle("room")}
            />
          )}
          {tab === "ledger" && <Ledger s={s} />}
          {error && <p role="alert">{error}</p>}
        </div>
      </dialog>
    </div>
  );
}
