// Standalone test process only. No HTTP or WebSocket debug actions exist in the shipped server.
import { matchMaker } from "@colyseus/core";
if (process.env.APP_ENV !== "development" || !process.send) throw Error("Development IPC required");
await import("../../server/index.ts");
process.on("message", ({ room }) => {
  const target = matchMaker.getLocalRoomById(room);
  if (!target) throw Error("Missing test room");
  target.onUncaughtException(new Error("Test fault"), "onMessage");
});
