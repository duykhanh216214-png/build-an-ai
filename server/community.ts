import { audit, type DB } from "./db";
import type { Bootstrap, Chat, Person, Profile, SocialAction } from "../src/Online/protocol";
import { ensure } from "./validation";

const columns = 'p.id,p.username,p.bio,c.appearance,g.public_access as "publicAccess"';
const directory = "profiles p join characters c on c.owner=p.id join garages g on g.owner=p.id";
export async function profileOf(db: DB, id: string): Promise<Profile | undefined> {
  return (
    await db.query("select " + columns + " from " + directory + " where p.id=$1 and not p.locked", [
      id,
    ])
  ).rows[0];
}
export async function load(db: DB, id: string): Promise<Bootstrap> {
  const profile = await profileOf(db, id);
  if (!profile) return { profile: null, state: null, revision: 0, settings: {}, migration: null };
  const {
    rows: [r],
  } = await db.query(
    "select settings,s.state as player,s.revision,m.state as migration from player_settings t left join player_saves s using(owner) left join migration_records m using(owner) where t.owner=$1",
    [id],
  );
  return {
    profile,
    settings: r?.settings ?? {},
    state: r?.player ?? null,
    revision: Number(r?.revision ?? 0),
    migration: r?.migration ?? null,
  };
}
export async function setProfile(db: DB, id: string, p: Omit<Profile, "id">) {
  await db.query(
    "insert into profiles(id,username,bio) values($1,$2,$3) on conflict(id) do update set username=$2,bio=$3",
    [id, p.username, p.bio],
  );
  await db.query(
    "insert into characters(owner,appearance) values($1,$2) on conflict(owner) do update set appearance=$2",
    [id, p.appearance],
  );
  await db.query(
    "insert into garages(owner,public_access) values($1,$2) on conflict(owner) do update set public_access=$2",
    [id, p.publicAccess],
  );
  await db.query("insert into player_settings(owner) values($1) on conflict(owner) do nothing", [
    id,
  ]);
  await audit(db, id, "profile");
  return { id, ...p };
}
export async function access(db: DB, id: string, owner?: string) {
  const { rowCount } = await db.query("select 1 from player_saves where owner=$1", [id]);
  ensure(rowCount, 403, "Chưa có Garage");
  if (!owner || id === owner) return;
  const result = await db.query(
    `select 1 from garages g join profiles p on p.id=g.owner join player_saves s using(owner)
 where g.owner=$2 and not p.locked and (public_access or exists(select 1 from garage_members where owner=$2 and visitor=$1 and expires_at>now()))
 and not exists(select 1 from blocks where (owner=$1 and target=$2) or (owner=$2 and target=$1))`,
    [id, owner],
  );
  ensure(result.rowCount, 403, "Garage riêng tư hoặc lời mời đã hết hạn");
}
export async function blocks(db: DB, id: string) {
  const q = await db.query(
    "select target as id from blocks where owner=$1 union select owner from blocks where target=$1",
    [id],
  );
  return new Set<string>(q.rows.map((row) => row.id));
}
export async function people(
  db: DB,
  id: string,
  search: string,
  mode: string,
  online: (id: string) => boolean,
  page: number,
) {
  const filters: Record<string, string> = {
    public: '"publicAccess" and not blocked',
    friends: "friend or incoming or outgoing",
    invites: "invited or allowed",
    blocked: "blocked",
    messages: "recent is not null and not blocked",
    all: "not blocked",
  };
  const { rows } = await db.query(
    `with list as (select ${columns},
  exists(select 1 from friendships where a=least($1::uuid,p.id) and b=greatest($1,p.id)) friend,
  exists(select 1 from friend_requests where sender=p.id and recipient=$1) incoming,
  exists(select 1 from friend_requests where sender=$1 and recipient=p.id) outgoing,
  exists(select 1 from garage_members where owner=p.id and visitor=$1 and expires_at>now()) invited,
  exists(select 1 from garage_members where owner=$1 and visitor=p.id and expires_at>now()) allowed,
  exists(select 1 from blocks where owner=$1 and target=p.id) blocked,
  (select max(created_at) from messages where (sender=$1 and recipient=p.id) or (sender=p.id and recipient=$1)) recent
 from ${directory} join player_saves s on s.owner=p.id where p.id<>$1 and not p.locked and
   starts_with(lower(p.username),lower($2)) and not exists(select 1 from blocks where owner=p.id and target=$1 and not exists(select 1 from blocks where owner=$1 and target=p.id)))
 select * from list where ${filters[mode]} order by incoming desc,invited desc,friend desc,recent desc nulls last,lower(username) limit 30 offset $3`,
    [id, search, page * 30],
  );
  return rows.map(({ recent: _, ...p }): Person =>
    p.blocked
      ? { ...p, bio: "", publicAccess: false, online: false }
      : { ...p, online: online(p.id) },
  );
}
async function pair(db: DB, id: string, target: string, allowBlock = false) {
  ensure(id !== target);
  const [a, b] = [id, target].sort();
  await db.query("select pg_advisory_xact_lock(hashtextextended($1,0))", [a + b]);
  ensure(
    (await db.query("select 1 from profiles where id=$1 and not locked", [target])).rowCount,
    404,
    "Không tìm thấy người chơi",
  );
  if (!allowBlock)
    ensure(
      !(
        await db.query(
          "select 1 from blocks where (owner=$1 and target=$2) or (owner=$2 and target=$1)",
          [id, target],
        )
      ).rowCount,
      403,
      "Không thể liên lạc",
    );
}
export async function socialAction(
  db: DB,
  id: string,
  { target, action, reason }: { target: string; action: SocialAction; reason?: string },
) {
  await pair(db, id, target, ["block", "unblock", "report"].includes(action));
  const params = [id, target],
    ordered = [...params].sort();
  switch (action) {
    case "request":
      ensure(
        !(await db.query("select 1 from friendships where a=$1 and b=$2", ordered)).rowCount,
        409,
        "Đã là bạn bè",
      );
      await db.query("insert into friend_requests(sender,recipient) values($1,$2)", params);
      break;
    case "accept":
    case "decline":
      ensure(
        (await db.query("delete from friend_requests where sender=$2 and recipient=$1", params))
          .rowCount,
        409,
        "Lời mời không còn hiệu lực",
      );
      if (action === "accept")
        await db.query("insert into friendships(a,b) values($1,$2)", ordered);
      break;
    case "remove":
      await db.query("delete from friendships where a=$1 and b=$2", ordered);
      await db.query("delete from friend_requests where sender=$1 and recipient=$2", params);
      break;
    case "invite":
      await db.query(
        "insert into garage_members(owner,visitor,expires_at) values($1,$2,now()+interval '1 day') on conflict(owner,visitor) do update set expires_at=excluded.expires_at",
        params,
      );
      break;
    case "revoke":
      await db.query("delete from garage_members where owner=$1 and visitor=$2", params);
      break;
    case "block":
      await db.query(
        "insert into blocks(owner,target) values($1,$2) on conflict do nothing",
        params,
      );
      await db.query("delete from friendships where a=$1 and b=$2", ordered);
      await db.query(
        "delete from friend_requests where (sender=$1 and recipient=$2) or (sender=$2 and recipient=$1)",
        params,
      );
      await db.query(
        "delete from garage_members where (owner=$1 and visitor=$2) or (owner=$2 and visitor=$1)",
        params,
      );
      break;
    case "unblock":
      await db.query("delete from blocks where owner=$1 and target=$2", params);
      break;
    case "report":
      ensure(reason, 422, "Hãy mô tả lý do báo cáo");
      await db.query("insert into reports(reporter,target,reason) values($1,$2,$3)", [
        id,
        target,
        reason,
      ]);
      break;
  }
  await audit(db, id, "social." + action);
  return { ok: true };
}
export async function sendChat(
  db: DB,
  id: string,
  room: string,
  body: string,
  recipient?: string,
): Promise<Chat> {
  if (recipient) await pair(db, id, recipient);
  const {
    rows: [msg],
  } = await db.query(
    `insert into messages(sender,recipient,room,body) values ($1,$2,$3,$4)
 returning id,sender,recipient,body,created_at as created,(select username from profiles where id=$1) username`,
    [id, recipient ?? null, recipient ? null : room, body],
  );
  return msg;
}
export async function dmHistory(db: DB, id: string, target: string): Promise<Chat[]> {
  await pair(db, id, target);
  const q = await db.query(
    `select m.id,sender,recipient,body,username, m.created_at as created from messages m join profiles p on p.id=m.sender
 where (sender=$1 and recipient=$2) or (sender=$2 and recipient=$1) order by m.created_at desc limit 60`,
    [id, target],
  );
  return q.rows.reverse();
}
