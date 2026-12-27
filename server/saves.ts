import { randomUUID } from "node:crypto";
import type { Vector3 } from "three";
import type { Save } from "../src/Data/game";
import type { Intent, Snapshot, Settings } from "../src/Online/protocol";
import { desks, profile } from "../src/Fleet/model";
import { settle } from "../src/Companion/manager";
import { reconcile } from "../src/Business/contracts";
import { archive, audit, type DB } from "./db";
import { simulate, cents, fresh } from "./simulation";
import { canonical, digest, validateLegacy } from "./legacy";
import { ensure } from "./validation";

type Command = { key: string; revision: number; action: Intent };
export type Station = { position: Vector3; connection: string };
function projection(d: Save) {
  const pcs = desks(d).map((x) => ({
    pc_id: x.id,
    bay: x.bay,
    label: x.name,
    build: (x.stored ?? d).pc,
    placement: d.workshop!.places[x.id],
  }));
  const models = Object.values(d.fleet.library).map((model) => ({
    model_id: model.id,
    pc_id: null as string | null,
    model,
  }));
  for (const x of desks(d)) {
    const model = profile(x.stored ?? d);
    if (model) models.push({ model_id: model.id, pc_id: x.id, model });
  }
  const inventory = Object.entries(d.stock).map(([component, quantity]) => ({
    component,
    quantity,
  }));
  const contracts = d.business.deals.map((details) => ({
    deal_id: details.id,
    status: details.status,
    details,
  }));
  return { pcs, inventory, ai_models: models, contracts };
}
// Only replace changed rows. Deletes and their foreign keys are checked at commit.
const tables = {
  pcs: "pc_id text,bay int,label text,build jsonb,placement jsonb",
  inventory: "component text,quantity bigint",
  ai_models: "model_id text,pc_id text,model jsonb",
  contracts: "deal_id bigint,status text,details jsonb",
};
async function project(
  db: DB,
  owner: string,
  before: ReturnType<typeof projection> | null,
  d: Save,
) {
  const after = projection(d);
  for (const name of Object.keys(tables) as (keyof typeof tables)[]) {
    const type = tables[name],
      id = type.split(" ")[0];
    const prev = new Map(
      ((before?.[name] ?? []) as Record<string, unknown>[]).map((r: Record<string, unknown>) => [
        r[id],
        JSON.stringify(r),
      ]),
    );
    const changed = (after[name] as Record<string, unknown>[]).filter((r) => {
      const old = prev.get(r[id]);
      prev.delete(r[id]);
      return !old || old !== JSON.stringify(r);
    });
    if (prev.size)
      await db.query("delete from " + name + " where owner=$1 and " + id + " = any($2)", [
        owner,
        [...prev.keys()],
      ]);
    if (!changed.length) continue;
    const fields = type.split(",").map((col) => col.split(" ")[0]);
    const sql =
      "insert into " +
      name +
      " (owner," +
      fields.join(",") +
      ") select $1,x.* from jsonb_to_recordset($2) as x(" +
      type +
      ") on conflict(owner," +
      id +
      ") do update set " +
      fields
        .slice(1)
        .map((k) => k + "=excluded." + k)
        .join(",");
    await db.query(sql, [owner, JSON.stringify(changed)]);
  }
}
// One round trip for the new checkpoint, its receipt and audit entry. The
// generated SQL balance is authoritative, including for fractional AI income.
async function record(
  db: DB,
  owner: string,
  key: string,
  hash: string,
  kind: string,
  revision: number,
  state: Save,
  previous: number,
  timers?: unknown,
) {
  const write =
    timers === undefined
      ? "insert into player_saves(owner,state) values($1,$2)"
      : "update player_saves set state=$2,timers=$8,revision=$3,updated_at=now() where owner=$1";
  const values = [
    owner,
    state,
    revision,
    key,
    hash,
    kind,
    cents(previous),
    ...(timers === undefined ? [] : [timers]),
  ];
  const saved = await db.query(
    `with saved as (${write} returning owner,balance_cents,state), receipt as (
    insert into transactions(owner,request_id,request_hash,kind,revision,delta_cents,balance_cents,receipt)
    select owner,$4,$5,$6,$3,balance_cents-$7,balance_cents,
           jsonb_build_object('run',state->>'runId','pc',state#>>'{fleet,activeId}') from saved
    returning owner,kind,request_id,balance_cents
  ), logged as (
    insert into audit(actor,action,outcome,request_id) select owner,kind,'committed',request_id from receipt
    where kind<>'pulse'
  ) select balance_cents from receipt`,
    values,
  );
  ensure(
    Number(saved.rows[0]?.balance_cents) === cents(state.cash),
    503,
    "Không thể xác nhận số dư",
  );
}
export async function execute(
  db: DB,
  owner: string,
  request: Command,
  station: () => Station,
): Promise<Snapshot> {
  const { key, revision, action } = request;
  const {
    rows: [row],
  } = await db.query(
    `select state,revision,timers,
   (select request_hash from transactions where owner=$1 and request_id=$2) as previous
   from player_saves where owner=$1 for update`,
    [owner, key],
  );
  ensure(row, 409, "Chưa có bản lưu");
  const { position, connection } = station(),
    hash = digest(action);
  // If a concurrent transaction finished while waiting for this row, the
  // original statement snapshot predates its receipt. Read it under the lock.
  const recorded =
    row.previous ??
    (Number(row.revision) !== revision
      ? (
          await db.query("select request_hash from transactions where owner=$1 and request_id=$2", [
            owner,
            key,
          ])
        ).rows[0]?.request_hash
      : null);
  const state: Save = row.state;
  if (recorded) {
    ensure(recorded === hash, 409, "Mã giao dịch đã sử dụng");
    return { state, revision: Number(row.revision), replay: true };
  }
  ensure(Number(row.revision) === revision, 409, "Có phiên bản mới. Đã yêu cầu đồng bộ lại.");
  const old = projection(state),
    previous = state.cash;
  const result = simulate(state, row.timers, action, Date.now(), connection, position);
  const next = revision + 1;
  await project(db, owner, old, result.state);
  const kind =
    action.kind +
    ("action" in action
      ? "." + action.action
      : action.kind === "fleet"
        ? "." + action.cmd.type
        : "");
  await record(db, owner, key, hash, kind, next, result.state, previous, result.timers);
  return { state: result.state, revision: next };
}
async function lockProfile(db: DB, id: string) {
  ensure(
    (await db.query("select id from profiles where id=$1 and not locked for update", [id]))
      .rowCount,
    403,
    "Hãy tạo nhân vật trước",
  );
}
export async function requestImport(db: DB, id: string, raw: unknown) {
  await lockProfile(db, id);
  validateLegacy(raw);
  const hash = digest(raw),
    path = id + "/" + hash + ".json";
  const {
    rows: [migration],
  } = await db.query("select digest,state from migration_records where owner=$1", [id]);
  if (migration) {
    ensure(migration.digest === hash, 409, "Tài khoản đã có bản lưu hoặc hồ sơ nhập");
    return migration.state;
  }
  ensure(
    !(await db.query("select 1 from player_saves where owner=$1", [id])).rowCount,
    409,
    "Đã có bản lưu",
  );
  await db.query("select pg_advisory_xact_lock(hashtextextended($1::text, 1))", [hash]);
  ensure(
    !(await db.query("select 1 from migration_records where digest=$1", [hash])).rowCount,
    409,
    "Save đã được dùng để yêu cầu nhập",
  );
  // Write-once backup. A retry after rollback reuses the object only after digest verification.
  const { error } = await archive.upload(path, Buffer.from(canonical(raw)), {
    contentType: "application/json",
    upsert: false,
  });
  if (error) {
    const { data } = await archive.download(path);
    ensure(
      data && digest(JSON.parse(await data.text())) === hash,
      503,
      "Không thể sao lưu an toàn",
    );
  }
  await db.query(
    "insert into migration_records(owner,source_version,digest,object_key,state) values($1,'garage.v2',$2,$3,'review')",
    [id, hash, path],
  );
  await audit(db, id, "import", "review");
  return "review";
}
export async function bootstrap(
  db: DB,
  owner: string,
  mode: "new" | "import",
  settings: Settings,
): Promise<Snapshot> {
  await lockProfile(db, owner);
  const {
    rows: [old],
  } = await db.query("select revision,state from player_saves where owner=$1", [owner]);
  if (old) return { revision: Number(old.revision), state: old.state, replay: true };
  const {
    rows: [review],
  } = await db.query(
    "select digest,object_key,state from migration_records where owner=$1 for update",
    [owner],
  );
  let state: Save;
  if (mode === "new") {
    ensure(!review || review.state === "rejected", 409, "Yêu cầu nhập đang được xử lý");
    state = fresh(Date.now());
    if (!review)
      await db.query(
        "insert into migration_records(owner,source_version,state,committed_at) values ($1,'new','committed',now())",
        [owner],
      );
  } else {
    ensure(review?.state === "approved", 403, "Save chưa được xác minh");
    const { data } = await archive.download(review.object_key);
    ensure(data, 503, "Không thể đọc bản sao");
    const raw = JSON.parse(await data.text());
    ensure(digest(raw) === review.digest, 409, "Bản sao không toàn vẹn");
    const d = validateLegacy(raw),
      now = Date.now();
    d.runId ??= randomUUID();
    d.rooms.garage.stamp = now;
    state = reconcile(settle(d, now, true));
    await db.query(
      "update migration_records set state='committed', committed_at=now() where owner=$1",
      [owner],
    );
  }
  await record(db, owner, randomUUID(), review?.digest || digest(state), mode, 0, state, 0);
  await db.query("update player_settings set settings=$2 where owner=$1", [owner, settings]);
  await project(db, owner, null, state);
  return { state, revision: 0 };
}
