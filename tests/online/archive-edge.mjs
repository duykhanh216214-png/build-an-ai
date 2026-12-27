// Node 24, no cloud credentials. Exercise the actual function and adapter against in-memory Storage.
import assert from "node:assert/strict";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { stagingArchive } from "../../server/archive.ts";

const hash = (data) => createHash("sha256").update(data).digest("hex");
const token = randomBytes(32).toString("base64url");
const origin = "https://test.supabase.co";
const apiKey = "sb_secret_" + randomBytes(20).toString("hex");
const template = readFileSync("supabase/functions/garage-archive/index.ts", "utf8");
const endpoint = origin + "/functions/v1/garage-archive";
const limit = 4 * 1024 * 1024;
const meta = {
  id: "garage-imports",
  public: false,
  file_size_limit: limit,
  allowed_mime_types: ["application/json"],
};
const objects = new Map();
const save = Buffer.from('{"cash":1500}');
const path = randomUUID() + "/" + hash(save) + ".json";
const tokenHeaders = {
  Authorization: "Bearer " + token,
  "Content-Type": "application/json",
};
let handle;
let calls = 0;
const oldFetch = globalThis.fetch;
const oldDeno = globalThis.Deno;
const settings = {
  SUPABASE_URL: origin,
  SUPABASE_SECRET_KEYS: JSON.stringify({ default: apiKey }),
};
globalThis.Deno = {
  env: { get: (key) => settings[key] },
  serve: (handler) => {
    handle = handler;
  },
};
globalThis.fetch = async (url, options) => {
  assert.equal(options.redirect, "error");
  if (url.startsWith(endpoint)) return handle(new Request(url, options));
  ++calls;
  assert.equal(options.headers.apikey, apiKey);
  if (url === origin + "/storage/v1/bucket/garage-imports") return Response.json(meta);
  const prefix = origin + "/storage/v1/object/garage-imports/";
  assert.ok(url.startsWith(prefix));
  const target = url.slice(prefix.length);
  if (options.method === "POST") {
    assert.equal(options.headers["x-upsert"], "false");
    if (objects.has(target)) return new Response(apiKey, { status: 409 });
    objects.set(target, Buffer.from(options.body));
    return new Response(apiKey, { status: 200 });
  }
  if (objects.has(target)) return new Response(objects.get(target));
  return new Response(apiKey, { status: 404 });
};
async function load(source) {
  await import(
    "data:text/javascript;base64," + Buffer.from(stripTypeScriptTypes(source)).toString("base64")
  );
}
function request(suffix = "", method = "GET", body = null, headers = tokenHeaders) {
  return handle(new Request(endpoint + suffix, { method, body, headers }));
}
try {
  await load(template);
  assert.equal((await request()).status, 401);
  await load(template.replace("ARCHIVE_TOKEN_SHA256", hash(token)));
  assert.equal((await request("", "GET", null, {})).status, 401);
  assert.equal(
    (await request("", "GET", null, { Authorization: "Bearer " + token + "X" })).status,
    401,
  );
  assert.equal((await request("/" + path + "?foo")).status, 404);
  assert.equal((await request("/" + path.replace(".json", ".jpg"))).status, 404);
  assert.equal((await request("/" + path, "DELETE")).status, 405);
  assert.equal((await request("/" + path, "PUT", save)).status, 405);
  assert.equal((await request("/" + path.replace("/", "%2F"))).status, 404);
  assert.equal(calls, 0);

  const archive = stagingArchive(origin, token);
  assert.equal((await archive.download("../other")).data, null);
  assert.equal(calls, 0);
  assert.equal(await archive.check(), true);
  assert.equal((await archive.download(path)).data, null);
  const write = { upsert: false, contentType: "application/json" };
  assert.equal((await archive.upload(path, save, write)).error, false);
  assert.equal((await archive.upload(path, save, write)).error, true);
  assert.equal(await (await archive.download(path)).data.text(), save.toString());
  assert.equal((await request("/" + path, "POST", "{}")).status, 400);
  const invalidBody = "not json";
  assert.equal(
    (await request("/" + randomUUID() + "/" + hash(invalidBody) + ".json", "POST", invalidBody))
      .status,
    400,
  );
  const tooLarge = Buffer.alloc(limit + 1);
  assert.equal((await request("/" + path, "POST", tooLarge)).status, 400);
  assert.equal(
    (
      await request("/" + path, "POST", save, {
        ...tokenHeaders,
        "Content-Type": "image/png",
      })
    ).status,
    415,
  );
  const max = Buffer.from('{"k":"' + "a".repeat(limit - 8) + '"}');
  assert.equal(max.length, limit);
  const maxPath = randomUUID() + "/" + hash(max) + ".json";
  assert.equal((await archive.upload(maxPath, max, write)).error, false);
  assert.equal((await archive.download(maxPath)).data.size, limit);
  objects.set(path, Buffer.from("{}"));
  assert.equal((await archive.download(path)).data, null);
  meta.public = true;
  assert.equal(await archive.check(), false);
  assert.equal((await request("/" + path)).status, 503);
  meta.public = false;
  meta.allowed_mime_types.push("text/*");
  assert.equal(await archive.check(), false);
  meta.allowed_mime_types.pop();
  delete settings.SUPABASE_SECRET_KEYS;
  assert.equal(await archive.check(), false);
  console.log(
    "Private archive auth, bucket, immutable writes, digest, replay, MIME and size boundaries passed",
  );
} finally {
  globalThis.fetch = oldFetch;
  globalThis.Deno = oldDeno;
}
