// Accept only the credentials of the Supabase CLI development stack.
export function localSettings(output) {
  const local = Object.fromEntries(
    output
      .split(/\r?\n/)
      .map((line) => line.match(/^(\w+)="([^"]+)"$/)?.slice(1))
      .filter(Boolean),
  );
  if (
    !["API_URL", "DB_URL"].every((k) =>
      ["localhost", "127.0.0.1"].includes(new URL(local[k]).hostname),
    ) ||
    !local.PUBLISHABLE_KEY ||
    !local.SECRET_KEY
  )
    throw Error("Supabase local required");
  const client = {
    VITE_SUPABASE_URL: local.API_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
    VITE_API_URL: "http://localhost:2567/api/v1",
    VITE_WORLD_WS_URL: "ws://localhost:2567",
  };
  const server = {
    NODE_ENV: "development",
    APP_ENV: "development",
    PORT: 2567,
    LOG_LEVEL: "info",
    SUPABASE_URL: local.API_URL,
    SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: local.SECRET_KEY,
    DATABASE_URL: local.DB_URL,
    CLIENT_ORIGINS: "http://localhost:5173,http://127.0.0.1:5173",
    MAILPIT_URL: local.MAILPIT_URL,
  };
  return { client, server };
}
