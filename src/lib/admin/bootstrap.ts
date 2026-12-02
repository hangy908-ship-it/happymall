import { createServerFn } from "@tanstack/react-start";

export type AdminBootstrapResult =
  | { ok: true }
  | { ok: false; reason: "not_signed_in" | "email_mismatch" | "email_unverified" | "already_initialized" | "not_configured" };

export const bootstrapFirstAdmin = createServerFn({ method: "POST" }).handler(
  async (): Promise<AdminBootstrapResult> => {
    const [{ getSessionUser, authConfigured }, { getSql }] = await Promise.all([
      import("@/lib/auth/verify.server"),
      import("@/lib/db"),
    ]);

    const configuredEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
    if (!configuredEmail || !authConfigured) {
      return { ok: false, reason: "not_configured" };
    }

    const user = await getSessionUser();
    if (!user) return { ok: false, reason: "not_signed_in" };
    if ((user.email ?? "").trim().toLowerCase() !== configuredEmail) {
      return { ok: false, reason: "email_mismatch" };
    }
    if (!user.emailVerified) return { ok: false, reason: "email_unverified" };

    const sql = await getSql();
    // A single statement makes the first-admin gate and provisioning atomic.
    // The configured email is checked against the verified server session only;
    // no user ID, role, or email is accepted from the browser.
    const rows = await sql.query<{ user_id: string }>(
      `WITH eligible AS (
         SELECT $1::TEXT AS user_id
         WHERE NOT EXISTS (SELECT 1 FROM admin_users WHERE status = 'active')
       ),
       created AS (
         INSERT INTO admin_users (user_id, status, note, created_by)
         SELECT user_id, 'active', 'Initial super administrator bootstrap', user_id
         FROM eligible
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
                jsonb_build_object('role', 'super_admin', 'email', $2::TEXT),
                'One-time first administrator initialization'
         FROM assigned
         RETURNING actor_user_id
       )
       SELECT user_id FROM audited`,
      [user.id, configuredEmail],
    );

    if (rows.length === 0) return { ok: false, reason: "already_initialized" };
    return { ok: true };
  },
);
