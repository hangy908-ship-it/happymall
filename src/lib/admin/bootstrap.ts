import { createServerFn } from "@tanstack/react-start";
import { createHash, timingSafeEqual } from "node:crypto";

const ADMIN_EMAIL = "hangy908@gmail.com";

function tokenDigest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function tokenIsValid(token: string): boolean {
  const expected = process.env.ADMIN_BOOTSTRAP_TOKEN_HASH?.trim().toLowerCase();
  const expiresAt = Number(process.env.ADMIN_BOOTSTRAP_EXPIRES_AT ?? "0");
  if (!expected || !/^[a-f0-9]{64}$/.test(expected) || !Number.isFinite(expiresAt) || Date.now() >= expiresAt) return false;
  const actual = tokenDigest(token);
  return timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
}

export const validateAdminActivation = createServerFn({ method: "GET" })
  .inputValidator((data: { token: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!data.token || data.token.length > 256 || !tokenIsValid(data.token)) return { ok: false };
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    const rows = await sql.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM admin_users WHERE status = 'active'",
    );
    return { ok: rows[0]?.count === "0" };
  });

export const completeAdminActivation = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean; reason?: string }> => {
    if (!data.token || data.token.length > 256 || !tokenIsValid(data.token)) {
      return { ok: false, reason: "invalid_link" };
    }
    const [{ getSessionUser }, { getSql }] = await Promise.all([
      import("@/lib/auth/verify.server"),
      import("@/lib/db"),
    ]);
    const user = await getSessionUser();
    if (!user) return { ok: false, reason: "sign_in_required" };
    if ((user.email ?? "").trim().toLowerCase() !== ADMIN_EMAIL) {
      return { ok: false, reason: "email_mismatch" };
    }

    const sql = await getSql();
    const hash = tokenDigest(data.token);
    const rows = await sql.query<{ user_id: string }>(
      `WITH consumed AS (
         INSERT INTO admin_bootstrap_uses (token_hash, used_at)
         SELECT $1, now()
         WHERE NOT EXISTS (SELECT 1 FROM admin_users WHERE status = 'active')
         ON CONFLICT (token_hash) DO NOTHING
         RETURNING token_hash
       ),
       created AS (
         INSERT INTO admin_users (user_id, status, note, created_by)
         SELECT $2, 'active', 'Initial super administrator activation link', $2
         FROM consumed
         ON CONFLICT (user_id) DO NOTHING
         RETURNING user_id
       ),
       assigned AS (
         INSERT INTO admin_user_roles (user_id, role_id, assigned_by)
         SELECT user_id, 'role_super_admin', user_id FROM created
         ON CONFLICT (user_id, role_id) DO NOTHING
         RETURNING user_id
       ),
       audited AS (
         INSERT INTO admin_audit_logs (actor_user_id, action, resource_type, resource_id, after_data, reason)
         SELECT user_id, 'admin.bootstrap', 'admin_user', user_id,
                jsonb_build_object('role', 'super_admin', 'email', $3::text),
                'Single-use, expiring administrator activation link'
         FROM assigned
         RETURNING actor_user_id
       )
       SELECT actor_user_id AS user_id FROM audited`,
      [hash, user.id, ADMIN_EMAIL],
    );
    if (rows.length === 0) return { ok: false, reason: "already_used_or_initialized" };
    return { ok: true };
  });
