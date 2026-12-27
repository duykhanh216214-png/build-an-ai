import { useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  KeyRound,
  RotateCw,
  CircleCheck,
  LogOut,
  FolderUp,
  Database,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { API, message } from "./api";
import {
  options,
  starter,
  legacyKey,
  type Appearance,
  type Profile,
  type Bootstrap,
} from "./protocol";
import { AvatarPreview } from "./scene";
import { legacySettings } from "../Data/preferences";

export function Brand() {
  return (
    <div className="ow-brand">
      <svg width="42" height="42" viewBox="0 0 48 48" fill="none" aria-hidden>
        <path d="M24 3 43 13.5 24 24 5 13.5Z" fill="currentColor" />
        <path
          d="M5 19 21.5 28V45L5 35.6ZM43 19 26.5 28V45L43 35.6V29.8L31.5 36.2v-5.1L43 24.7Z"
          fill="currentColor"
        />
      </svg>
      BUILD AN AI
    </div>
  );
}
export function Portal({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={"ow ow-gate" + (wide ? " wide" : "")}>
      <div className="ow-art">
        <Brand />
        <div className="ow-caption">
          <div className="ow-kicker">
            <i /> AERA SYSTEMS　 /　 01
          </div>
          <div>Garage</div>
        </div>
      </div>
      <div className="ow-screen">
        <div className="ow-card">{children}</div>
      </div>
    </div>
  );
}
const authMessages: Record<string, string> = {
  invalid_credentials: "Email hoặc mật khẩu không đúng.",
  email_not_confirmed: "Hãy xác minh email trước khi đăng nhập.",
  user_banned: "Tài khoản đã bị khóa. Hãy liên hệ quản trị viên.",
  weak_password: "Hãy chọn mật khẩu mạnh hơn.",
  same_password: "Chọn mật khẩu khác với mật khẩu hiện tại.",
  over_email_send_rate_limit: "Bạn vừa yêu cầu email. Hãy đợi một lát rồi thử lại.",
  over_request_rate_limit: "Thao tác quá nhanh. Hãy thử lại sau.",
  validation_failed: "Kiểm tra địa chỉ email và mật khẩu.",
  email_address_invalid: "Địa chỉ email không hợp lệ.",
  email_address_not_authorized: "Dịch vụ gửi thư chưa hỗ trợ địa chỉ này. Hãy liên hệ quản trị viên.",
  user_already_exists: "Email này đã có tài khoản.",
};
type Step = "login" | "register" | "forgot" | "sent" | "verify" | "reset";
const titles: Record<Step, string> = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  forgot: "Quên mật khẩu",
  sent: "Kiểm tra email",
  verify: "Xác minh email",
  reset: "Đặt mật khẩu mới",
};
export function Credentials({
  api,
  reset,
  go,
  info,
  signOut,
}: {
  api: API;
  reset: boolean;
  go: () => void;
  info?: string;
  signOut: () => void;
}) {
  const [step, setStep] = useState<Step>(reset ? "reset" : "login");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [show, toggle] = useState(false);
  const [busy, lock] = useState(false),
    [error, warn] = useState(info ?? "");
  const change = (v: Step) => {
    setStep(v);
    warn("");
    toggle(false);
    setPassword("");
  };
  const login = step === "login",
    register = step === "register",
    verify = step === "verify";
  const auth = api.auth,
    redirect = location.origin + "/auth";
  const handle = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    lock(true);
    warn("");
    try {
      if (step === "reset") {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        history.replaceState(null, "", "/");
        go();
      } else if (login) {
        const { error } = await auth.signInWithPassword({ email: email.trim(), password });
        if (error?.code === "email_not_confirmed") {
          change("verify");
          return;
        }
        if (error) throw error;
        setPassword("");
        go();
      } else if (register) {
        const { error } = await auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirect },
        });
        if (error) throw error;
        change("verify");
      } else if (verify) {
        const { error } = await auth.resend({
          type: "signup",
          email: email.trim(),
          options: { emailRedirectTo: redirect },
        });
        if (error) throw error;
        warn("Đã gửi lại thư xác minh.");
      } else {
        const { error } = await auth.resetPasswordForEmail(email.trim(), {
          redirectTo: location.origin + "/recover",
        });
        if (error) throw error;
        change("sent");
      }
    } catch (e) {
      warn(
        authMessages[(e as { code?: string }).code ?? ""] ??
          "Chưa thể xác thực. Kiểm tra email hoặc thử lại sau.",
      );
    } finally {
      lock(false);
    }
  };
  const back = () => {
    if (reset) signOut();
    else change("login");
  };
  return (
    <form onSubmit={handle}>
      {!login && !verify && (
        <button type="button" className="ow-back" onClick={back} disabled={busy}>
          <ArrowLeft />
          Đăng nhập
        </button>
      )}
      <div className="ow-kicker">ONLINE WORLD</div>
      <h1>{titles[step]}</h1>
      {verify ? (
        <p>
          Mở liên kết mới nhất gửi đến <b>{email}</b> một lần trong trình duyệt này. Nếu trang
          không mở được, quay lại đây và thử đăng nhập trước khi yêu cầu thư mới.
        </p>
      ) : step === "sent" ? (
        <p>
          Mở liên kết gửi đến <b>{email}</b> trong trình duyệt này để đặt lại mật khẩu.
        </p>
      ) : (
        <>
          {step !== "reset" && (
            <label>
              Email
              <div className="ow-input">
                <Mail />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="ban@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </label>
          )}
          {step !== "forgot" && (
            <label>
              Mật khẩu
              <div className="ow-input">
                <KeyRound />
                <input
                  type={show ? "text" : "password"}
                  required
                  name="password"
                  autoComplete={login ? "current-password" : "new-password"}
                  minLength={login ? 1 : 10}
                  maxLength={128}
                  placeholder={login ? "Nhập mật khẩu" : "Tối thiểu 10 ký tự"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  className="ow-icon"
                  type="button"
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => toggle(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
          )}
        </>
      )}
      {login && (
        <button className="ow-link ow-forgot" type="button" onClick={() => change("forgot")}>
          Quên mật khẩu?
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {verify ? (
        <>
          <button type="button" className="ow-primary ow-cta" onClick={back} disabled={busy}>
            Đăng nhập
            <ArrowRight />
          </button>
          <div className="ow-register">
            Chưa nhận được thư?
            <button type="submit" className="ow-link" disabled={busy}>
              {busy ? "Đang gửi…" : "Gửi lại email"}
            </button>
          </div>
        </>
      ) : step !== "sent" ? (
        <button className="ow-primary ow-cta" disabled={busy}>
          {busy
            ? "Đang kết nối…"
            : step === "forgot"
              ? "Gửi liên kết"
              : step === "reset"
                ? "Lưu mật khẩu"
                : titles[step]}
          <ArrowRight />
        </button>
      ) : (
        <button type="button" className="ow-primary ow-cta" onClick={back}>
          Về đăng nhập
        </button>
      )}
      {login && (
        <div className="ow-register">
          Chưa có tài khoản?{" "}
          <button type="button" className="ow-link" onClick={() => change("register")}>
            Đăng ký
            <ArrowUpRight />
          </button>
        </div>
      )}
    </form>
  );
}
const captions: Record<keyof Appearance, string> = {
  hair: "Kiểu tóc",
  color: "Màu tóc",
  face: "Gương mặt",
  coat: "Áo khoác",
  accessory: "Phụ kiện",
  skin: "Màu da",
};
export function CharacterEditor({
  api,
  profile,
  done,
  back,
}: {
  api: API;
  profile: Profile | null;
  done: (p: Profile) => void;
  back?: () => void;
}) {
  const [look, set] = useState<Appearance>(profile?.appearance ?? starter);
  const [username, name] = useState(profile?.username ?? ""),
    [bio, about] = useState(profile?.bio ?? "");
  const [busy, lock] = useState(false),
    [error, warn] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    lock(true);
    warn("");
    try {
      const updated = await api.request<Profile>("/profile", {
        appearance: look,
        username,
        bio: bio.trim(),
        publicAccess: profile?.publicAccess ?? false,
      });
      done(updated);
    } catch (err) {
      warn(message(err));
    } finally {
      lock(false);
    }
  }
  return (
    <form className="ow-create" onSubmit={save}>
      <div className="ow-preview">
        <AvatarPreview look={look} />
        <b>{username || "…"}</b>
      </div>
      <div>
        <div className="ow-kicker">AERA　/　PROFILE</div>
        <h1>{profile ? "Hồ sơ" : "Tạo nhân vật"}</h1>
        <label>
          Tên người chơi
          <input
            required
            minLength={3}
            maxLength={24}
            pattern="[a-zA-Z0-9_]{3,24}"
            title="Từ 3 đến 24 chữ cái không dấu, số hoặc dấu gạch dưới"
            placeholder="3–24 chữ không dấu, số hoặc _"
            autoComplete="off"
            value={username}
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <label>
          Giới thiệu
          <input
            maxLength={160}
            value={bio}
            placeholder="Tùy chọn"
            onChange={(e) => about(e.target.value)}
          />
        </label>
        {(["hair", "color", "face", "skin", "coat", "accessory"] as const).map((k) => (
          <div className="ow-option" key={k}>
            <b>{captions[k]}</b>
            {options[k][0].startsWith("#") ? (
              <div className="ow-colors">
                {options[k].map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    aria-label={captions[k] + " " + (i + 1)}
                    aria-pressed={look[k] === i}
                    style={{ background: v }}
                    onClick={() => set({ ...look, [k]: i })}
                  >
                    {look[k] === i && <Check />}
                  </button>
                ))}
              </div>
            ) : (
              <select
                aria-label={captions[k]}
                value={look[k]}
                onChange={(e) => set({ ...look, [k]: Number(e.target.value) })}
              >
                {options[k].map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            )}
          </div>
        ))}
        {error && <p role="alert">{error}</p>}
        <div className="ow-row">
          {back && (
            <button type="button" onClick={back}>
              {profile ? "Hủy" : "Đăng xuất"}
            </button>
          )}
          <button disabled={busy} className="ow-primary">
            {profile ? "Lưu hồ sơ" : "Tiếp tục"}
            <ArrowRight />
          </button>
        </div>
      </div>
    </form>
  );
}
export function Migrate({
  api,
  data,
  go,
  exit,
}: {
  api: API;
  data: Bootstrap;
  go: () => void;
  exit: () => void;
}) {
  const [busy, lock] = useState(false),
    [error, warn] = useState("");
  const [sure, confirm] = useState(false);
  const existing = (() => {
    try {
      return localStorage.getItem(legacyKey);
    } catch {
      return null;
    }
  })();
  const [legacy, set] = useState(existing);
  const pending = data.migration === "review",
    approved = data.migration === "approved",
    rejected = data.migration === "rejected";
  async function choose(action: "new" | "submit" | "import") {
    if (busy) return;
    if (action === "new" && !sure) {
      confirm(true);
      return;
    }
    lock(true);
    warn("");
    try {
      if (action === "submit") await api.request("/import", JSON.parse(legacy!));
      else await api.request("/bootstrap", { mode: action, settings: legacySettings() });
      go();
    } catch (e) {
      warn(e instanceof SyntaxError ? "Tệp JSON không hợp lệ." : message(e));
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <div className="ow-kicker">{data.profile?.username}</div>
      <h1>{pending ? "Đang xác minh" : approved ? "Save đã xác minh" : "Garage của bạn"}</h1>
      {pending ? (
        <>
          <p>
            Bản sao đã được lưu riêng để quản trị viên đối chiếu. Dữ liệu gốc vẫn còn trên thiết bị.
            Bạn có thể đăng xuất và quay lại sau.
          </p>
          <button className="ow-primary ow-cta" onClick={go}>
            <RotateCw />
            Kiểm tra lại
          </button>
        </>
      ) : approved ? (
        <button className="ow-primary ow-cta" disabled={busy} onClick={() => choose("import")}>
          <CircleCheck />
          Nhập vào tài khoản
        </button>
      ) : (
        <>
          {rejected ? (
            <p role="alert">
              Bản lưu cũ chưa được chấp nhận. Liên hệ quản trị viên nếu cần đối chiếu lại.
            </p>
          ) : (
            <>
              <p>
                {legacy
                  ? "Đã tìm thấy save v23. Gửi bản sao để xác minh trước khi chuyển tiến trình lên tài khoản."
                  : "Nếu đã chơi v23 trên địa chỉ khác, hãy chọn tệp JSON đã xuất từ trình duyệt cũ."}
              </p>
              {legacy && (
                <button
                  disabled={busy}
                  className="ow-primary ow-cta"
                  onClick={() => choose("submit")}
                >
                  <FolderUp />
                  Gửi save để xác minh
                </button>
              )}
              <label className="ow-file">
                <FolderUp />
                Chọn tệp save v23
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file && file.size <= 4 * 1024 * 1024) {
                      set(await file.text());
                      warn("");
                      confirm(false);
                    } else if (file) warn("Giới hạn 4 MB.");
                  }}
                />
              </label>
            </>
          )}
          {sure && (
            <p role="alert">
              Tạo Garage mới sẽ đóng quyền nhập save cũ của tài khoản này. Bản gốc trên thiết bị vẫn
              được giữ.
            </p>
          )}
          <button
            className={(!legacy || sure ? "ow-primary " : "") + "ow-cta"}
            disabled={busy}
            onClick={() => choose("new")}
          >
            <Database />
            {sure ? "Xác nhận chơi mới" : "Tạo Garage mới"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="ow-back" onClick={exit}>
        <LogOut />
        Đăng xuất
      </button>
    </>
  );
}
