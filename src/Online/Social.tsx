import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Send,
  MessagesSquare,
  DoorOpen,
  Search,
  ShieldAlert,
  UserPlus,
  UserMinus,
  Flag,
  LockKeyhole,
} from "lucide-react";
import type { Chat, Member, Person, SocialAction } from "./protocol";
import { message } from "./api";
import type { GameDataService } from "./GameDataService";
import { AvatarPreview } from "./scene";
import { options } from "./protocol";

export function Chip({ member }: { member: Member }) {
  return (
    <div className="ow-chip" style={{ background: options.coat[member.appearance.coat] }}>
      {member.username.slice(0, 2).toUpperCase()}
    </div>
  );
}
const modes = {
  all: "Tìm người chơi",
  friends: "Bạn bè & yêu cầu",
  invites: "Lời mời Garage",
  public: "Garage công khai",
  messages: "Tin nhắn riêng",
  blocked: "Đã chặn",
};
export type Mode = keyof typeof modes;
export function Directory({
  service: s,
  initial,
  chat,
}: {
  service: GameDataService;
  initial: { mode: Mode; focus?: Member };
  chat: (to: Member) => void;
}) {
  const [query, search] = useState(initial.focus?.username ?? ""),
    [mode, filter] = useState<Mode>(initial.mode);
  const [list, show] = useState<Person[]>([]),
    [cursor, page] = useState(0);
  const [selected, pick] = useState(initial.focus?.id ?? ""),
    [update, refresh] = useState(0);
  const [error, warn] = useState(""),
    [reason, why] = useState(""),
    [report, flag] = useState(false),
    [working, lock] = useState(false);
  const [loading, wait] = useState(true),
    [success, notice] = useState("");
  const person = list.find((x) => x.id === selected);
  useEffect(() => {
    let active = true;
    const load = () =>
      s.api
        .request<Person[]>(
          "/people?mode=" + mode + "&q=" + encodeURIComponent(query) + "&page=" + cursor,
        )
        .then((data) => {
          if (active) {
            show(data);
            warn("");
          }
        })
        .catch((e) => {
          if (active) warn(message(e));
        })
        .finally(() => {
          if (active) wait(false);
        });
    const timer = window.setTimeout(load, query ? 170 : 0),
      poll = window.setInterval(load, 8500);
    return () => {
      active = false;
      clearTimeout(timer);
      clearInterval(poll);
    };
  }, [s, s.social, query, mode, update, cursor]);
  async function act(target: Person, action: SocialAction) {
    if (working) return;
    lock(true);
    warn("");
    notice("");
    try {
      await s.api.request("/social", {
        target: target.id,
        action,
        reason: action === "report" ? reason : undefined,
      });
      if (action === "report") {
        flag(false);
        why("");
        notice("Đã gửi báo cáo.");
      }
      if (action === "invite") notice("Lời mời có hiệu lực trong 24 giờ.");
      if (action === "block" || action === "unblock") {
        pick("");
        flag(false);
      }
      refresh((u) => u + 1);
    } catch (e) {
      warn(message(e));
    } finally {
      lock(false);
    }
  }
  return (
    <>
      {person ? (
        <div className="ow-person">
          <button
            className="ow-back"
            onClick={() => {
              pick("");
              flag(false);
              notice("");
            }}
          >
            <ChevronLeft />
            Danh sách
          </button>
          <div className="ow-id">
            <div>
              <AvatarPreview look={person.appearance} />
            </div>
            <div>
              <h2>{person.username}</h2>
              <small>
                {person.blocked ? "Đã chặn" : person.online ? "Đang online" : "Ngoại tuyến"}
              </small>
              <p>{person.bio}</p>
            </div>
          </div>
          {person.blocked ? (
            <button onClick={() => act(person, "unblock")}>Bỏ chặn</button>
          ) : (
            <>
              <div className="ow-actions">
                <button onClick={() => chat(person)}>
                  <MessagesSquare />
                  Nhắn tin
                </button>
                {person.incoming ? (
                  <>
                    <button className="ow-primary" onClick={() => act(person, "accept")}>
                      <Check />
                      Đồng ý kết bạn
                    </button>
                    <button onClick={() => act(person, "decline")}>Từ chối</button>
                  </>
                ) : person.friend || person.outgoing ? (
                  <button onClick={() => act(person, "remove")}>
                    <UserMinus />
                    {person.friend ? "Hủy kết bạn" : "Rút lời mời bạn"}
                  </button>
                ) : (
                  <button onClick={() => act(person, "request")}>
                    <UserPlus />
                    Kết bạn
                  </button>
                )}
              </div>
              <h3>Garage</h3>
              <div className="ow-actions">
                {(person.publicAccess || person.invited) && person.id !== s.owner ? (
                  <button className="ow-primary" onClick={() => s.navigate?.(person.id)}>
                    <DoorOpen />
                    Ghé Garage
                  </button>
                ) : (
                  <small>{person.id === s.owner ? "Đang ghé thăm" : "Garage riêng tư"}</small>
                )}
                <button onClick={() => act(person, person.allowed ? "revoke" : "invite")}>
                  {person.allowed ? "Thu hồi lời mời" : "Mời đến Garage"}
                </button>
              </div>
              <div className="ow-row ow-risk">
                <button onClick={() => act(person, "block")}>
                  <ShieldAlert />
                  Chặn
                </button>
                <button onClick={() => flag(!report)}>
                  <Flag />
                  Báo cáo
                </button>
              </div>
              {report && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act(person, "report");
                  }}
                >
                  <label>
                    Lý do báo cáo
                    <textarea
                      required
                      minLength={3}
                      maxLength={500}
                      value={reason}
                      onChange={(e) => why(e.target.value)}
                    />
                  </label>
                  <button disabled={working}>Gửi báo cáo</button>
                </form>
              )}
            </>
          )}
          {success && <p>{success}</p>}
        </div>
      ) : (
        <>
          <select
            aria-label="Danh sách"
            value={mode}
            onChange={(e) => {
              filter(e.target.value as Mode);
              page(0);
              wait(true);
              search("");
              show([]);
            }}
          >
            {Object.entries(modes).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <div className="ow-input">
            <Search />
            <input
              placeholder="Tìm theo tên"
              value={query}
              maxLength={24}
              onChange={(e) => {
                search(e.target.value.replace(/[^a-z0-9_]/gi, ""));
                page(0);
              }}
            />
          </div>
          {loading ? <p>Đang tải…</p> : !list.length && <p>Không có người chơi phù hợp.</p>}
          {list.map((p) => (
            <button key={p.id} className="ow-player" onClick={() => pick(p.id)}>
              <Chip member={p} />
              <div>
                {p.username}
                <small>
                  {p.blocked
                    ? "Đã chặn"
                    : p.incoming
                      ? "Muốn kết bạn"
                      : p.invited
                        ? "Mời đến Garage"
                        : p.outgoing
                          ? "Đã gửi yêu cầu"
                          : p.friend
                            ? "Bạn bè"
                            : p.publicAccess
                              ? "Garage công khai"
                              : "Garage riêng tư"}
                </small>
              </div>
              <i className={p.online ? "active" : ""} />
              <ChevronRight />
            </button>
          ))}
          <div className="ow-row">
            {cursor > 0 && <button onClick={() => page(cursor - 1)}>Trước</button>}
            {list.length === 30 && <button onClick={() => page(cursor + 1)}>Tiếp</button>}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function Messages({
  service: s,
  to,
  choose,
}: {
  service: GameDataService;
  to?: Member;
  choose: (m?: Member) => void;
}) {
  const [text, set] = useState(""),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  const [history, store] = useState<Chat[]>([]),
    end = useRef<HTMLDivElement>(null);
  const live = s.messages.filter((m) =>
    to
      ? (m.sender === to.id && m.recipient === s.profile.id) ||
        (m.sender === s.profile.id && m.recipient === to.id)
      : !m.recipient && s.info?.members.some((p) => p.id === m.sender),
  );
  const feed = Array.from(new Map([...history, ...live].map((m) => [m.id, m])).values()).sort(
    (a, b) => Date.parse(a.created) - Date.parse(b.created),
  );
  useEffect(() => {
    let valid = true;
    if (to)
      s.api
        .request<Chat[]>("/messages?target=" + to.id)
        .then((data) => {
          if (valid) store(data);
        })
        .catch((e) => warn(message(e)));
    return () => {
      valid = false;
    };
  }, [to, s, s.social]);
  useEffect(() => {
    void end.current?.scrollIntoView();
  }, [feed.length]);
  async function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    lock(true);
    warn("");
    try {
      const result = await s.api.request<Chat>("/chat", { body: text.trim(), recipient: to?.id });
      s.addMessage(result);
      set("");
    } catch (e) {
      warn(message(e));
    } finally {
      lock(false);
    }
  }
  return (
    <div className="ow-chat">
      <div className="ow-row">
        {to ? (
          <>
            <LockKeyhole />
            {to.username}
            <button onClick={() => choose()}>Về phòng</button>
          </>
        ) : (
          <>
            <MessagesSquare />
            {s.info?.label}
            <button onClick={() => choose(s.profile)}>Tin riêng</button>
          </>
        )}
      </div>
      <div className="ow-stream">
        {feed.length === 0 && (
          <p>
            {to
              ? "Bắt đầu cuộc trò chuyện riêng."
              : "Nhắn tin cho những người đang ở trong phòng này."}
          </p>
        )}
        {feed.map((m) => (
          <div className={"ow-bubble" + (m.sender === s.profile.id ? " self" : "")} key={m.id}>
            <small>
              {m.username}　
              {new Date(m.created).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
            <div>{m.body}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={send} className="ow-input">
        <input
          aria-label="Tin nhắn"
          maxLength={360}
          autoFocus
          placeholder="Nhập tin nhắn…"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <button type="submit" className="ow-icon" aria-label="Gửi" disabled={busy || !text.trim()}>
          <Send />
        </button>
      </form>
    </div>
  );
}
