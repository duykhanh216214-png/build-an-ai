import http from "node:http";
import { matchMaker } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { env, origins, runtime } from "./config";
import { app, drainHandlers } from "./api";
import { checkDB, checkStorage, checkLogin, pool } from "./db";
import { setupRooms, status, validSeat } from "./rooms";
import { log, code, report } from "./observability";

const server = http.createServer({ requestTimeout: 20000, headersTimeout: 10000 }, app);
const transport = new WebSocketTransport({
  server,
  maxPayload: 2048,
  perMessageDeflate: false,
  pingInterval: 5000,
  pingMaxRetries: 2,
  beforeUpgrade: (req, ctx) => {
    const origin = ctx.headers.get("origin");
    if (
      runtime.stopping ||
      !runtime.ready ||
      (origin && !origins.includes(origin)) ||
      !validSeat(new URL(req.url))
    )
      return new Response(null, { status: 403 });
  },
});
async function shutdown(exitCode: number) {
  if (runtime.stopping) return;
  runtime.stopping = true;
  runtime.ready = false;
  log("info", "draining", status());
  setTimeout(() => process.exit(1), 26000).unref();
  // First reject new admissions, then drain HTTP writes, then dispose rooms and DB.
  const closed = new Promise<void>((resolve) => server.close(() => resolve()));
  await drainHandlers();
  await matchMaker.gracefullyShutdown();
  transport.shutdown();
  await closed;
  await pool.end();
  log("info", "shutdown");
  process.exit(exitCode);
}
process.once("SIGTERM", () => void shutdown(0));
process.once("SIGINT", () => void shutdown(0));
function crash(e: unknown) {
  log("error", "crash", { code: code(e) });
  void shutdown(1);
}
process.once("uncaughtException", crash);
process.once("unhandledRejection", crash);
try {
  await checkLogin();
  await checkDB();
  await checkStorage();
  await setupRooms();
  setInterval(
    () =>
      report({
        ...status(),
        dbOpen: pool.totalCount,
        dbIdle: pool.idleCount,
        dbWaiting: pool.waitingCount,
      }),
    30000,
  ).unref();
  transport.listen(env.PORT, "0.0.0.0", undefined, () => {
    runtime.ready = true;
    log("info", "ready", { port: env.PORT });
  });
} catch (e) {
  log("error", "startup_failed", { code: code(e) });
  process.exit(1);
}
