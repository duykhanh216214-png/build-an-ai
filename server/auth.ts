import { createHash } from "node:crypto";
import { auth, type DB } from "./db";
import { ensure, uuid } from "./validation";
export type Identity = { id: string; session: string; expires: number };
const tokens = new Map<string, Identity>();
export async function verify(header?: string): Promise<Identity> {
  ensure(header?.startsWith("Bearer ") && header.length <= 8192, 401, "Vui lòng đăng nhập");
  const token = header!.slice(7),
    k = createHash("sha256").update(token).digest("hex");
  const known = tokens.get(k);
  if (known && known.expires > Date.now()) return known;
  // Supabase Auth checks the signature, project and expiry before reading any claim.
  const { data, error } = await auth.getUser(token);
  ensure(
    !error && data.user?.email_confirmed_at && !data.user.is_anonymous,
    error && error.status! >= 500 ? 503 : 401,
    "Phiên đã hết hạn hoặc tài khoản chưa xác minh",
  );
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  ensure(
    claims.sub === data.user.id &&
      claims.role === "authenticated" &&
      uuid.safeParse(claims.session_id).success &&
      Number.isSafeInteger(claims.exp) &&
      claims.exp * 1000 > Date.now(),
    401,
    "Phiên không hợp lệ",
  );
  const v = { id: data.user.id, session: claims.session_id as string, expires: claims.exp * 1000 };
  if (tokens.size >= 4096) tokens.delete(tokens.keys().next().value!);
  tokens.set(k, v);
  return v;
}
export async function active(db: DB, user: Identity, requiresGarage = false) {
  const {
    rows: [status],
  } = await db.query(
    "select session_valid($1,$2) as valid,(select locked from profiles where id=$1) as locked, not $3::boolean or exists(select from player_saves where owner=$1) as provisioned",
    [user.id, user.session, requiresGarage],
  );
  ensure(status.valid && user.expires > Date.now(), 401, "Phiên đã kết thúc");
  ensure(!status.locked, 403, "Tài khoản đã bị khóa");
  ensure(status.provisioned, 403, "Chưa có Garage");
}
