// The hosted staging server gets only read + write-once access to import JSON.
export function stagingArchive(origin: string, token: string) {
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(origin) || !/^[A-Za-z0-9_-]{43,128}$/.test(token))
    throw Error("Invalid staging archive configuration");
  const base = origin + "/functions/v1/garage-archive";
  const file = /^\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/[a-f0-9]{64}\.json$/;
  const send = async (path: string, bytes?: Buffer) => {
    if (path && !file.test(path)) return null;
    return fetch(base + path, {
      method: bytes ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: bytes && new Uint8Array(bytes),
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    }).catch(() => null);
  };
  return {
    async check() {
      const response = await send("");
      await response?.body?.cancel();
      return response?.status === 200;
    },
    async upload(path: string, data: Buffer, _options: { contentType: string; upsert: false }) {
      const response = await send("/" + path, data);
      await response?.body?.cancel();
      return { error: response?.status !== 201 };
    },
    async download(path: string) {
      const response = await send("/" + path);
      if (!response?.ok) return { data: null };
      return { data: await response.blob() };
    },
  };
}
