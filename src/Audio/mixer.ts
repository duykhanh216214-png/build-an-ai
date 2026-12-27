import { preference, updatePreference } from "../Data/preferences"
import { assets, type Clip } from "./library";
import type { Camera } from "three";
export const defaults = {
  master: 78,
  music: 36,
  sfx: 80,
  environment: 50,
  ui: 68,
  spatial: true,
  mute: false,
};
export type Levels = typeof defaults;
export type Bus = Exclude<keyof Levels, "spatial" | "mute" | "master">;
export type Point = { x: number; y: number; z: number };

export function preferences(): Levels {
  const p = { ...defaults };
  try {
    const raw = preference("audio") ?? {} as Partial<Levels>;
    for (const key of Object.keys(p) as (keyof Levels)[]) {
      const v = raw[key];
      if (key === "mute" || key === "spatial") {
        if (typeof v === "boolean") p[key] = v;
      } else if (typeof v==="number"&&Number.isFinite(v)) p[key] = Math.min(100, Math.max(0, v));
    }
  } catch {}
  return p;
}
type Voice = {
  gain: GainNode;
  pan?: StereoPannerNode;
  source?: AudioBufferSourceNode;
  at?: Point;
  volume: number;
  clip?: Clip;
};
type Loop = Voice & { pitch: number; clip: Clip };
export type Layer = { clip: Clip; volume: number; pitch?: number; at?: Point };
export class Mixer {
  levels = preferences();
  private ctx?: AudioContext;
  private buses = new Map<string, GainNode>();
  private cache = new Map<Clip, Promise<AudioBuffer | undefined>>();
  private voices: Voice[] = [];
  private loops = new Map<string, Loop>();
  private last = new Map<Clip, number>();
  private camera?: Camera;
  private music?: Clip;
  private paused = false;
  unlock() {
    try {
      if (!this.ctx) {
        const c = (this.ctx = new AudioContext());
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -7;
        limiter.knee.value = 6;
        limiter.ratio.value = 15;
        limiter.attack.value = 0.002;
        limiter.release.value = 0.23;
        limiter.connect(c.destination);
        for (const key of ["master", "music", "ui", "environment", "sfx"]) {
          const gain = c.createGain();
          gain.gain.value = 0;
          gain.connect(this.buses.get("master") ?? limiter);
          this.buses.set(key, gain);
        }
        this.apply();
        for (const k of [
          "tap1",
          "tap2",
          "tap3",
          "slider",
          "open",
          "icon",
        ] as const)
          void this.buffer(k);
      }
      if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
    } catch {}
  }
  visibility() {
    if (!this.ctx) return;
    if (document.hidden) void this.ctx.suspend().catch(() => {});
    else this.unlock();
  }
  dispose() {
    const old = this.ctx;
    this.ctx = undefined;
    this.cache.clear();
    this.buses.clear();
    this.last.clear();
    this.voices = [];
    this.loops.clear();
    this.camera = undefined;
    this.music = undefined;
    if (old) void old.close().catch(() => {});
  }
  private buffer(key: Clip) {
    const c = this.ctx!;
    let task = this.cache.get(key);
    if (!task) {
      task = fetch(import.meta.env.BASE_URL + "assets/audio/" + assets[key])
        .then((r) => {
          if (!r.ok) throw new Error(r.statusText);
          return r.arrayBuffer();
        })
        .then((data) => c.decodeAudioData(data))
        .catch(() => {
          console.warn("Audio unavailable", assets[key]);
          return undefined;
        });
      this.cache.set(key, task);
    }
    return task;
  }
  set(changes: Partial<Levels>) {
    Object.assign(this.levels, changes);
    try {
      updatePreference("audio",{...this.levels});
    } catch {}
    this.apply();
  }
  private apply() {
    for (const [k, node] of this.buses) {
      const level = this.levels[k as Bus | "master"] / 100;
      const target =
        k === "master" && this.levels.mute
          ? 0
          : this.paused && k !== "ui" && k !== "master"
            ? level * 0.24
            : level;
      node.gain.setTargetAtTime(target, node.context.currentTime, 0.034);
    }
  }
  private voice(): Voice {
    const c = this.ctx!,
      gain = c.createGain(),
      pan = c.createStereoPanner?.();
    if (pan) pan.connect(gain);
    return { gain, pan, volume: 0 };
  }
  private position(v: Voice, fade = 0.06) {
    const cam = this.camera,
      now = v.gain.context.currentTime;
    let volume = v.volume,
      pan = 0;
    if (cam && v.at && this.levels.spatial) {
      const x = v.at.x - cam.position.x,
        y = v.at.y - cam.position.y,
        z = v.at.z - cam.position.z;
      const dist = Math.hypot(x, y, z),
        right = cam.matrixWorld.elements;
      pan =
        (0.82 * (x * right[0] + y * right[1] + z * right[2])) /
        Math.max(0.55, dist);
      volume /= 1 + 0.18 * Math.max(0, dist - 0.65) ** 2;
    }
    v.gain.gain.setTargetAtTime(volume, now, fade);
    v.pan?.pan.setTargetAtTime(pan, now, fade);
  }
  play(
    clip: Clip,
    at?: Point,
    volume = 0.47,
    bus: Bus = assets[clip].startsWith("ui/") ||
    assets[clip].startsWith("business/") ||
    assets[clip].startsWith("ai/")
      ? "ui"
      : "sfx",
    delay = 0,
  ) {
    const c = this.ctx;
    if (!c || this.levels.mute || document.hidden || !this.levels[bus]) return;
    const stamp = performance.now();
    if (
      stamp - (this.last.get(clip) ?? -Infinity) <
      (clip === "cash" ? 5000 : clip === "slider" ? 105 : 120)
    )
      return;
    this.last.set(clip, stamp);
    void this.buffer(clip).then((b) => {
      if (
        !b ||
        this.ctx !== c ||
        performance.now() - stamp > 1400 ||
        document.hidden
      )
        return;
      if (this.voices.some((v) => v.source && v.clip === clip)) return;
      let v = this.voices.find((v) => !v.source);
      if (!v) {
        if (this.voices.length >= 12) return;
        v = this.voice();
        this.voices.push(v);
      }
      const s = (v.source = c.createBufferSource());
      v.at = at;
      v.clip = clip;
      v.volume = volume * (bus === "ui" ? 0.66 : 1);
      v.gain.connect(this.buses.get(bus)!);
      v.gain.gain.value = 0;
      this.position(v, 0.002);
      s.buffer = b;
      s.playbackRate.value = 0.968 + Math.random() * 0.064;
      s.connect(v.pan ?? v.gain);
      s.onended = () => {
        s.disconnect();
        v!.gain.disconnect();
        v!.source = undefined;
        s.onended = null;
      };
      s.start(c.currentTime + delay);
    });
  }
  tap() {
    this.play(
      (["tap1", "tap2", "tap3"] as const)[Math.floor(Math.random() * 3)],
      undefined,
      0.29,
    );
  }
  private retire(id: string, time: number) {
    const v = this.loops.get(id);
    if (!v) return;
    this.loops.delete(id);
    const now = v.gain.context.currentTime;
    v.gain.gain.setTargetAtTime(0, now, time / 5);
    v.source?.stop(now + time);
  }
  private layer(id: string, l: Layer, music = false) {
    const c = this.ctx!;
    const old = this.loops.get(id);
    if (old) {
      old.volume = l.volume;
      old.at = l.at;
      old.pitch = l.pitch ?? 1;
      old.source?.playbackRate.setTargetAtTime(old.pitch, c.currentTime, 0.27);
      return;
    }
    const v: Loop = { ...this.voice(), ...l, pitch: l.pitch ?? 1 };
    this.loops.set(id, v);
    void this.buffer(l.clip).then((b) => {
      if (!b || this.loops.get(id) !== v) return;
      if (music) {
        if (this.music !== l.clip) {
          this.loops.delete(id);
          return;
        }
        for (const key of this.loops.keys())
          if (key.startsWith("music/") && key !== id) this.retire(key, 2.6);
      }
      const s = (v.source = c.createBufferSource());
      v.gain.connect(this.buses.get(music ? "music" : "environment")!);
      v.gain.gain.value = 0;
      this.position(v, music ? 0.68 : 0.21);
      s.loop = true;
      s.buffer = b;
      s.playbackRate.value = v.pitch;
      s.connect(v.pan ?? v.gain);
      s.onended = () => {
        s.disconnect();
        v.gain.disconnect();
        s.onended = null;
      };
      s.start(0, music ? 0 : Math.random() * b.duration);
    });
  }
  scene(track: Clip, layers: Map<string, Layer>) {
    if (!this.ctx) return;
    if (this.music !== track) {
      this.music = track;
      this.layer("music/" + track, { clip: track, volume: 0.54 }, true);
    }
    for (const key of this.loops.keys())
      if (!key.startsWith("music/") && !layers.has(key)) this.retire(key, 0.45);
    for (const [key, l] of layers) this.layer(key, l);
  }
  listen(camera: Camera, paused: boolean) {
    this.camera = camera;
    if (paused !== this.paused) {
      this.paused = paused;
      this.apply();
    }
    for (const v of this.loops.values())
      if (v.at && v.source) this.position(v, 0.16);
    for (const v of this.voices) if (v.source && v.at) this.position(v);
  }
}
