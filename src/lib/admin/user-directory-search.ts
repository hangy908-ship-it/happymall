import { isIP } from "node:net";
import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { recordAdminAudit, requireAdminContext } from "@/lib/admin/access.server";

type UserStatus = "normal" | "frozen" | "restricted";

type DirectoryFilters = {
  id?: string;
  username?: string;
  email?: string;
  phone?: string;
  status?: string;
  payout?: string;
  binding?: string;
  startDate?: string;
  endDate?: string;
  registrationIp?: string;
  inviterId?: string;
  registrationSource?: string;
};

function parseDirectoryInput(value: unknown) {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const filters = (input.filters && typeof input.filters === "object"
    ? input.filters
    : input) as DirectoryFilters;
  const page = Number(input.page ?? 1);
  const pageSize = Number(input.pageSize ?? 25);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1_000_000) {
    throw new Error("用户列表页码无效");
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new Error("每页数量必须在 1 到 100 之间");
  }

  const clauses = ["NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = u.id)"];
  const params: unknown[] = [];
  const text = (key: keyof DirectoryFilters, max: number) =>
    typeof filters[key] === "string" ? String(filters[key]).trim().slice(0, max) : "";
  const bind = (value: unknown) => {
    params.push(value);
    return "$" + params.length;
  };

  const id = text("id", 128);
  const username = text("username", 160);
  const email = text("email", 254);
  const phone = text("phone", 32);
  const status = text("status", 20);
  const payout = text("payout", 20);
  const binding = text("binding", 20);
  const startDate = text("startDate", 10);
  const endDate = text("endDate", 10);
  const registrationIp = text("registrationIp", 64);
  const inviterId = text("inviterId", 128);
  const registrationSource = text("registrationSource", 20);

  if (id) clauses.push("u.id ILIKE '%' || " + bind(id) + " || '%'");
  if (username) clauses.push("u.name ILIKE '%' || " + bind(username) + " || '%'");
  if (email) clauses.push("u.email ILIKE '%' || " + bind(email) + " || '%'");
  if (phone) clauses.push("COALESCE(u.phone, '') ILIKE '%' || " + bind(phone) + " || '%'");
  if (status && status !== "all") {
    if (!["normal", "frozen", "restricted"].includes(status)) throw new Error("账户状态筛选值无效");
    clauses.push("u.account_status = " + bind(status));
  }
  if (payout && payout !== "all") {
    if (!["bank", "wallet", "crypto"].includes(payout)) throw new Error("收款方式筛选值无效");
    clauses.push("p.method = " + bind(payout));
  }
  if (binding && binding !== "all") {
    if (!["bound", "unbound"].includes(binding)) throw new Error("绑定状态筛选值无效");
    clauses.push(binding === "bound" ? "p.user_id IS NOT NULL" : "p.user_id IS NULL");
  }
  const dateValue = (value: string) => {
    if (!value) return "";
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) throw new Error("日期筛选格式不正确");
    const parsed = new Date(value + "T00:00:00.000Z");
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new Error("日期筛选格式不正确");
    }
    return value;
  };
  const from = dateValue(startDate);
  const to = dateValue(endDate);
  if (from) clauses.push('u."createdAt" >= ' + bind(from) + "::date");
  if (to) clauses.push('u."createdAt" < (' + bind(to) + "::date + INTERVAL '1 day')");
  if (registrationIp) {
    if (isIP(registrationIp) === 0) throw new Error("请输入有效的 IPv4 或 IPv6 注册 IP");
    clauses.push("u.registration_ip = " + bind(registrationIp) + "::inet");
  }
  if (inviterId) clauses.push("u.inviter_id = " + bind(inviterId));
  if (registrationSource && registrationSource !== "all") {
    if (!["unknown", "organic", "referral"].includes(registrationSource)) {
      throw new Error("注册来源筛选值无效");
    }
    clauses.push("u.registration_source = " + bind(registrationSource));
  }

  return { page, pageSize, whereSql: " WHERE " + clauses.join(" AND "), params };
}

const selectUsers =
  'SELECT u.id, u.name, u.email, u.phone, u."createdAt" AS created_at, ' +
  "u.account_status, COALESCE(w.balance, 0)::text AS wallet_balance, " +
  '(SELECT s."createdAt" FROM "session" s WHERE s."userId" = u.id ORDER BY s."createdAt" DESC LIMIT 1) AS last_login_at, ' +
  '(SELECT s."ipAddress" FROM "session" s WHERE s."userId" = u.id ORDER BY s."createdAt" DESC LIMIT 1) AS last_login_ip, ' +
  "u.registration_ip::text AS registered_ip, u.inviter_id, u.registration_source, u.referral_code, " +
  "p.method AS payout_method, o.display_name AS payout_option, p.masked_account, p.created_at AS bound_at " +
  'FROM "user" u LEFT JOIN wallet_accounts w ON w.user_id = u.id ' +
  "LEFT JOIN user_payout_profiles p ON p.user_id = u.id " +
  "LEFT JOIN payout_options o ON o.id = p.option_id ";

export const searchAdminUserDirectory = createServerFn({ method: "POST" })
  .validator((value: unknown) => parseDirectoryInput(value))
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.read");
    const sql = await getSql();
    const offset = (data.page - 1) * data.pageSize;
    const [countRows, summaryRows, rows] = await Promise.all([
      sql.query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM "user" u LEFT JOIN user_payout_profiles p ON p.user_id = u.id' + data.whereSql,
        data.params,
      ),
      sql.query<{
        total: string; bound: string; normal: string; frozen: string;
        restricted: string; with_registration_ip: string; referred: string;
      }>(
        'SELECT COUNT(*)::text AS total, ' +
        'COUNT(*) FILTER (WHERE p.user_id IS NOT NULL)::text AS bound, ' +
        "COUNT(*) FILTER (WHERE u.account_status = 'normal')::text AS normal, " +
        "COUNT(*) FILTER (WHERE u.account_status = 'frozen')::text AS frozen, " +
        "COUNT(*) FILTER (WHERE u.account_status = 'restricted')::text AS restricted, " +
        'COUNT(*) FILTER (WHERE u.registration_ip IS NOT NULL)::text AS with_registration_ip, ' +
        'COUNT(*) FILTER (WHERE u.inviter_id IS NOT NULL)::text AS referred ' +
        'FROM "user" u LEFT JOIN user_payout_profiles p ON p.user_id = u.id' + data.whereSql,
        data.params,
      ),
      sql.query<{
        id: string; name: string; email: string; phone: string | null; created_at: string;
        account_status: UserStatus; wallet_balance: string; last_login_at: string | null;
        last_login_ip: string | null; registered_ip: string | null; inviter_id: string | null;
        registration_source: "unknown" | "organic" | "referral"; referral_code: string;
        payout_method: "bank" | "wallet" | "crypto" | null; payout_option: string | null;
        masked_account: string | null; bound_at: string | null;
      }>(
        selectUsers + data.whereSql +
        ' ORDER BY u."createdAt" DESC, u.id DESC LIMIT $' + (data.params.length + 1) +
        " OFFSET $" + (data.params.length + 2),
        [...data.params, data.pageSize, offset],
      ),
    ]);
    const summary = summaryRows[0];
    const total = Number(countRows[0]?.total ?? 0);
    await recordAdminAudit(admin.userId, {
      action: "user.directory.search",
      resourceType: "user_directory",
      afterData: { page: data.page, pageSize: data.pageSize, total },
    });
    return {
      page: data.page,
      pageSize: data.pageSize,
      total,
      pageCount: Math.ceil(total / data.pageSize),
      summary: {
        total: Number(summary?.total ?? 0),
        bound: Number(summary?.bound ?? 0),
        normal: Number(summary?.normal ?? 0),
        frozen: Number(summary?.frozen ?? 0),
        restricted: Number(summary?.restricted ?? 0),
        withRegistrationIp: Number(summary?.with_registration_ip ?? 0),
        referred: Number(summary?.referred ?? 0),
      },
      users: rows.map((row) => ({
        id: row.id,
        username: row.name,
        email: row.email,
        phone: row.phone,
        registeredAt: row.created_at,
        accountStatus: row.account_status,
        walletBalance: Number(row.wallet_balance),
        lastLoginAt: row.last_login_at,
        lastLoginIp: row.last_login_ip,
        registeredIp: row.registered_ip,
        inviterId: row.inviter_id,
        registrationSource: row.registration_source,
        referralCode: row.referral_code,
        payoutMethod: row.payout_method,
        payoutOption: row.payout_option,
        maskedAccount: row.masked_account,
        boundAt: row.bound_at,
        payoutDetails: null,
        gameRounds: null,
        successfulDepositCount: null,
        successfulDepositAmount: null,
        successfulWithdrawalCount: null,
        successfulWithdrawalAmount: null,
      })),
    };
  });
