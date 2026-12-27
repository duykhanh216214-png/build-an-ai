import { Client, type Room, type SeatReservation } from "@colyseus/sdk";
import { unpack } from "./poses";
import { Vector3 } from "three";
import type { Save } from "../Data/game";
import type { Movement } from "../Player/movement";
import type {
  Bootstrap,
  Chat,
  Emote,
  Intent,
  Pose,
  Profile,
  RoomInfo,
  Settings,
  Snapshot,
} from "./protocol";
import { visit, type Visible } from "./visiting";
import { API, RequestError, message } from "./api";

// Reuse references for unchanged GPU resources and the existing Garage memoization.
function share<T>(a: T, b: T): T {
  if (
    a === b ||
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return b;
  const keys = Object.keys(b) as (keyof T)[];
  let same = keys.length === Object.keys(a).length;
  for (const k of keys) {
    b[k] = share(a[k], b[k]);
    if (!Object.hasOwn(a, k) || a[k] !== b[k]) same = false;
  }
  return same ? a : b;
}
export class GameDataService {
  room?: Room;
  info?: RoomInfo;
  profile: Profile;
  state: Save;
  settings: Settings;
  revision: number;
  delivered = false;
  activity: Visible["activity"] = {};
  messages: Chat[] = [];
  latest = new Map<string, Pose>();
  gestures = new Map<string, { name: Emote; time: number }>();
  private listeners = new Set<() => void>();
  private version = 0;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  stamp = () => this.version;
  changed = () => {
    this.version++;
    this.listeners.forEach((fn) => fn());
  };
  onSave?: (state: Save) => void;
  onError?: (message: string) => void;
  closed = false;
  overlay = false;
  near = false;
  navigate?: (owner?: string) => void;
  private menu = false;
  get inMenu() {
    return this.menu;
  }
  set inMenu(value: boolean) {
    if (value !== this.menu) {
      this.menu = value;
      this.changed();
    }
  }
  social = 0;
  notification = "";
  private received = false;
  private sequence = 0;
  private sent = -Infinity;
  private lastFrame = 0;
  private healthTimer?: number;
  private settingsTimer?: number;
  private needsUpdate: Settings = {};
  private settingsQueue: Promise<void> = Promise.resolve();
  private queue: Promise<unknown> = Promise.resolve();
  private ticking = false;
  private pausedAtServer = false;
  private remembered = new Map<number, Vector3>();
  private lastCorrection = 0;
  private ack = 0;
  private offset = new Vector3();
  get visiting() {
    return !!this.owner && this.owner !== this.profile.id;
  }
  constructor(
    public api: API,
    data: Bootstrap,
    public owner: string | undefined,
    private lost: (reason: number) => void,
  ) {
    this.profile = data.profile!;
    this.revision = data.revision;
    this.state = data.state!;
    this.settings = data.settings;
  }
  async connect() {
    const seat = await this.api.request<SeatReservation>("/join", { owner: this.owner });
    if (this.closed) return;
    const room = await new Client(this.api.ws).consumeSeatReservation(seat);
    if (this.closed) {
      await room.leave();
      return;
    }
    this.room = room;
    room.reconnection.enabled = false;
    this.lastFrame = performance.now();
    room.onLeave((code) => this.fail(code));
    room.onError(() => this.fail(4105));
    room.onMessage("roster", (info: RoomInfo) => {
      this.info = info;
      this.changed();
    });
    room.onMessage("chat", (msg: Chat) => this.addMessage(msg));
    room.onMessage("social", () => {
      this.social++;
      this.changed();
    });
    room.onMessage("ping", (t) => room.send("pong", t));
    room.onMessage("garage", (data: Visible) => {
      if (!this.visiting) return;
      this.delivered = data.delivered;
      const activity = share(this.activity, data.activity);
      const changed =
        activity !== this.activity ||
        this.state.fleet.activeId !== data.activeId ||
        this.state.fleet.bays !== data.bays;
      this.activity = activity;
      this.state = this.received ? share(this.state, visit(data)) : visit(data);
      this.received = true;
      this.onSave?.(this.state);
      if (changed) this.changed();
    });
    room.onMessage("emote", ({ id, name }: { id: string; name: Emote }) =>
      this.gestures.set(id, { name, time: performance.now() }),
    );
    room.onMessage("poses", (frame: Uint8Array) => {
      const members = this.info?.members;
      if (!members) return;
      let data: Pose[];
      try {
        data = unpack(frame, members);
      } catch {
        this.fail(4105);
        return;
      }
      this.lastFrame = performance.now();
      this.latest.clear();
      for (const p of data) this.latest.set(p.id, p);
    });
    await new Promise<void>((resolve, reject) => {
      const poll = () => {
        if (this.closed || performance.now() - started > 10000) {
          reject(new RequestError(503, "Không nhận được dữ liệu phòng"));
          return;
        }
        if (this.info && this.latest.has(this.profile.id) && (!this.visiting || this.received))
          resolve();
        else window.setTimeout(poll, 35);
      };
      const started = performance.now();
      poll();
    });
    // A long WebGL compile may delay the event loop. Give already queued frames
    // one turn to arrive before treating a stale heartbeat as a disconnect.
    let stale = false;
    this.healthTimer = window.setInterval(() => {
      const silent = performance.now() - this.lastFrame > 9000;
      if (stale && silent) this.fail(4105);
      stale = silent;
    }, 1500);
    if (this.owner === this.profile.id)
      await this.command({ kind: "pulse", paused: false, bios: false, menu: false });
  }
  addMessage(msg: Chat) {
    if (!this.messages.some((x) => x.id === msg.id)) {
      this.messages = [...this.messages.slice(-119), msg];
      this.changed();
    }
  }
  fail(reason: number) {
    if (this.closed) return;
    void this.close();
    this.lost(reason);
  }
  async close() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.healthTimer);
    clearTimeout(this.settingsTimer);
    if (document.pointerLockElement) document.exitPointerLock();
    try {
      if (this.room?.connection.isOpen)
        await Promise.race([
          this.room.leave(),
          new Promise((resolve) => window.setTimeout(resolve, 2500)),
        ]);
    } catch {
      /* already closed */
    }
  }
  updateSettings(s: Settings) {
    this.settings = { ...this.settings, ...s };
    Object.assign(this.needsUpdate, s);
    clearTimeout(this.settingsTimer);
    this.settingsTimer = window.setTimeout(() => void this.flushSettings(), 250);
  }
  flushSettings() {
    clearTimeout(this.settingsTimer);
    if (!Object.keys(this.needsUpdate).length) return this.settingsQueue;
    this.settingsQueue = this.settingsQueue.then(async () => {
      if (this.closed) return;
      const patch = this.needsUpdate;
      if (!Object.keys(patch).length) return;
      this.needsUpdate = {};
      try {
        await this.api.request("/settings", patch);
      } catch (e) {
        this.needsUpdate = { ...patch, ...this.needsUpdate };
        this.problem(e);
      }
    });
    return this.settingsQueue;
  }
  private problem(e: unknown) {
    if (this.closed) return;
    if (!(e instanceof RequestError) || e.status >= 500 || e.status === 401 || e.status === 403) {
      this.fail(e instanceof RequestError && e.status === 401 ? 4101 : 4105);
      return;
    }
    this.onError?.(message(e));
  }
  private accept(s: Snapshot) {
    if (this.closed || s.revision < this.revision) return;
    this.state = share(this.state, s.state);
    this.revision = s.revision;
    this.onSave?.(this.state);
  }
  async drain() {
    await this.queue;
    await this.flushSettings();
  }
  command(action: Intent, success?: () => void, failed?: (msg: string) => void): Promise<boolean> {
    if (this.closed || this.profile.id !== this.owner) return Promise.resolve(false);
    const key = crypto.randomUUID(),
      pending = this.queue.then(async () => {
        if (this.closed) return false;
        const request = { key, revision: this.revision, action };
        try {
          let result: Snapshot;
          try {
            result = await this.api.request<Snapshot>("/command", request);
          } catch (e) {
            if (this.closed || (e instanceof RequestError && e.status < 500)) throw e;
            result = await this.api.request<Snapshot>("/command", request);
          }
          if (this.closed) return false;
          this.accept(result);
          success?.();
          return true;
        } catch (e) {
          if (this.closed) return false;
          if (e instanceof RequestError && e.status === 409) {
            try {
              const b = await this.api.request<Bootstrap>("/me");
              if (b.state) this.accept({ state: b.state, revision: b.revision });
            } catch {
              this.fail(4105);
            }
          }
          failed?.(message(e));
          this.problem(e);
          return false;
        }
      });
    this.queue = pending;
    return pending;
  }
  pulse(paused: boolean, menu: boolean, bios: boolean) {
    if (
      this.ticking ||
      this.visiting ||
      !this.owner ||
      this.closed ||
      (paused && this.pausedAtServer)
    )
      return;
    this.ticking = true;
    void this.command({ kind: "pulse", paused, menu, bios })
      .then((saved) => {
        if (saved) this.pausedAtServer = paused;
      })
      .finally(() => (this.ticking = false));
  }
  emote(name: Emote) {
    if (!this.closed) this.room?.send("emote", name);
  }
  move(keys: Set<string>, yaw: number, p: Vector3, m: Movement, dt: number, freeze = false) {
    if (this.closed || !this.room) return;
    const now = performance.now();
    if (now - this.sent >= 48) {
      this.sent = now;
      const key = (code: string) => !freeze && !this.overlay && keys.has(code);
      this.room.send("move", {
        seq: ++this.sequence,
        x: +key("KeyD") - +key("KeyA"),
        z: +key("KeyS") - +key("KeyW"),
        jump: key("Space"),
        run: key("ShiftLeft") || key("ShiftRight"),
        yaw: yaw % (Math.PI * 2),
      });
      this.remembered.set(this.sequence, p.clone());
      this.remembered.delete(this.sequence - 60);
    }
    const server = this.latest.get(this.profile.id);
    if (!server) return;
    // Compare against the position at the acknowledged input, not today's predicted pose.
    const previous = this.remembered.get(server.seq);
    if (previous && server.seq > this.ack) {
      this.ack = server.seq;
      this.offset.set(server.x - previous.x, 0, server.z - previous.z);
      if (this.offset.length() < 0.29) this.offset.setScalar(0);
      this.lastCorrection = now;
    }
    if (server.speed < 0.02 && m.velocity.length() < 0.02) {
      this.offset.set(server.x - p.x, 0, server.z - p.z);
      this.lastCorrection = now;
    }
    if (now - this.lastCorrection < 450 && !freeze) {
      if (this.offset.length() > 1.5) {
        p.set(server.x, 0, server.z);
        this.offset.setScalar(0);
      } else if (this.offset.length() > 0.018) {
        const t = 1 - Math.exp(-7 * dt);
        p.addScaledVector(this.offset, t);
        this.offset.multiplyScalar(1 - t);
      }
    }
  }
}
