import { z } from "zod";
import { options, emotes, type Intent } from "../src/Online/protocol";
import { goods } from "../src/Shop/catalog";
import { slots } from "../src/Assembly/system";
import { keys } from "../src/Power/ports";
export class Fault extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export function ensure(ok: unknown, status = 422, message = "Thao tác không hợp lệ"): asserts ok {
  if (!ok) throw new Fault(status, message);
}
export const uuid = z.uuid(),
  index = z.int().nonnegative(),
  id = z.int().positive();
const bounded = (max: number) => index.max(max);
export const text = (n: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(n)
    .regex(/^[^\p{Cc}\p{Cf}]+$/u);
const pc = z.string().regex(/^(main|pc-[1-9]\d{0,14})$/),
  machine = pc.or(z.literal(""));
const good = z.enum(goods.map((p) => p.id));
const name = text(32);
const fleet = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.enum(["create", "copy"]),
    name,
    frame: good.optional(),
    bay: index.optional(),
  }),
  z.strictObject({ type: z.enum(["bay", "power", "run", "pause", "store"]) }),
  z.strictObject({ type: z.literal("sell"), part: good }),
  z.strictObject({ type: z.literal("rename"), name }),
  z.strictObject({ type: z.enum(["select", "transfer"]), id: pc }),
  z.strictObject({ type: z.literal("assign"), id: z.string().regex(/^(main|ai-[1-9]\d{0,14})$/) }),
  z.strictObject({ type: z.literal("move"), bay: index }),
  z.strictObject({ type: z.literal("delete"), confirm: pc }),
]);
const glass = z.strictObject({
  mode: bounded(2),
  accent: bounded(4),
  opacity: bounded(4),
  blur: bounded(4),
  clock12: z.boolean(),
  motion: z.boolean(),
});
const axis = z.number().min(-10000).max(10000),
  coord = z.tuple([axis, axis, axis]);
export const intent = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("buy"),
    cart: z
      .record(z.string(), id.max(10000))
      .refine(
        (c) => Object.keys(c).length > 0 && Object.keys(c).every((k) => good.safeParse(k).success),
      ),
  }),
  z.strictObject({ kind: z.literal("fleet"), cmd: fleet }),
  z.strictObject({
    kind: z.literal("infrastructure"),
    action: z
      .enum(["grid", "router", "hub", "plan", "cooling", "breaker", "wan", "cable", "socket"])
      .or(z.int().min(-1).max(2)),
  }),
  z.strictObject({ kind: z.literal("install"), slot: z.enum(slots), part: good }),
  z.strictObject({ kind: z.literal("remove"), slot: z.enum(slots) }),
  z.strictObject({ kind: z.literal("internal"), wire: z.enum(keys) }),
  z.strictObject({
    kind: z.enum([
      "collect",
      "lamp",
      "crate",
      "cover",
      "psu",
      "power",
      "restart",
      "bios",
      "os",
      "reset",
    ]),
  }),
  z.strictObject({ kind: z.literal("take"), target: z.enum(["shelf", "crate"]) }),
  z.strictObject({ kind: z.literal("drive"), drive: z.enum(["m2", "sata", "hdd"]) }),
  z.strictObject({ kind: z.literal("desktop"), theme: bounded(2), glass: glass.optional() }),
  z.strictObject({
    kind: z.literal("lab"),
    action: z.enum(["configure", "start", "pause", "resume", "clear"]),
    model: bounded(2),
    set: bounded(7),
  }),
  z.strictObject({
    kind: z.literal("ai"),
    action: z.enum(["create", "run", "pause", "evolve", "select"]),
    n: bounded(4),
    name: z
      .string()
      .max(32)
      .regex(/^[^\p{Cc}\p{Cf}]*$/u),
  }),
  z.strictObject({
    kind: z.literal("contract"),
    action: z.enum(["accept", "decline", "deliver", "train"]),
    id,
    pc: machine,
    model: bounded(2),
  }),
  z.strictObject({ kind: z.literal("mail"), id, archive: z.boolean() }),
  z.strictObject({ kind: z.literal("lighting"), rgb: bounded(5), graphite: z.boolean() }),
  z.strictObject({ kind: z.literal("outlet"), slot: z.int().min(-6).max(-4) }),
  z.strictObject({ kind: z.literal("lift"), id: pc }),
  z.strictObject({
    kind: z.literal("place"),
    id: pc,
    pose: z.strictObject({ x: axis, z: axis, yaw: axis, support: z.int().min(-1) }).optional(),
  }),
  z.strictObject({ kind: z.literal("unplug"), id }),
  z.strictObject({
    kind: z.literal("plug"),
    wire: z.strictObject({ id, port: z.int(), via: z.array(coord).max(48), pc }),
  }),
  z.strictObject({
    kind: z.literal("pulse"),
    paused: z.boolean(),
    menu: z.boolean(),
    bios: z.boolean(),
  }),
]) satisfies z.ZodType<Intent>;
export const envelope = z.strictObject({ key: uuid, revision: index, action: intent });
const appearance = z.strictObject({
  hair: bounded(options.hair.length - 1),
  color: bounded(options.color.length - 1),
  skin: bounded(options.skin.length - 1),
  face: bounded(options.face.length - 1),
  coat: bounded(options.coat.length - 1),
  accessory: bounded(options.accessory.length - 1),
});
export const profile = z.strictObject({
  username: z.string().regex(/^[A-Za-z0-9_]{3,24}$/),
  bio: text(160).or(z.literal("")),
  appearance,
  publicAccess: z.boolean(),
});
const vol = z.number().min(0).max(100);
export const settings = z.strictObject({
  audio: z
    .strictObject({
      master: vol,
      music: vol,
      sfx: vol,
      environment: vol,
      ui: vol,
      spatial: z.boolean(),
      mute: z.boolean(),
    })
    .optional(),
  quality: z.literal([0, 0.75, 1, 1.5]).optional(),
  hints: z.boolean().optional(),
  graphite: z.boolean().optional(),
  rgb: bounded(5).optional(),
});
export const social = z.strictObject({
  target: uuid,
  action: z.enum([
    "request",
    "accept",
    "decline",
    "remove",
    "invite",
    "revoke",
    "block",
    "unblock",
    "report",
  ]),
  reason: text(500).min(3).optional(),
});
export const chat = z.strictObject({ recipient: uuid.optional(), body: text(360) });
export const controls = z.strictObject({
  x: z.int().min(-1).max(1),
  z: z.int().min(-1).max(1),
  yaw: axis,
  run: z.boolean(),
  jump: z.boolean(),
  seq: bounded(0xffffffff),
});
export const emote = z.enum(emotes);
export const destination = z.strictObject({ owner: uuid.optional() });
