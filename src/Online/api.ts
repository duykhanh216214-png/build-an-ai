import { createClient } from "@supabase/supabase-js";
import { tokenName } from "./protocol";
const {
  VITE_SUPABASE_URL: host,
  VITE_SUPABASE_PUBLISHABLE_KEY: key,
  VITE_API_URL: api,
  VITE_WORLD_WS_URL: ws,
} = import.meta.env;
export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export const message = (err: unknown) =>
  err instanceof RequestError ? err.message : "Không thể liên lạc máy chủ.";
export function configured() {
  try {
    const https = location.protocol === "https:";
    return (
      key?.startsWith("sb_publishable_") &&
      [host, api].every((x) =>
        ["https:", ...(https ? [] : ["http:"])].includes(new URL(x).protocol),
      ) &&
      new URL(ws).protocol ===
        (https ? "wss:" : new URL(api).protocol === "https:" ? "wss:" : "ws:") &&
      api.endsWith("/api/v1")
    );
  } catch {
    return false;
  }
}
export class API {
  ws = ws;
  auth = createClient(host, key, {
    auth: {
      flowType: "pkce",
      autoRefreshToken: true,
      persistSession: true,
      storageKey: tokenName,
      detectSessionInUrl: false,
    },
  }).auth;
  async ready() {
    try {
      const res = await fetch(api.replace(/\/api\/v1$/, "/ready"), {
        cache: "no-store",
        signal: AbortSignal.timeout(6500),
      });
      return res.ok && (await res.json()).ok === true;
    } catch {
      return false;
    }
  }
  async request<T>(path: string, body?: unknown): Promise<T> {
    const {
      data: { session },
    } = await this.auth.getSession();
    if (!session) throw new RequestError(401, "Phiên đã hết hạn. Vui lòng đăng nhập lại.");
    const request = async (token: string) => {
      const res = await fetch(api + path, {
        method: body === undefined ? "GET" : "POST",
        signal: AbortSignal.timeout(path === "/import" ? 24000 : 12500),
        cache: "no-store",
        headers: {
          Authorization: "Bearer " + token,
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new RequestError(res.status, json.error ?? "Không thể thực hiện yêu cầu");
      return json as T;
    };
    return request(session.access_token);
  }
}
