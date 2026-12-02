import { createServerFn } from "@tanstack/react-start";

export type AdminOverview = {
  authorized: true;
  userId: string;
  permissions: string[];
  activeAdminCount: string;
  roleCount: string;
  auditEvents24h: string;
};

export const getAdminOverview = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminOverview | { authorized: false }> => {
    const [
      { AdminForbiddenError, requireAdminContext },
      { UnauthorizedError },
      { getSql },
    ] = await Promise.all([
      import("@/lib/admin/access.server"),
      import("@/lib/auth/verify.server"),
      import("@/lib/db"),
    ]);

    let admin;
    try {
      admin = await requireAdminContext();
    } catch (error) {
      if (error instanceof AdminForbiddenError || error instanceof UnauthorizedError) {
        return { authorized: false };
      }
      throw error;
    }

    const sql = await getSql();
    const rows = await sql.query<{
      active_admin_count: string;
      role_count: string;
      audit_events_24h: string;
    }>(
      `SELECT
         (SELECT count(*)::text FROM admin_users WHERE status = 'active') AS active_admin_count,
         (SELECT count(*)::text FROM admin_roles) AS role_count,
         (SELECT count(*)::text FROM admin_audit_logs
           WHERE created_at >= now() - interval '24 hours') AS audit_events_24h`,
    );
    const counts = rows[0];
    if (!counts) throw new Error("Unable to load admin overview");

    return {
      authorized: true,
      userId: admin.userId,
      permissions: admin.permissions,
      activeAdminCount: counts.active_admin_count,
      roleCount: counts.role_count,
      auditEvents24h: counts.audit_events_24h,
    };
  },
);
