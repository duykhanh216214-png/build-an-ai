import { randomBytes } from "node:crypto";
import { Room, matchMaker, type Client } from "@colyseus/core";
import { pack } from "../src/Online/poses";
import { Movement } from "../src/Player/movement";
import type { Save } from "../src/Data/game";
import type { Controls, Pose, Member, Chat, RoomInfo } from "../src/Online/protocol";
import { freeSpot, inputKeys, walk, obstructed } from "../src/Online/space";
import { active, type Identity } from "./auth";
import { transaction } from "./db";
import { env, runtime } from "./config";
import { log, metrics } from "./observability";
import { ensure, controls, emote, Fault } from "./validation";
import { access, blocks, profileOf } from "./community";
import { view } from "../src/Online/public";

type Player = {
  user: Identity;
  client: Client;
  room: Space;
  member: Member;
  blocked: Set<string>;
  m: Movement;
  position: ReturnType<typeof freeSpot>;
  seq: number;
  keys: Set<string>;
  moved: number;
  lastEmote: number;
  yaw: number;
  jump: boolean;
  lastPing: number;
};
const rooms = new Map<string, Space>();
const players = new Map<string, Player>();
const pending = new Map<string, string>();
export const online = (id: string) => players.has(id);
export function participant(user: Identity) {
  const p = players.get(user.id);
  ensure(p && p.user.session === user.session, 403, "Hãy kết nối lại phòng");
  if (user.expires > p.user.expires) p.user = user;
  return p;
}
export function station(user: Identity) {
  const p = participant(user);
  ensure(p.room.owner === user.id, 403, "Chỉ chủ Garage được thay đổi tài sản");
  return { position: p.position, connection: p.client.sessionId };
}
export function status() {
  let world = 0,
    garages = 0,
    capacity = 0;
  for (const r of rooms.values()) {
    if (r.owner) garages++;
    else world++;
    capacity += r.maxClients;
  }
  return { players: players.size, world, garages, capacity, seats: pending.size };
}
const canSee = (a: Player, b: Player) => !a.blocked.has(b.user.id) && !b.blocked.has(a.user.id);
export function dispatch(message: Chat, senderRoom: string) {
  const p = players.get(message.sender);
  if (!p) return;
  const matches = message.recipient
    ? [p, players.get(message.recipient)]
    : (rooms.get(senderRoom)?.participants.values() ?? []);
  for (const v of matches) if (v && canSee(v, p)) v.client.send("chat", message);
}
export function publish(id: string, d: Save, revision: number) {
  const r = [...rooms.values()].find((r) => r.owner === id);
  if (!r || r.revision >= revision) return;
  const old = r.stateView;
  r.revision = revision;
  r.stateView = d;
  if (
    old &&
    (old.fleet.bays !== d.fleet.bays ||
      JSON.stringify(old.workshop?.places) !== JSON.stringify(d.workshop?.places))
  ) {
    for (const p of r.participants.values())
      if (obstructed(p.position, d)) {
        const others = [...r.participants.values()]
          .filter((other) => p !== other)
          .map((v) => v.position);
        p.position.copy(freeSpot(others, d, p.user.id !== id));
        p.m.stop();
      }
  }
  if (r.participants.size === 1 && r.participants.has(id)) return;
  const visible = view(d),
    json = JSON.stringify(visible);
  if (json === r.lastView) return;
  r.lastView = json;
  for (const p of r.participants.values()) if (p.user.id !== id) p.client.send("garage", visible);
}
export function kick(id: string, code = 4101) {
  const p = players.get(id);
  if (p) {
    p.room.forget(p);
    p.client.leave(code);
  }
}
export function notify(id: string) {
  players.get(id)?.client.send("social", true);
}
export async function refreshMembership(id: string, profileChanged = false) {
  const p = players.get(id);
  if (p) {
    const info = await transaction(async (db) => ({
      profile: profileChanged ? await profileOf(db, id) : undefined,
      blocked: await blocks(db, id),
    }));
    p.blocked = info.blocked;
    if (info.profile)
      p.member = { id, username: info.profile.username, appearance: info.profile.appearance };
    p.room.roster();
  }
  const room = [...rooms.values()].find((r) => r.owner === id);
  if (!room) return;
  if (profileChanged)
    room.label = (await transaction((db) => profileOf(db, id)))?.username ?? room.label;
  await room.recheck();
  room.roster();
}
class Space extends Room {
  owner?: string;
  label = "Aera Exchange";
  participants = new Map<string, Player>();
  stateView?: Save;
  revision = -1;
  lastView = "";
  private checking?: Promise<void>;
  onCreate({ owner }: { owner?: string }) {
    this.owner = owner;
    this.maxClients = owner ? env.GARAGE_CAPACITY : env.WORLD_CAPACITY;
    this.maxMessagesPerSecond = 48;
    this.seatReservationTimeout = 10;
    this.onMessage("move", (c, msg) => {
      const p = this.player(c),
        r = controls.safeParse(msg);
      if (!p) return;
      if (!r.success) {
        c.leave(4100);
        return;
      }
      const v: Controls = r.data;
      if (v.seq <= p.seq) return;
      p.seq = v.seq;
      p.moved = performance.now();
      p.yaw = v.yaw;
      p.keys = inputKeys(v);
      if (v.jump && !p.jump) p.m.jump();
      p.jump = v.jump;
    });
    this.onMessage("emote", (c, msg) => {
      const p = this.player(c),
        v = emote.safeParse(msg);
      if (!p || !v.success || Date.now() - p.lastEmote < 1250) return;
      p.lastEmote = Date.now();
      for (const q of this.participants.values())
        if (canSee(q, p)) q.client.send("emote", { id: p.user.id, name: v.data });
    });
    this.onMessage("pong", (c, msg) => {
      const p = this.player(c);
      if (!p || !p.lastPing || msg !== p.lastPing) return;
      metrics.rtt += Date.now() - p.lastPing;
      metrics.rttSamples++;
      p.lastPing = 0;
    });
    // Set the simulation first. With no existing loop, setting patchRate=null
    // arms Colyseus' fallback clock, shortening the delta used by movement.
    this.setTimestep((delta) => this.step(delta), 50);
    this.patchRate = null;
    this.clock.setInterval(() => this.recheck(), 10000);
    rooms.set(this.roomId, this);
  }
  player(c: Client) {
    const p = this.participants.get(c.auth?.id);
    return p?.client === c ? p : undefined;
  }
  async onJoin(c: Client) {
    const user: Identity = c.auth;
    ensure(user && pending.get(user.id) === c.sessionId && !runtime.stopping, 403);
    const { me, owner, save, blocked } = await transaction(async (db) => {
      await active(db, user);
      await access(db, user.id, this.owner);
      const me = await profileOf(db, user.id);
      const owner = this.owner ? await profileOf(db, this.owner) : undefined;
      const save = this.owner
        ? (await db.query("select state,revision from player_saves where owner=$1", [this.owner]))
            .rows[0]
        : null;
      return { me, owner, save, blocked: await blocks(db, user.id) };
    });
    ensure(me && (!this.owner || (owner && save)) && pending.get(user.id) === c.sessionId, 403);
    pending.delete(user.id);
    if (owner) {
      this.label = owner.username;
      if (Number(save.revision) > this.revision) {
        this.stateView = save.state;
        this.revision = Number(save.revision);
      }
    }
    if (players.has(user.id)) kick(user.id, 4102);
    const member = { id: user.id, username: me.username, appearance: me.appearance };
    const p: Player = {
      user,
      client: c,
      room: this,
      member,
      blocked,
      m: new Movement(),
      position: freeSpot(
        [...this.participants.values()].map((p) => p.position),
        this.stateView,
        !!this.owner && this.owner !== user.id,
      ),
      seq: 0,
      keys: new Set(),
      moved: 0,
      lastEmote: 0,
      yaw: 0,
      jump: false,
      lastPing: 0,
    };
    this.participants.set(user.id, p);
    players.set(user.id, p);
    metrics.joins++;
    if (this.stateView && this.owner !== user.id) c.send("garage", view(this.stateView));
    this.roster();
  }
  roster() {
    for (const p of this.participants.values()) {
      const data: RoomInfo = {
        roomId: this.roomId,
        owner: this.owner ?? null,
        label: this.label,
        capacity: this.maxClients,
        members: [...this.participants.values()].filter((v) => canSee(p, v)).map((v) => v.member),
      };
      p.client.send("roster", data);
    }
  }
  step(delta: number) {
    const now = performance.now(),
      poses: Pose[] = [];
    for (const p of this.participants.values()) {
      if (p.user.expires <= Date.now()) {
        kick(p.user.id);
        continue;
      }
      if (now - p.moved > 420) p.keys.clear();
      if (delta > 0)
        walk(p.m, p.position, p.keys, p.yaw, Math.min(delta, 100) / 1000, this.stateView);
      poses.push({
        id: p.user.id,
        x: p.position.x,
        y: p.m.height,
        z: p.position.z,
        yaw: p.yaw,
        speed: p.m.velocity.length(),
        seq: p.seq,
      });
    }
    // Drop congested peers before encoding so every recipient has the same roster order.
    for (const p of this.participants.values()) {
      if ((p.client.ref as import("ws").WebSocket).bufferedAmount > 131072) {
        kick(p.user.id, 4105);
        continue;
      }
    }
    if (!this.participants.size) return;
    const active =
      poses.length === this.participants.size
        ? poses
        : poses.filter((v) => this.participants.has(v.id));
    const shared = pack(active);
    for (const p of this.participants.values()) {
      const hidden = active.some((v) => !canSee(p, this.participants.get(v.id)!));
      p.client.sendBytes(
        "poses",
        hidden ? pack(active.filter((v) => canSee(p, this.participants.get(v.id)!))) : shared,
      );
    }
  }
  async recheck() {
    // An explicit ACL change arriving during a scheduled poll needs a fresh read.
    if (this.checking) await this.checking;
    this.checking = this.checkRoster();
    await this.checking;
  }
  private async checkRoster() {
    try {
      const people = [...this.participants.values()];
      if (!people.length) return;
      const allowed = await transaction(async (db) => {
        const q = await db.query(
          `select s.id,session_valid(s.id,s.sid) and not p.locked as valid,
           ($3::uuid is null or (g.owner is not null and exists(select from profiles h where h.id=g.owner and not h.locked) and
           (g.owner=s.id or ((g.public_access or exists(select from garage_members m where m.owner=g.owner and m.visitor=s.id and m.expires_at>now())) and
           not exists(select from blocks b where (b.owner=g.owner and b.target=s.id) or (b.owner=s.id and b.target=g.owner)))))) as allowed
         from unnest($1::uuid[],$2::uuid[]) s(id,sid)
         join profiles p on p.id=s.id left join garages g on g.owner=$3`,
          [people.map((p) => p.user.id), people.map((p) => p.user.session), this.owner ?? null],
        );
        return new Map(q.rows.map((r) => [r.id, r]));
      });
      for (const p of people) {
        if (players.get(p.user.id) !== p) continue;
        const a = allowed.get(p.user.id);
        if (!a?.valid || !a.allowed) kick(p.user.id, a?.valid ? 4103 : 4101);
        else {
          p.lastPing = Date.now();
          p.client.send("ping", p.lastPing);
        }
      }
    } catch {
      for (const p of this.participants.values()) kick(p.user.id, 4105);
    } finally {
      this.checking = undefined;
    }
  }
  forget(p: Player) {
    if (players.get(p.user.id) === p) players.delete(p.user.id);
    if (this.participants.delete(p.user.id)) {
      metrics.disconnects++;
      this.roster();
    }
  }
  onLeave(c: Client) {
    const p = this.player(c);
    if (p) this.forget(p);
  }
  onDispose() {
    rooms.delete(this.roomId);
    for (const p of this.participants.values())
      if (players.get(p.user.id) === p) players.delete(p.user.id);
  }
  onUncaughtException(e: Error, method: string) {
    if (method === "onJoin") return;
    metrics.roomFailures++;
    log("error", "room_exception", { method });
    void this.disconnect(4105);
  }
}
export class WorldRoom extends Space {}
export class GarageRoom extends Space {}
export async function setupRooms() {
  await matchMaker.setup();
  matchMaker.defineRoomType("world", WorldRoom);
  matchMaker.defineRoomType("garage", GarageRoom);
  await matchMaker.accept();
}
// Admission runs serially only around the local matchmaker. DB access is outside the queue.
let ticket: Promise<void> = Promise.resolve();
export function reserve(user: Identity, owner?: string) {
  const promise = ticket.then(async () => {
    ensure(!runtime.stopping && runtime.ready, 503, "Server đang khởi động lại");
    ensure(!pending.has(user.id), 409, "Đang giữ chỗ trong phòng");
    const name = owner ? "garage" : "world";
    let listing;
    for (const r of rooms.values()) {
      if (r.owner !== owner) continue;
      const info = await matchMaker.getRoomById(r.roomId);
      if (!info) continue;
      const reserved = owner && owner !== user.id && !r.participants.has(owner) ? 1 : 0;
      if (!info.locked && info.clients < r.maxClients - reserved) {
        listing = info;
        break;
      }
      if (owner) throw new Fault(409, "Garage đã đầy");
    }
    listing ??= await matchMaker.createRoom(name, { owner });
    const sessionId = randomBytes(24).toString("hex");
    const seat = await matchMaker.reserveSeatFor(listing, {}, { ...user, sessionId });
    pending.set(user.id, sessionId);
    setTimeout(() => {
      if (pending.get(user.id) === sessionId) pending.delete(user.id);
    }, 10500).unref();
    return seat;
  });
  ticket = promise.then(
    () => {},
    () => {},
  );
  return promise;
}

export function validSeat(url: URL) {
  const token = url.searchParams.get("sessionId");
  const [, process, room] = url.pathname.split("/");
  if (
    !token ||
    !rooms.has(room) ||
    process !== matchMaker.processId ||
    url.pathname !== "/" + process + "/" + room
  )
    return false;
  return matchMaker.getLocalRoomById(room)?.hasReservedSeat(token);
}
