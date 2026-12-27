const allowed = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_API_URL",
  "VITE_WORLD_WS_URL",
];
const loopback = (x) => ["localhost", "127.0.0.1", "[::1]"].includes(x.hostname);
export function clientPolicy(env) {
  if (Object.keys(env).some((k) => k.startsWith("VITE_") && !allowed.includes(k)))
    throw Error("Unexpected VITE_ variable");
  if (
    !allowed.every((k) => env[k]) ||
    !/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(env.VITE_SUPABASE_PUBLISHABLE_KEY)
  )
    throw Error(
      "Four public settings and a Supabase publishable key are required. See .env.example",
    );
  const db = new URL(env.VITE_SUPABASE_URL),
    api = new URL(env.VITE_API_URL),
    ws = new URL(env.VITE_WORLD_WS_URL);
  const local = [db, api, ws].every(loopback);
  if (
    ![db, api, ws].every((x) => loopback(x) === local) ||
    (local && ["staging", "production"].includes(process.env.APP_ENV)) ||
    api.protocol !== (local ? "http:" : "https:") ||
    db.protocol !== api.protocol ||
    env.VITE_SUPABASE_URL !== db.origin ||
    env.VITE_API_URL !== api.origin + "/api/v1" ||
    env.VITE_WORLD_WS_URL !== api.origin.replace(/^http/, "ws")
  )
    throw Error("Invalid endpoint configuration");
  return {
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; connect-src 'self' " +
      [api.origin, ws.origin, db.origin].join(" ") +
      "; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=(), payment=()",
  };
}
