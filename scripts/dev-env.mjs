// Local CLI credentials stay in ignored files. Refuse non-loopback or hosted projects.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { localSettings } from "./local-settings.mjs";
const { client, server } = localSettings(
  execFileSync("supabase", ["status", "-o", "env"], { encoding: "utf8" }),
);
const put = (name, vars) =>
  writeFileSync(
    name,
    Object.entries(vars)
      .map(([k, v]) => k + "=" + v + "\n")
      .join(""),
    { mode: 0o600 },
  );
put(".env.local", client);
put("server/.env.local", server);
console.log("Local files configured.");
