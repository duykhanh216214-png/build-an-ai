import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { LoaderCircle, LogOut, RefreshCw, WifiOff } from "lucide-react";
import App from "../Core/Game";
import { useSettings } from "../Data/preferences";
import { API, configured, RequestError } from "./api";
import { CharacterEditor, Credentials, Migrate, Portal } from "./Account";
import { World } from "./scene";
import { GameDataService } from "./GameDataService";
import type { Bootstrap } from "./protocol";
import { Overlay } from "./Overlay";
import "./online.css";

type Phase =
  | "checking"
  | "login"
  | "recover"
  | "create"
  | "migrate"
  | "joining"
  | "live"
  | "retry"
  | "offline"
  | "locked"
  | "elsewhere";
const api = configured() ? new API() : null;
class Guard extends Component<{ api: API; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    void this.props.api.request("/client-error", { event: "render" }).catch(() => {});
  }
  render() {
    return this.state.broken ? (
      <Portal>
        <h1>Không thể mở cảnh</h1>
        <p>Kiểm tra WebGL và tải lại trang để kết nối lại.</p>
        <button className="ow-primary" onClick={() => location.reload()}>
          Tải lại
        </button>
      </Portal>
    ) : (
      this.props.children
    );
  }
}
export default function Root() {
  if (!api)
    return (
      <Portal>
        <h1>Thiếu cấu hình</h1>
        <p>Cần cấu hình địa chỉ máy chủ và Supabase trước khi khởi chạy.</p>
      </Portal>
    );
  return (
    <Guard api={api}>
      <Launch api={api} />
    </Guard>
  );
}
function Launch({ api }: { api: API }) {
  const [phase, step] = useState<Phase>("checking"),
    [info, say] = useState("");
  const [me, store] = useState<Bootstrap>();
  const current = useRef<GameDataService | null>(null),
    destination = useRef<string | undefined>(undefined);
  const seq = useRef(0),
    retries = useRef(0),
    timer = useRef(0),
    alive = useRef(true);
  const clear = () => {
    clearTimeout(timer.current);
    seq.current++;
    useSettings(undefined);
    const old = current.current;
    current.current = null;
    return old;
  };
  async function exit() {
    const service = clear();
    step("checking");
    if (service) await service.drain();
    await service?.close();
    await api.request("/logout", {}).catch(() => {});
    await api.auth.signOut({ scope: "local" }).catch(() => {});
    history.replaceState(null, "", "/");
    destination.current = undefined;
    step("login");
    say("");
    store(undefined);
  }
  function disconnected(code: number) {
    const service = clear();
    void service?.close();
    if (!alive.current) return;
    if (code === 4102) {
      say("Tài khoản đang chơi trên thiết bị khác.");
      step("elsewhere");
      return;
    }
    if (code === 4103) {
      destination.current = undefined;
      say("Quyền ghé thăm đã hết. Đang về khu chung.");
    }
    if (code === 4101) {
      void boot();
      return;
    }
    const delay = Math.min(10000, 800 * 2 ** retries.current++) + Math.random() * 500;
    const reconnect = navigator.onLine && retries.current <= 6;
    step(reconnect ? "retry" : "offline");
    if (code !== 4103) say("Mất kết nối máy chủ. Trò chơi đã dừng.");
    if (reconnect) timer.current = window.setTimeout(() => void boot(), delay);
  }
  async function boot() {
    const old = clear(),
      ticket = seq.current;
    const valid = () => ticket === seq.current && alive.current;
    const transition = !!old;
    step(transition ? "joining" : "checking");
    say("");
    if (old) {
      await old.drain();
      await old.close();
    }
    if (!valid()) return;
    if (!navigator.onLine || !(await api.ready())) {
      if (valid()) disconnected(4105);
      return;
    }
    try {
      const url = new URL(location.href),
        code = url.searchParams.get("code"),
        fragment = new URLSearchParams(url.hash.slice(1)),
        failed = [url.searchParams, fragment].some((p) => p.has("error") || p.has("error_code")),
        recovery = url.pathname === "/recover";
      if (code || failed) {
        const invalid = failed || !code || (await api.auth.exchangeCodeForSession(code)).error;
        if (!valid()) return;
        history.replaceState(null, "", recovery && !invalid ? "/recover" : "/");
        if (invalid) {
          throw new RequestError(
            401,
            recovery
              ? "Liên kết đặt lại mật khẩu không còn hiệu lực. Chọn “Quên mật khẩu?” để nhận thư mới."
              : "Không thể mở liên kết này. Email có thể đã được xác minh. Hãy thử đăng nhập bằng mật khẩu đã tạo.",
          );
        }
      }
      if (!valid()) return;
      const {
        data: { session },
      } = await api.auth.getSession();
      if (!valid()) return;
      if (!session) {
        step("login");
        return;
      }
      if (location.pathname === "/recover") {
        step("recover");
        return;
      }
      const data = await api.request<Bootstrap>("/me");
      if (!valid()) return;
      store(data);
      if (!data.profile) {
        step("create");
        return;
      }
      if (!data.state) {
        step("migrate");
        return;
      }
      step("joining");
      const service = new GameDataService(api, data, destination.current, (code) => {
        if (valid()) disconnected(code);
      });
      service.navigate = (owner) => {
        destination.current = owner;
        retries.current = 0;
        void boot();
      };
      current.current = service;
      await service.connect();
      if (!valid() || service.closed) return;
      useSettings(service);
      retries.current = 0;
      step("live");
    } catch (e) {
      if (!valid()) return;
      if (e instanceof RequestError) {
        if (e.status === 401) {
          say(e.message);
          step("login");
          return;
        }
        if ((e.status === 403 || e.status === 409) && current.current?.visiting) {
          const prev = current.current;
          await prev.close();
          destination.current = undefined;
          if (valid()) void boot();
          return;
        }
        if (e.status === 403) {
          say(e.message);
          step("locked");
          return;
        }
      }
      disconnected(4105);
    }
  }
  useEffect(() => {
    const connection = () => {
      retries.current = 0;
      void boot();
    };
    const offline = () => disconnected(4105);
    const track = () => {
      if (current.current)
        void api.request("/client-error", { event: "exception" }).catch(() => {});
    };
    const lost = (e: Event) => {
      e.preventDefault();
      if (current.current) void api.request("/client-error", { event: "webgl" }).catch(() => {});
      offline();
    };
    window.addEventListener("online", connection);
    window.addEventListener("offline", offline);
    window.addEventListener("error", track);
    window.addEventListener("unhandledrejection", track);
    document.addEventListener("webglcontextlost", lost, true);
    const {
      data: { subscription },
    } = api.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        const old = clear();
        void old?.close();
        destination.current = undefined;
        say("");
        step("login");
        store(undefined);
      }
      if (event === "TOKEN_REFRESHED" && session && current.current?.room) {
        const s = current.current;
        window.setTimeout(() => {
          if (!s.closed) void api.request("/renew", {}).catch(() => s.fail(4101));
        }, 0);
      }
    });
    void boot();
    return () => {
      alive.current = false;
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", offline);
      window.removeEventListener("error", track);
      window.removeEventListener("unhandledrejection", track);
      document.removeEventListener("webglcontextlost", lost, true);
      subscription.unsubscribe();
      void clear()?.close();
    };
  }, [api]);
  const service = current.current;
  if (phase === "live" && service)
    return (
      <>
        {service.owner ? <App online={service} /> : <World service={service} />}
        <Overlay service={service} exit={exit} />
      </>
    );
  const go = () => {
    retries.current = 0;
    void boot();
  };
  if (phase === "create")
    return (
      <Portal wide>
        <CharacterEditor api={api} profile={null} done={go} back={exit} />
      </Portal>
    );
  if (phase === "login" || phase === "recover")
    return (
      <Portal>
        <Credentials api={api} reset={phase === "recover"} go={go} info={info} signOut={exit} />
      </Portal>
    );
  if (phase === "migrate" && me)
    return (
      <Portal>
        <Migrate api={api} data={me} go={go} exit={exit} />
      </Portal>
    );
  const offline = phase === "offline" || phase === "elsewhere" || phase === "locked";
  return (
    <Portal>
      {offline ? <WifiOff className="ow-beacon" /> : <LoaderCircle className="ow-beacon spin" />}
      <h1>
        {phase === "checking"
          ? "Đang kết nối"
          : phase === "joining"
            ? "Đang vào " + (destination.current ? "Garage" : "khu chung")
            : phase === "locked"
              ? "Tài khoản bị khóa"
              : phase === "elsewhere"
                ? "Phiên đã chuyển"
                : phase === "retry"
                  ? "Đang kết nối lại"
                  : "Mất kết nối"}
      </h1>
      {info && <p>{info}</p>}
      {offline && (
        <div className="ow-row">
          {phase !== "locked" && (
            <button className="ow-primary" onClick={go}>
              <RefreshCw />
              Thử lại
            </button>
          )}
          <button onClick={exit}>
            <LogOut />
            Đăng xuất
          </button>
        </div>
      )}
    </Portal>
  );
}
