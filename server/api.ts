import { release } from "../src/Online/release";
import express, { type ErrorRequestHandler, type Request } from "express";
import helmet from "helmet";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { origins, local, runtime, env } from "./config";
import { verify, active, type Identity } from "./auth";
import { transaction, audit, checkDB, type DB } from "./db";
import * as community from "./community";
import * as save from "./saves";
import * as rooms from "./rooms";
import * as v from "./validation";
import { ensure, Fault } from "./validation";
import { metrics, log, code, timing } from "./observability";

const app = express();
if (!local) app.set("trust proxy", 1);
app.use(helmet(), (req, res, next) => {
  const start = performance.now();
  metrics.http++;
  res.on("finish", () => timing(performance.now() - start));
  res.set("Cache-Control", "no-store");
  const origin = req.header("origin");
  if (origin) {
    ensure(origins.includes(origin), 403, "Nguồn truy cập không hợp lệ");
    res.vary("Origin");
    res.set({
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Max-Age": "600",
    });
  }
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
});
app.get("/health", (_, res) => {
  res.json({
    ok: true,
    version: "v25-online",
    release:
      !local && /^[a-f0-9]{40}$/.test(process.env.RAILWAY_GIT_COMMIT_SHA ?? "")
        ? process.env.RAILWAY_GIT_COMMIT_SHA
        : release,
    environment: env.APP_ENV,
    authOrigin: env.SUPABASE_URL,
  });
});
app.get("/ready", async (_, res) => {
  let ok = runtime.ready && !runtime.stopping;
  if (ok)
    try {
      await checkDB();
    } catch {
      ok = false;
    }
  res.status(ok ? 200 : 503).json({ ok });
});
const api = express.Router({ caseSensitive: true, strict: true });
app.use("/api/v1", api);
const limit = (n: number, windowMs = 60000, ip = false) =>
  rateLimit({
    limit: n,
    windowMs,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    ...(ip ? {} : { keyGenerator: (_, res) => res!.locals.identity.id }),
    handler: (_, res) => {
      res.status(429).json({ error: "Thao tác quá nhanh. Vui lòng thử lại sau." });
    },
  });
api.use(
  limit(local ? 60000 : 900, 60000, true),
  async (req, res, next) => {
    ensure(runtime.ready && !runtime.stopping, 503, "Máy chủ đang khởi động lại");
    res.locals.identity = await verify(req.header("authorization"));
    next();
  },
  limit(230),
  express.json({
    limit: "32kb",
    type: (req) =>
      req.url?.split("?")[0] !== "/import" &&
      req.headers["content-type"]?.startsWith("application/json") === true,
    inflate: false,
  }),
);
// A request can outlive its socket. Keep its room authorization and database pool
// alive until the transaction and any post-commit publication have settled.
let handlers = 0;
let drained: (() => void) | undefined;
export function drainHandlers() {
  return !handlers
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        drained = resolve;
      });
}
type Handler<T> = (db: DB, u: Identity, req: Request) => Promise<T>;
function route<T>(handler: Handler<T>, after?: (data: T, u: Identity, req: Request) => unknown) {
  return async (req: express.Request, res: express.Response) => {
    ensure(!runtime.stopping, 503, "Máy chủ đang khởi động lại");
    handlers++;
    try {
      const user: Identity = res.locals.identity;
      const data = await transaction(async (db) => {
        await active(
          db,
          user,
          ["/people", "/messages", "/social", "/chat", "/history", "/command"].includes(req.path),
        );
        return handler(db, user, req);
      });
      const out = await after?.(data, user, req);
      res.json(out ?? data);
    } finally {
      if (--handlers === 0) drained?.();
    }
  };
}
api.get(
  "/me",
  route((db, u) => community.load(db, u.id)),
);
api.post(
  "/renew",
  route(
    async () => ({ ok: true }),
    (_, u) => {
      rooms.participant(u);
    },
  ),
);
api.post(
  "/logout",
  route(
    async () => ({ ok: true }),
    (_, u) => {
      try {
        rooms.participant(u);
        rooms.kick(u.id);
      } catch {
        /* already disconnected */
      }
    },
  ),
);
api.post(
  "/profile",
  limit(12),
  route(
    (db, u, r) => community.setProfile(db, u.id, v.profile.parse(r.body)),
    async (_, u) => {
      await rooms.refreshMembership(u.id, true);
    },
  ),
);
api.post(
  "/settings",
  route(async (db, u, r) => {
    const settings = v.settings.parse(r.body);
    const result = await db.query(
      "update player_settings set settings=settings || $2::jsonb where owner=$1 returning settings",
      [u.id, settings],
    );
    ensure(result.rowCount);
    return result.rows[0].settings;
  }),
);
api.post(
  "/import",
  limit(4),
  express.json({ limit: "4mb", inflate: false }),
  route(async (db, u, r) => ({
    migration: await save.requestImport(db, u.id, r.body),
  })),
);
api.post(
  "/bootstrap",
  limit(8),
  route((db, u, r) => {
    const b = z
      .strictObject({
        mode: z.enum(["new", "import"]),
        settings: v.settings.default({}),
      })
      .parse(r.body);
    return save.bootstrap(db, u.id, b.mode, b.settings);
  }),
);
api.post(
  "/join",
  limit(16),
  route(
    async (db, u, r) => {
      const { owner } = v.destination.parse(r.body);
      await community.access(db, u.id, owner);
      return { owner };
    },
    ({ owner }, u) => rooms.reserve(u, owner),
  ),
);
api.post(
  "/command",
  limit(32, 10000),
  route(
    (db, u, r) => {
      const request = v.envelope.parse(r.body);
      return save.execute(db, u.id, request, () => rooms.station(u));
    },
    (data, u) => {
      rooms.publish(u.id, data.state, data.revision);
    },
  ),
);
api.get(
  "/history",
  route(async (db, u, r) => {
    const cursor = z.coerce
      .number()
      .int()
      .min(0)
      .default(Number.MAX_SAFE_INTEGER)
      .parse(r.query.before);
    return (
      await db.query(
        `select request_id,kind,revision,delta_cents,balance_cents,created_at from transactions
 where owner=$1 and revision<$2 and (kind!='pulse' or delta_cents<>0) order by revision desc limit 40`,
        [u.id, cursor],
      )
    ).rows;
  }),
);
api.get(
  "/people",
  route((db, u, r) => {
    const search = z
      .string()
      .regex(/^[A-Za-z0-9_]{0,24}$/)
      .default("")
      .parse(r.query.q);
    const mode = z
      .enum(["all", "public", "friends", "invites", "messages", "blocked"])
      .default("all")
      .parse(r.query.mode);
    const page = z.coerce.number().int().min(0).max(9999).default(0).parse(r.query.page);
    return community.people(db, u.id, search, mode, rooms.online, page);
  }),
);
api.post(
  "/social",
  limit(24),
  route(
    (db, u, r) => community.socialAction(db, u.id, v.social.parse(r.body)),
    async (_, u, r) => {
      const { target, action } = v.social.parse(r.body);
      if (["revoke", "block", "unblock"].includes(action)) {
        await rooms.refreshMembership(u.id);
        if (action !== "revoke") await rooms.refreshMembership(target);
      }
      if (action !== "report") rooms.notify(target);
    },
  ),
);
api.post(
  "/chat",
  limit(6, 10000),
  route(
    async (db, u, r) => {
      const { recipient, body } = v.chat.parse(r.body),
        room = rooms.participant(u).room.roomId;
      return {
        room,
        message: await community.sendChat(db, u.id, room, body, recipient),
      };
    },
    ({ message, room }) => {
      rooms.dispatch(message, room);
      return message;
    },
  ),
);
api.get(
  "/messages",
  route((db, u, r) => community.dmHistory(db, u.id, v.uuid.parse(r.query.target))),
);
api.post(
  "/client-error",
  limit(6),
  route(async (db, u, r) => {
    const event = z.enum(["render", "webgl", "socket", "save", "exception"]).parse(r.body?.event);
    metrics.clientErrors++;
    log("warn", "client_error", { event });
    await audit(db, u.id, "client", event);
    return { ok: true };
  }),
);
app.use((_req, res) => {
  res.status(404).json({ error: "Không tìm thấy" });
});
const fail: ErrorRequestHandler = (err, req, res, _next) => {
  const id = res.locals.identity?.id;
  const status =
    err instanceof Fault
      ? err.status
      : err instanceof z.ZodError
        ? 422
        : code(err) === "23505"
          ? 409
          : err?.type === "entity.too.large"
            ? 413
            : err?.type === "entity.parse.failed"
              ? 400
              : 503;
  const message =
    err instanceof Fault
      ? err.message
      : status === 409
        ? "Thông tin đã được sử dụng"
        : status >= 500
          ? "Dịch vụ tạm gián đoạn. Hãy kết nối lại."
          : "Dữ liệu không hợp lệ";
  if (status === 401) metrics.authFailures++;
  if (req.path.endsWith("/command")) {
    metrics.transactionFailures++;
    if (status >= 500) metrics.saveFailures++;
    if (id)
      void transaction((db) =>
        audit(db, id, "command", "denied." + status, v.uuid.safeParse(req.body?.key).data),
      ).catch(() => {});
  }
  if (status >= 500) {
    metrics.serverErrors++;
    log("error", "request_failed", { status, code: code(err) });
  }
  res.status(status).json({ error: message });
};
app.use(fail);
export { app };
