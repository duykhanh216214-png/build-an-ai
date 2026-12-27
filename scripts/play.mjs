// Local launcher for the downloadable online game. Never writes or prints credentials.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { localSettings } from "./local-settings.mjs";

const node = process.execPath,
  web = "http://127.0.0.1:5173",
  api = "http://127.0.0.1:2567";
const children = [];
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key]) =>
      !/^(VITE_|SUPABASE_|DATABASE_|DB_|APP_ENV$|NODE_ENV$|CLIENT_ORIGINS$|PORT$)/.test(key),
  ),
);
const quiet = { env, encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] };
const fail = (msg) => {
  throw Error(msg);
};
function install(args) {
  const r = spawnSync(
    node,
    [
      process.env.npm_execpath,
      ...args,
      "--ignore-scripts",
      "--prefer-offline",
      "--no-audit",
      "--no-fund",
    ],
    { env, stdio: "inherit" },
  );
  if (r.status !== 0) fail("Không cài được thư viện. Kiểm tra kết nối Internet và dung lượng đĩa.");
}
async function read(url) {
  try {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(1600) });
    if (response.ok) return (await response.text()).trim();
  } catch {
    /* Startup in progress. */
  }
  return "";
}
async function ready() {
  try {
    const h = JSON.parse(await read(api + "/health"));
    return (
      h.environment === "development" &&
      h.release === "v25-online" &&
      (await read(web + "/revision.txt")) === "v25-online" &&
      JSON.parse(await read(api + "/ready")).ok === true
    );
  } catch {
    return false;
  }
}
function open() {
  console.log("BUILD AN AI v25  " + web + "/");
  console.log("Xác nhận tài khoản tại Mailpit  http://127.0.0.1:54324/");
  if (process.argv.includes("--no-open")) return;
  const [app, args] =
    process.platform === "win32"
      ? ["rundll32.exe", ["url.dll,FileProtocolHandler", web + "/"]]
      : process.platform === "darwin"
        ? ["open", [web + "/"]]
        : ["xdg-open", [web + "/"]];
  spawn(app, args, { stdio: "ignore", detached: true })
    .on("error", () => console.log("Hãy mở địa chỉ ở trên."))
    .unref();
}
function start(args, vars) {
  const child = spawn(node, args, { env: { ...env, ...vars }, stdio: "inherit" });
  children.push(child);
  return new Promise((resolve) => child.once("exit", resolve));
}
let stopping = false;
function stop() {
  stopping = true;
  for (const child of children) if (child.exitCode === null && !child.killed) child.kill("SIGTERM");
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
async function main() {
  if (process.versions.node.split(".")[0] !== "24" || !process.env.npm_execpath)
    fail("Hãy dùng Node.js 24 và chạy npm run play.");
  if (!existsSync("dist/index.html") || !existsSync("server-dist/index.mjs"))
    fail("Hãy giải nén toàn bộ ZIP. Xem HUONG-DAN.txt.");
  if (await ready()) {
    open();
    return;
  }
  if ((await read(api + "/health")) || (await read(web + "/")))
    fail("Cổng 2567 hoặc 5173 đang được dùng. Kiểm tra tiến trình hiện có rồi thử lại.");
  if (
    spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], { ...quiet, timeout: 30000 })
      .status !== 0
  )
    fail("Hãy cài và mở Docker Desktop hoặc Docker Engine trước khi chạy game.");
  const vite = "node_modules/vite/bin/vite.js";
  if (!existsSync(vite) || !existsSync("node_modules/@colyseus/core/package.json")) {
    console.log("Đang cài các thư viện của game theo package-lock.json…");
    install(["ci", "--include=dev"]);
  }
  const path = "node_modules/.garage-cli";
  const shim = path + "/node_modules/supabase/dist/supabase.js";
  let cli = ["supabase"];
  const version = spawnSync("supabase", ["--version"], { ...quiet, timeout: 15000 });
  if (version.status !== 0 || version.stdout.trim() !== "3.8.0") {
    if (!existsSync(shim)) {
      console.log("Đang cài Supabase CLI 3.8.0 trong thư mục game…");
      install(["install", "--prefix", path, "--no-save", "--no-package-lock", "supabase@3.8.0"]);
    }
    cli = [node, shim];
  }
  const supabase = (...args) =>
    spawnSync(cli[0], [...cli.slice(1), ...args], { ...quiet, maxBuffer: 8 * 1024 * 1024 });
  let status = supabase("status", "-o", "env");
  if (status.status !== 0) {
    console.log(
      "Đang khởi động Supabase trên máy. Lần đầu Docker cần tải các image, có thể mất vài phút…",
    );
    const r = supabase(
      "start",
      "-x",
      "realtime,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor",
    );
    if (r.status !== 0)
      fail(
        "Không khởi động được Supabase local. Kiểm tra Docker, dung lượng và các cổng 54321–54324 theo README.md.",
      );
    status = supabase("status", "-o", "env");
  }
  if (status.status !== 0) fail("Chưa đọc được trạng thái Supabase local.");
  const { client, server } = localSettings(status.stdout);
  const files = readdirSync("dist/bundle").filter((n) => n.endsWith(".js"));
  if (
    !files.some((f) =>
      readFileSync("dist/bundle/" + f, "utf8").includes(client.VITE_SUPABASE_PUBLISHABLE_KEY),
    )
  ) {
    console.log("Đang đồng bộ bản web với khóa công khai của máy này…");
    if (
      spawnSync(node, [vite, "build"], { env: { ...env, ...client }, stdio: "inherit" }).status !==
      0
    )
      fail("Không thể tạo bản web. Xem README.md.");
  }
  if (stopping) return;
  console.log("Đang mở máy chủ game và trình duyệt…");
  const end = Promise.race([
    start(["server-dist/index.mjs"], server),
    start([vite, "preview", "--host", "127.0.0.1", "--port", "5173", "--strictPort"], client),
  ]);
  const limit = Date.now() + 50000;
  while (!stopping && children.every((p) => p.exitCode === null) && Date.now() < limit) {
    if (await ready()) {
      console.log("Giữ cửa sổ này mở khi chơi. Ctrl+C để dừng game.");
      open();
      await end;
      if (!stopping) fail("Một dịch vụ đã dừng. Kiểm tra thông báo phía trên.");
      return;
    }
    await wait(450);
  }
  if (!stopping) fail("Máy chủ chưa sẵn sàng. Kiểm tra cổng, Docker và migration theo README.md.");
}
try {
  await main();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  stop();
}
