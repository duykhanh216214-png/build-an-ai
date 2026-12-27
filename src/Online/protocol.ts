import type { Save } from "../Data/game";
import type { Levels } from "../Audio/mixer";
import type { Slot } from "../Assembly/system";
import type { Wire, Drive } from "../Power/ports";
import type { Glass } from "../OS/windows";
import type { Action } from "../Infrastructure/actions";
import type { operate } from "../Fleet/actions";
import type { Point } from "../Workshop/geometry";

export type Appearance = {
  hair: number;
  color: number;
  skin: number;
  face: number;
  coat: number;
  accessory: number;
};
export const options = {
  hair: ["Tóc xoăn", "Cắt ngắn", "Tóc búi", "Sát đầu"],
  color: ["#35282b", "#884836", "#dbc496", "#36546b", "#6c4692"],
  skin: ["#f6c9a1", "#df976b", "#b16f49", "#7d4932", "#56352a"],
  face: ["Tươi cười", "Tập trung", "Điềm tĩnh"],
  coat: ["#f37e36", "#2ba89e", "#5989e6", "#a071de", "#e7e9e7", "#be4762"],
  accessory: ["Tai nghe", "Mắt kính", "Không đeo"],
};
export const starter: Appearance = { hair: 0, color: 0, skin: 1, face: 0, coat: 0, accessory: 0 };
export type Profile = {
  id: string;
  username: string;
  bio: string;
  appearance: Appearance;
  publicAccess: boolean;
};
export type Person = Profile & {
  online: boolean;
  friend: boolean;
  incoming: boolean;
  outgoing: boolean;
  invited: boolean;
  blocked: boolean;
  allowed: boolean;
};
export type Settings = {
  audio?: Levels;
  quality?: number;
  hints?: boolean;
  rgb?: number;
  graphite?: boolean;
};
export type Bootstrap = {
  profile: Profile | null;
  settings: Settings;
  state: Save | null;
  revision: number;
  migration: "review" | "rejected" | "approved" | "committed" | null;
};
export type SocialAction =
  | "request"
  | "accept"
  | "decline"
  | "remove"
  | "block"
  | "unblock"
  | "invite"
  | "revoke"
  | "report";
export type Chat = {
  id: string;
  sender: string;
  username: string;
  body: string;
  recipient: string | null;
  created: string;
};
export const emotes = ["wave", "cheer", "nod", "work"] as const;
export type Emote = (typeof emotes)[number];
export type Member = { id: string; username: string; appearance: Appearance };
export type Pose = {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  seq: number;
};
export type RoomInfo = {
  roomId: string;
  owner: string | null;
  label: string;
  capacity: number;
  members: Member[];
};
export type Destination = { owner?: string };
export type Controls = {
  x: number;
  z: number;
  yaw: number;
  run: boolean;
  jump: boolean;
  seq: number;
};
type Simple<K extends string> = K extends string ? { kind: K } : never;
export type Intent =
  | { kind: "buy"; cart: Record<string, number | undefined> }
  | { kind: "fleet"; cmd: Parameters<typeof operate>[1] }
  | { kind: "infrastructure"; action: Action }
  | { kind: "install"; slot: Slot; part: string }
  | { kind: "remove"; slot: Slot }
  | { kind: "internal"; wire: Wire }
  | Simple<
      "collect" | "lamp" | "crate" | "cover" | "psu" | "power" | "restart" | "bios" | "os" | "reset"
    >
  | { kind: "take"; target: "shelf" | "crate" }
  | { kind: "drive"; drive: Drive }
  | { kind: "desktop"; theme: number; glass?: Glass }
  | {
      kind: "lab";
      action: "configure" | "start" | "pause" | "resume" | "clear";
      model: number;
      set: number;
    }
  | {
      kind: "ai";
      action: "create" | "run" | "pause" | "evolve" | "select";
      n: number;
      name: string;
    }
  | {
      kind: "contract";
      action: "accept" | "decline" | "deliver" | "train";
      id: number;
      pc: string;
      model: number;
    }
  | { kind: "mail"; id: number; archive: boolean }
  | { kind: "lighting"; rgb: number; graphite: boolean }
  | { kind: "outlet"; slot: number }
  | { kind: "lift"; id: string }
  | { kind: "place"; id: string; pose?: { x: number; z: number; yaw: number; support: number } }
  | { kind: "unplug"; id: number }
  | { kind: "plug"; wire: { id: number; port: number; via: Point[]; pc: string } }
  | { kind: "pulse"; paused: boolean; menu: boolean; bios: boolean };

export type Snapshot = { revision: number; state: Save; replay?: boolean };
export const legacyKey = "build-an-ai.garage.v2";
export const tokenName = "build-an-ai.online.auth.v1";
