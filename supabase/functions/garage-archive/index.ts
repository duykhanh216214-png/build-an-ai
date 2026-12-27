// Staging only. At deployment substitute the SHA-256 hex digest, never the token.
// verify_jwt=false because the server credential is NOT a user access token.
import { Buffer } from "node:buffer";
import { createHash, timingSafeEqual } from "node:crypto";

const pinned = "ARCHIVE_TOKEN_SHA256";
const bucket = "garage-imports";
const limit = 4 * 1024 * 1024;
const route =
  /^\/(?:functions\/v1\/)?garage-archive(?:\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/([a-f0-9]{64})\.json)|\/?)$/;
const headers = {
  "cache-control": "private, no-store",
  "content-type": "application/json",
};
const reply = (status: number) => new Response("{}", { status, headers });

function allowed(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([A-Za-z0-9_-]{43,128})$/)?.[1];
  return (
    !!token &&
    /^[a-f0-9]{64}$/.test(pinned) &&
    timingSafeEqual(
      createHash("sha256").update(token).digest(),
      Buffer.from(pinned, "hex"),
    )
  );
}

// Bound actual bytes as well as Content-Length, including chunked responses.
async function verified(body: Request | Response, sha: string) {
  if (!body.body || Number(body.headers.get("content-length")) > limit)
    return null;
  const reader = body.body.getReader();
  const parts: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > limit) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  const data = Buffer.concat(parts, bytes);
  if (createHash("sha256").update(data).digest("hex") !== sha) return null;
  try {
    const parsed = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(data),
    );
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? data
      : null;
  } catch {
    return null;
  }
}

Deno.serve(async (request: Request) => {
  if (!allowed(request)) return reply(401);
  const url = new URL(request.url);
  const match = route.exec(url.pathname);
  if (!match || url.search) return reply(404);
  const [, path, sha] = match;
  const upload = request.method === "POST";
  if (request.method !== "GET" && !(upload && path)) return reply(405);
  try {
    const origin = Deno.env.get("SUPABASE_URL");
    const key =
      JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default ||
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!key || !origin) return reply(503);
    const storage = (endpoint: string, bytes?: Uint8Array) =>
      fetch(origin + "/storage/v1/" + endpoint, {
        method: bytes ? "POST" : "GET",
        headers: {
          apikey: key,
          ...(!key.startsWith("sb_secret_")
            ? { Authorization: "Bearer " + key }
            : {}),
          ...(bytes
            ? { "Content-Type": "application/json", "x-upsert": "false" }
            : {}),
        },
        body: bytes,
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });

    const info = await storage("bucket/" + bucket);
    if (!info.ok) return reply(503);
    const meta = await info.json();
    if (
      meta.id !== bucket ||
      meta.public !== false ||
      Number(meta.file_size_limit) !== limit ||
      meta.allowed_mime_types?.length !== 1 ||
      meta.allowed_mime_types[0] !== "application/json"
    )
      return reply(503);
    if (!path) return reply(200);

    const endpoint = "object/" + bucket + "/" + path;
    if (upload) {
      if (
        request.headers.get("content-type")?.split(";")[0] !==
        "application/json"
      )
        return reply(415);
      const body = await verified(request, sha);
      if (!body) return reply(400);
      const result = await storage(endpoint, body);
      await result.body?.cancel();
      return reply(result.ok ? 201 : result.status === 409 ? 409 : 503);
    }
    const result = await storage(endpoint);
    if (!result.ok) return reply(result.status === 404 ? 404 : 503);
    const data = await verified(result, sha);
    return data ? new Response(data, { headers }) : reply(502);
  } catch {
    return reply(503);
  }
});
