import { getRequest } from "@tanstack/react-start/server";
import { isIP } from "node:net";
import { getSql } from "@/lib/db";
import { requireUserId } from "@/lib/auth/verify.server";

export class AdminForbiddenError extends Error {
  readonly status = 403;

  constructor(message = "Forbidden") {
    super(message);
    this.name = "AdminForbiddenError";
  }
}

export type AdminContext = {
  userId: string;
  permissions: string[];
};

type AdminAccessRow = {
  user_id: string;
  permissions: string[] | null;
};

/**
 * Resolve admin access from the signed-in server session and persisted RBAC.
 * Never accepts a user ID or role supplied by the browser.
 */
export async function requireAdminContext(
  requiredPermission?: string,
): Promise<AdminContext> {
  const userId = await requireUserId();
  const sql = await getSql();
  const rows = await sql.query<AdminAccessRow>(
    `SELECT
       au.user_id,
       COALESCE(array_agg(DISTINCT permission) FILTER (WHERE permission IS NOT NULL), ARRAY[]::TEXT[]) AS permissions
     FROM admin_users au
     LEFT JOIN admin_user_roles aur ON aur.user_id = au.user_id
     LEFT JOIN admin_roles ar ON ar.id = aur.role_id
     LEFT JOIN LATERAL unnest(ar.permissions) AS p(permission) ON TRUE
     WHERE au.user_id = $1
       AND au.status = 'active'
     GROUP BY au.user_id
     LIMIT 1`,
    [userId],
  );

  const row = rows[0];
  if (!row) throw new AdminForbiddenError();
  const permissions = row.permissions ?? [];
  if (
    requiredPermission &&
    !permissions.includes("*") &&
    !permissions.includes(requiredPermission)
  ) {
    throw new AdminForbiddenError("Insufficient admin permission");
  }

  return { userId: row.user_id, permissions };
}

export type AdminAuditInput = {
  action: string;
  resourceType: string;
  resourceId?: string | null;
  beforeData?: unknown;
  afterData?: unknown;
  reason?: string | null;
};

/**
 * Append-only audit entry for admin configuration and access-management actions.
 * Financial mutations must write their audit row inside the same DB transaction
 * as the corresponding ledger mutation; do not use this standalone helper for
 * money-moving operations.
 */
export async function recordAdminAudit(
  actorUserId: string,
  input: AdminAuditInput,
): Promise<void> {
  let request: Request | undefined;
  try {
    request = getRequest();
  } catch {
    request = undefined;
  }
  const userAgent = request?.headers.get("user-agent") ?? null;
  const forwardedFor = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request?.headers.get("x-real-ip")?.trim();
  const candidateIp = realIp || forwardedFor || null;
  const ip =
    candidateIp && /^(?:\d{1,3}\.){3}\d{1,3}$|^[0-9a-fA-F:]+$/.test(candidateIp)
      ? candidateIp
      : null;

  const sql = await getSql();
  await sql.query(
    `INSERT INTO admin_audit_logs (
       actor_user_id, action, resource_type, resource_id,
       before_data, after_data, reason, request_ip, user_agent
     ) VALUES ($1, $2, $3, $4, $5::JSONB, $6::JSONB, $7, $8::INET, $9)`,
    [
      actorUserId,
      input.action,
      input.resourceType,
      input.resourceId ?? null,
      input.beforeData === undefined ? null : JSON.stringify(input.beforeData),
      input.afterData === undefined ? null : JSON.stringify(input.afterData),
      input.reason ?? null,
      ip,
      userAgent,
    ],
  );
}
