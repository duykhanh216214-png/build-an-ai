import type { Settings } from "../Online/protocol";
let cloud: { settings: Settings; updateSettings(value: Settings): void } | undefined;
export function useSettings(store: typeof cloud) {
  cloud = store;
}
const keys = {
  audio: "garage.audio.v1",
  quality: "garage.resolution",
  hints: "garage.hints",
  graphite: "garage.finish",
  rgb: "garage.rgb",
};
function fromDevice(k: keyof Settings) {
  try {
    const raw = localStorage.getItem(keys[k]);
    if (raw === null) return;
    return k === "graphite" ? raw !== "ice" : JSON.parse(raw);
  } catch {
    return;
  }
}
export function legacySettings(): Settings {
  const s: Settings = {};
  for (const k of Object.keys(keys) as (keyof Settings)[]) {
    const v = fromDevice(k);
    if (k === "audio" && v && typeof v === "object") {
      const levels = ["master", "music", "sfx", "environment", "ui"];
      if (
        levels.every((name) => typeof v[name] === "number" && v[name] >= 0 && v[name] <= 100) &&
        typeof v.spatial === "boolean" &&
        typeof v.mute === "boolean"
      ) {
        s.audio = {
          master: v.master,
          music: v.music,
          sfx: v.sfx,
          environment: v.environment,
          ui: v.ui,
          spatial: v.spatial,
          mute: v.mute,
        };
      }
    } else if (k === "quality" && [0, 0.75, 1, 1.5].includes(v)) s.quality = v;
    else if (k === "rgb" && Number.isInteger(v) && v >= 0 && v <= 5) s.rgb = v;
    else if ((k === "graphite" || k === "hints") && typeof v === "boolean") s[k] = v;
  }
  return s;
}
export function preference<K extends keyof Settings>(k: K): Settings[K] {
  return cloud ? cloud.settings[k] : fromDevice(k);
}
export function updatePreference<K extends keyof Settings>(k: K, value: Settings[K]) {
  if (cloud) return cloud.updateSettings({ [k]: value });
  // Device writes are only used by the isolated legacy regression harness.
  if (import.meta.env?.PROD && import.meta.env.MODE !== "legacy-test") return;
  try {
    localStorage.setItem(
      keys[k],
      k === "graphite" ? (value ? "carbon" : "ice") : JSON.stringify(value),
    );
  } catch {
    /* browser storage disabled */
  }
}
