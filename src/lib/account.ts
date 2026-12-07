import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { isIP } from "node:net";
import { createUserDirectoryXlsx } from "@/lib/admin/xlsx.server";
import { requireUserId } from "@/lib/auth/verify.server";
import { recordAdminAudit, requireAdminContext } from "@/lib/admin/access.server";

type PayoutMethod = "bank" | "wallet" | "crypto";
type PayoutOption = {
  id: string;
  method: PayoutMethod;
  code: string;
  display_name: string;
  asset_code: string | null;
  network_code: string | null;
  enabled: boolean;
  sort_order: number;
};
type BindingInput = {
  method: PayoutMethod;
  optionId: string;
  holderName: string;
  accountNumber?: string;
  account?: string;
  address?: string;
};

function encryptionKey(): Buffer {
  const override = process.env.PAYOUT_DATA_ENCRYPTION_KEY?.trim();
  if (override) {
    const key = Buffer.from(override, "base64");
    if (key.length !== 32) throw new Error("PAYOUT_DATA_ENCRYPTION_KEY must be a base64-encoded 32-byte key");
    return key;
  }
  // Derive a separate payout key from the existing auth master secret. Keep
  // BETTER_AUTH_SECRET stable; rotating it requires re-encrypting payout data.
  const master = process.env.BETTER_AUTH_SECRET?.trim();
  if (!master || master.length < 32) throw new Error("BETTER_AUTH_SECRET is not configured");
  return createHmac("sha256", master).update("happymall:payout:encryption:v1").digest();
}

function derivedKey(purpose: string): Buffer {
  return createHmac("sha256", encryptionKey()).update(purpose).digest();
}

function encryptText(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derivedKey("happymall:payout:encryption:v1"), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

function decryptText(value: string): string {
  const parts = value.split(".");
  if (parts.length !== 3) throw new Error("Invalid encrypted payout data");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    derivedKey("happymall:payout:encryption:v1"),
    Buffer.from(parts[0]!, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(parts[1]!, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(parts[2]!, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function fingerprint(value: string): string {
  return createHmac("sha256", derivedKey("happymall:payout:uniqueness:v1"))
    .update(value, "utf8")
    .digest("hex");
}

function mask(value: string): string {
  const compact = value.replace(/\s+/g, "");
  return "•••• " + compact.slice(-4);
}

function normalizeCryptoAddress(address: string): string {
  const value = address.trim();
  return /^0x[a-fA-F0-9]{40}$/.test(value) ? value.toLowerCase() : value;
}

function validateBinding(input: BindingInput) {
  const method = input?.method as PayoutMethod;
  const optionId = String(input?.optionId ?? "").trim();
  const holderName = String(input?.holderName ?? "").normalize("NFKC").trim();
  if (!["bank", "wallet", "crypto"].includes(method) || !optionId || holderName.length < 2 || holderName.length > 100) {
    throw new Error("请填写有效的收款人姓名并选择收款方式");
  }

  if (method === "bank") {
    const accountNumber = String(input.accountNumber ?? "").replace(/[\s-]/g, "");
    if (!/^[A-Za-z0-9]{6,40}$/.test(accountNumber)) throw new Error("银行卡账户信息格式不正确");
    return {
      method,
      optionId,
      holderName,
      accountValue: accountNumber,
      canonicalAccount: accountNumber.toUpperCase(),
      payload: { holderName, accountNumber },
    };
  }

  if (method === "wallet") {
    const account = String(input.account ?? "").normalize("NFKC").trim();
    if (account.length < 3 || account.length > 120) throw new Error("电子钱包账户信息格式不正确");
    return {
      method,
      optionId,
      holderName,
      accountValue: account,
      canonicalAccount: account.toLowerCase().replace(/\s+/g, ""),
      payload: { holderName, account },
    };
  }

  const address = String(input.address ?? "").trim();
  if (address.length < 12 || address.length > 256) throw new Error("数字货币收款地址格式不正确");
  return {
    method,
    optionId,
    holderName,
    accountValue: address,
    canonicalAccount: normalizeCryptoAddress(address),
    payload: { holderName, address },
  };
}

export const getPayoutOptions = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await getSql();
  return sql.query<PayoutOption>(
    "SELECT id, method, code, display_name, asset_code, network_code, enabled, sort_order " +
    "FROM payout_options WHERE enabled = TRUE ORDER BY method, sort_order, display_name",
  );
});

export const getMyAccountState = createServerFn({ method: "GET" }).handler(async () => {
  const userId = await requireUserId();
  const sql = await getSql();
  const users = await sql.query<{ id: string; name: string; email: string; phone: string; referral_code: string }>(
    'SELECT id, name, email, phone, referral_code FROM "user" WHERE id = $1 LIMIT 1',
    [userId],
  );
  const user = users[0];
  if (!user) throw new Error("User account was not found");

  const profiles = await sql.query<{
    method: PayoutMethod;
    display_name: string;
    masked_account: string;
    payload_ciphertext: string;
  }>(
    "SELECT p.method, o.display_name, p.masked_account, p.payload_ciphertext " +
    "FROM user_payout_profiles p JOIN payout_options o ON o.id = p.option_id " +
    "WHERE p.user_id = $1 LIMIT 1",
    [userId],
  );
  const profile = profiles[0];
  let payout: null | { method: PayoutMethod; optionName: string; holderName: string; maskedAccount: string } = null;
  if (profile) {
    const payload = JSON.parse(decryptText(profile.payload_ciphertext)) as { holderName: string };
    payout = {
      method: profile.method,
      optionName: profile.display_name,
      holderName: payload.holderName,
      maskedAccount: profile.masked_account,
    };
  }
  return {
    id: user.id,
    username: user.name,
    email: user.email,
    phone: user.phone,
    referralCode: user.referral_code,
    bound: Boolean(profile),
    payout,
  };
});

export const submitPayoutBinding = createServerFn({ method: "POST" })
  .validator((data: unknown) => data as BindingInput)
  .handler(async ({ data }) => {
    const userId = await requireUserId();
    const binding = validateBinding(data);
    const sql = await getSql();
    const options = await sql.query<PayoutOption>(
      "SELECT id, method, code, display_name, asset_code, network_code, enabled, sort_order " +
      "FROM payout_options WHERE id = $1 AND method = $2 AND enabled = TRUE LIMIT 1",
      [binding.optionId, binding.method],
    );
    const option = options[0];
    if (!option) return { ok: false as const, reason: "invalid_option" as const };

    let canonical: string;
    if (binding.method === "crypto") {
      canonical = "crypto|" + String(option.asset_code).toUpperCase() + "|" +
        String(option.network_code).toUpperCase() + "|" + binding.canonicalAccount;
    } else {
      canonical = binding.method + "|" + option.code.toUpperCase() + "|" + binding.canonicalAccount;
    }

    const payloadCiphertext = encryptText(JSON.stringify({
      ...binding.payload,
      optionCode: option.code,
      optionName: option.display_name,
      assetCode: option.asset_code,
      networkCode: option.network_code,
    }));
    const holderCiphertext = encryptText(binding.holderName);
    const accountFingerprint = fingerprint(canonical);
    const maskedAccount = mask(binding.accountValue);

    try {
      const inserted = await sql.query<{ id: string }>(
        "WITH inserted AS (" +
        " INSERT INTO user_payout_profiles (" +
        " id, user_id, method, option_id, holder_name_ciphertext, payload_ciphertext, account_fingerprint, masked_account" +
        " ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)" +
        " ON CONFLICT (user_id) DO NOTHING RETURNING id, user_id" +
        " ), event_insert AS (" +
        " INSERT INTO user_payout_profile_events (" +
        " id, profile_id, user_id, event_type, actor_type, actor_user_id, details_ciphertext" +
        " ) SELECT $9, id, user_id, 'bound', 'user', user_id, $10 FROM inserted RETURNING id" +
        " ) SELECT id FROM inserted",
        [
          randomUUID(), userId, binding.method, option.id, holderCiphertext,
          payloadCiphertext, accountFingerprint, maskedAccount, randomUUID(), payloadCiphertext,
        ],
      );

      if (inserted.length === 0) {
        const existing = await sql.query<{ id: string }>(
          "SELECT id FROM user_payout_profiles WHERE user_id = $1 LIMIT 1",
          [userId],
        );
        if (existing.length) return { ok: false as const, reason: "already_bound" as const };
        return { ok: false as const, reason: "invalid_option" as const };
      }

      return {
        ok: true as const,
        payout: {
          method: binding.method,
          optionName: option.display_name,
          holderName: binding.holderName,
          maskedAccount,
        },
      };
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "23505") return { ok: false as const, reason: "duplicate" as const };
      throw error;
    }
  });

export const getAdminUserDirectory = createServerFn({ method: "GET" }).handler(async () => {
  const admin = await requireAdminContext("users.read");
  const canViewPayoutDetails =
    admin.permissions.includes("*") ||
    admin.permissions.includes("users.payout_details.read");
  const sql = await getSql();
  const rows = await sql.query<{
    id: string;
    name: string;
    email: string;
    phone: string;
    created_at: string;
    account_status: "normal" | "frozen" | "restricted";
    wallet_balance: string;
    last_login_at: string | null;
    last_login_ip: string | null;
    registered_ip: string | null;
    inviter_id: string | null;
    registration_source: "unknown" | "organic" | "referral";
    referral_code: string;
    payout_method: PayoutMethod | null;
    payout_option: string | null;
    masked_account: string | null;
    payload_ciphertext: string | null;
    bound_at: string | null;
  }>(
    'SELECT u.id, u.name, u.email, u.phone, u."createdAt" AS created_at, ' +
    "u.account_status, COALESCE(w.balance, 0)::text AS wallet_balance, " +
    '(SELECT s."createdAt" FROM "session" s WHERE s."userId" = u.id ORDER BY s."createdAt" DESC LIMIT 1) AS last_login_at, ' +
    '(SELECT s."ipAddress" FROM "session" s WHERE s."userId" = u.id ORDER BY s."createdAt" DESC LIMIT 1) AS last_login_ip, ' +
    'u.registration_ip::text AS registered_ip, u.inviter_id, u.registration_source, u.referral_code, ' +
    "p.method AS payout_method, o.display_name AS payout_option, p.masked_account, " +
    "p.payload_ciphertext, p.created_at AS bound_at " +
    'FROM "user" u LEFT JOIN wallet_accounts w ON w.user_id = u.id ' +
    'LEFT JOIN user_payout_profiles p ON p.user_id = u.id ' +
    "LEFT JOIN payout_options o ON o.id = p.option_id " +
    'WHERE NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = u.id) ' +
    'ORDER BY u.\"createdAt\" DESC LIMIT 250',
  );
  await recordAdminAudit(admin.userId, {
    action: "user.directory.view",
    resourceType: "user_directory",
  });
  if (canViewPayoutDetails) {
    await recordAdminAudit(admin.userId, {
      action: "user.payout_details.view",
      resourceType: "user_directory",
    });
  }
  return rows.map((row) => ({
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
    // Deposit, withdrawal and game statistics are intentionally left unavailable
    // until those confirmed modules create their own authoritative records.
    gameRounds: null as number | null,
    successfulDepositCount: null as number | null,
    successfulDepositAmount: null as number | null,
    successfulWithdrawalCount: null as number | null,
    successfulWithdrawalAmount: null as number | null,
    inviterId: row.inviter_id,
    registrationSource: row.registration_source,
    referralCode: row.referral_code,
    payoutMethod: row.payout_method,
    payoutOption: row.payout_option,
    maskedAccount: row.masked_account,
    boundAt: row.bound_at,
    payoutDetails: canViewPayoutDetails && row.payload_ciphertext
      ? JSON.parse(decryptText(row.payload_ciphertext)) as Record<string, string>
      : null,
  }));
});

export const getAdminPayoutOptions = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdminContext("users.read");
  const sql = await getSql();
  return sql.query<PayoutOption>(
    "SELECT id, method, code, display_name, asset_code, network_code, enabled, sort_order " +
    "FROM payout_options ORDER BY method, sort_order, display_name",
  );
});

type SaveOptionInput = {
  method: PayoutMethod;
  code?: string;
  displayName: string;
  assetCode?: string;
  networkCode?: string;
};

export const saveAdminPayoutOption = createServerFn({ method: "POST" })
  .validator((data: unknown) => data as SaveOptionInput)
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.payout_options.manage");
    const method = data?.method;
    const displayName = String(data?.displayName ?? "").trim();
    if (!["bank", "wallet", "crypto"].includes(method) || displayName.length < 2 || displayName.length > 100) {
      throw new Error("Invalid payout option");
    }
    const assetCode = method === "crypto" ? String(data.assetCode ?? "").trim().toUpperCase() : null;
    const networkCode = method === "crypto" ? String(data.networkCode ?? "").trim().toUpperCase() : null;
    const code = method === "crypto"
      ? String(assetCode) + ":" + String(networkCode)
      : String(data.code ?? "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "_");
    if (!code || code.length > 80 || (method === "crypto" && (!assetCode || !networkCode || assetCode.length > 20 || networkCode.length > 40))) {
      throw new Error("Invalid payout option code");
    }

    const sql = await getSql();
    const inserted = await sql.query<PayoutOption>(
      "WITH created AS (" +
      " INSERT INTO payout_options (id, method, code, display_name, asset_code, network_code, created_by, updated_by)" +
      " VALUES ($1, $2, $3, $4, $5, $6, $7, $7)" +
      " RETURNING id, method, code, display_name, asset_code, network_code, enabled, sort_order" +
      " ), audit AS (" +
      " INSERT INTO admin_audit_logs (actor_user_id, action, resource_type, resource_id, after_data)" +
      " SELECT $7, 'payout_option.create', 'payout_option', id," +
      " jsonb_build_object('method', method, 'code', code, 'displayName', display_name," +
      " 'assetCode', asset_code, 'networkCode', network_code) FROM created RETURNING id" +
      " ) SELECT * FROM created",
      [randomUUID(), method, code, displayName, assetCode, networkCode, admin.userId],
    );
    return inserted[0] ?? null;
  });

type ToggleOptionInput = { id: string; enabled: boolean };

export const toggleAdminPayoutOption = createServerFn({ method: "POST" })
  .validator((data: unknown) => data as ToggleOptionInput)
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.payout_options.manage");
    if (!data?.id || typeof data.enabled !== "boolean") throw new Error("Invalid payout option update");
    const sql = await getSql();
    const updated = await sql.query<PayoutOption>(
      "WITH previous AS (SELECT * FROM payout_options WHERE id = $1 FOR UPDATE), " +
      "changed AS (" +
      " UPDATE payout_options p SET enabled = $2, updated_by = $3, updated_at = now()" +
      " FROM previous old WHERE p.id = old.id" +
      " RETURNING p.id, p.method, p.code, p.display_name, p.asset_code, p.network_code, p.enabled, p.sort_order" +
      " ), audit AS (" +
      " INSERT INTO admin_audit_logs (actor_user_id, action, resource_type, resource_id, before_data, after_data)" +
      " SELECT $3, 'payout_option.toggle', 'payout_option', changed.id," +
      " jsonb_build_object('enabled', previous.enabled), jsonb_build_object('enabled', changed.enabled)" +
      " FROM changed JOIN previous ON TRUE RETURNING id" +
      " ) SELECT * FROM changed",
      [data.id, data.enabled, admin.userId],
    );
    return updated[0] ?? null;
  });


type AdminUserSearchRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  created_at: string;
  account_status: "normal" | "frozen" | "restricted";
  wallet_balance: string;
  last_login_at: string | null;
  last_login_ip: string | null;
  registered_ip: string | null;
  inviter_id: string | null;
  registration_source: "unknown" | "organic" | "referral";
  referral_code: string;
  payout_method: PayoutMethod | null;
  payout_option: string | null;
  masked_account: string | null;
  payload_ciphertext: string | null;
  bound_at: string | null;
};

function mapAdminUserSearchRows(rows: AdminUserSearchRow[], canViewPayoutDetails: boolean) {
  return rows.map((row) => ({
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
    payoutDetails: canViewPayoutDetails && row.payload_ciphertext
      ? JSON.parse(decryptText(row.payload_ciphertext)) as Record<string, string>
      : null,
  }));
}

const adminUserSearchSelect =
  'SELECT u.id, u.name, u.email, u.phone, u."createdAt" AS created_at, ' +
  'u.account_status, COALESCE(w.balance, 0)::text AS wallet_balance, ' +
  '(SELECT s."createdAt" FROM "session" s WHERE s."userId" = u.id ORDER BY s."createdAt" DESC LIMIT 1) AS last_login_at, ' +
  '(SELECT s."ipAddress" FROM "session" s WHERE s."userId" = u.id ORDER BY s."createdAt" DESC LIMIT 1) AS last_login_ip, ' +
  'u.registration_ip::text AS registered_ip, u.inviter_id, u.registration_source, u.referral_code, ' +
  'p.method AS payout_method, o.display_name AS payout_option, p.masked_account, p.payload_ciphertext, p.created_at AS bound_at ' +
  'FROM "user" u ' +
  'LEFT JOIN wallet_accounts w ON w.user_id = u.id ' +
  'LEFT JOIN user_payout_profiles p ON p.user_id = u.id ' +
  'LEFT JOIN payout_options o ON o.id = p.option_id ';

export const getAdminUsersByRegistrationIp = createServerFn({ method: "GET" })
  .validator((value: unknown) => {
    const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const ip = typeof input.ip === "string" ? input.ip.trim() : "";
    if (!ip || ip.length > 64 || isIP(ip) === 0) {
      throw new Error("请输入有效的 IPv4 或 IPv6 注册 IP");
    }
    return { ip };
  })
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.read");
    const canViewPayoutDetails =
      admin.permissions.includes("*") ||
      admin.permissions.includes("users.payout_details.read");
    const sql = await getSql();
    const [countRows, rows] = await Promise.all([
      sql.query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM "user" u WHERE u.registration_ip = $1::inet ' +
        'AND NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = u.id)',
        [data.ip],
      ),
      sql.query<AdminUserSearchRow>(
        adminUserSearchSelect +
        'WHERE u.registration_ip = $1::inet AND NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = u.id) ' +
        'ORDER BY u."createdAt" DESC, u.id DESC',
        [data.ip],
      ),
    ]);

    await recordAdminAudit(admin.userId, {
      action: "user.registration_ip.search",
      resourceType: "user_directory",
      afterData: { ip: data.ip, resultCount: Number(countRows[0]?.total ?? 0) },
    });

    return {
      ip: data.ip,
      total: Number(countRows[0]?.total ?? 0),
      users: mapAdminUserSearchRows(rows, canViewPayoutDetails),
    };
  });

export const getAdminReferralTree = createServerFn({ method: "GET" })
  .validator((value: unknown) => {
    const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const userId = typeof input.userId === "string" ? input.userId.trim() : "";
    if (!userId || userId.length > 128) throw new Error("请输入有效的用户 ID");
    return { userId };
  })
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.read");
    const sql = await getSql();
    const roots = await sql.query<{
      id: string; name: string; email: string; referral_code: string;
      created_at: string; registration_ip: string | null;
    }>(
      'SELECT id, name, email, referral_code, "createdAt" AS created_at, ' +
      'registration_ip::text AS registration_ip FROM "user" u WHERE u.id = $1 ' +
      'AND NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = u.id) LIMIT 1',
      [data.userId],
    );
    const root = roots[0];
    if (!root) return { root: null, directInviteCount: 0, totalDescendantCount: 0, members: [] };

    const members = await sql.query<{
      id: string; name: string; email: string; phone: string | null;
      inviter_id: string; registration_source: "unknown" | "organic" | "referral";
      referral_code: string; registration_ip: string | null;
      created_at: string; depth: number;
    }>(
      'WITH RECURSIVE referral_tree AS (' +
      ' SELECT u.id, u.name, u.email, u.phone, u.inviter_id, u.registration_source, u.referral_code, ' +
      ' u.registration_ip::text AS registration_ip, u."createdAt" AS created_at, ' +
      ' 1::integer AS depth, ARRAY[u.id]::text[] AS visited ' +
      ' FROM "user" u WHERE u.inviter_id = $1 ' +
      ' AND NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = u.id) ' +
      ' UNION ALL ' +
      ' SELECT child.id, child.name, child.email, child.phone, child.inviter_id, child.registration_source, child.referral_code, ' +
      ' child.registration_ip::text AS registration_ip, child."createdAt" AS created_at, ' +
      ' parent.depth + 1 AS depth, parent.visited || child.id ' +
      ' FROM "user" child JOIN referral_tree parent ON child.inviter_id = parent.id ' +
      ' WHERE NOT child.id = ANY(parent.visited) ' +
      ' AND NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = child.id) ' +
      ') ' +
      'SELECT id, name, email, phone, inviter_id, registration_source, referral_code, registration_ip, created_at, depth ' +
      'FROM referral_tree ORDER BY depth ASC, created_at ASC, id ASC',
      [data.userId],
    );

    const directInviteCount = members.filter((member) => member.depth === 1).length;
    await recordAdminAudit(admin.userId, {
      action: "user.referral_tree.view",
      resourceType: "user",
      resourceId: data.userId,
      afterData: { directInviteCount, totalDescendantCount: members.length },
    });

    return {
      root: {
        id: root.id,
        username: root.name,
        email: root.email,
        referralCode: root.referral_code,
        registeredAt: root.created_at,
        registrationIp: root.registration_ip,
      },
      directInviteCount,
      totalDescendantCount: members.length,
      members: members.map((member) => ({
        id: member.id,
        username: member.name,
        email: member.email,
        phone: member.phone,
        inviterId: member.inviter_id,
        registrationSource: member.registration_source,
        referralCode: member.referral_code,
        registrationIp: member.registration_ip,
        registeredAt: member.created_at,
        depth: member.depth,
      })),
    };
  });

function buildAdminUserExportWhere(value: unknown) {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const filters = (input.filters && typeof input.filters === "object"
    ? input.filters
    : input) as Record<string, unknown>;
  const clauses: string[] = ["NOT EXISTS (SELECT 1 FROM admin_users au WHERE au.user_id = u.id)"];
  const params: unknown[] = [];
  const text = (key: string, max: number) =>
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
  if (binding === "bound") clauses.push("p.user_id IS NOT NULL");
  if (binding === "unbound") clauses.push("p.user_id IS NULL");
  if (binding && !["all", "bound", "unbound"].includes(binding)) throw new Error("绑定状态筛选值无效");

  const checkDate = (date: string) => {
    if (!date) return "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("日期筛选格式不正确");
    const parsed = new Date(date + "T00:00:00.000Z");
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new Error("日期筛选格式不正确");
    }
    return date;
  };
  const validStart = checkDate(startDate);
  const validEnd = checkDate(endDate);
  if (validStart) clauses.push('u."createdAt" >= ' + bind(validStart) + "::date");
  if (validEnd) clauses.push('u."createdAt" < (' + bind(validEnd) + "::date + INTERVAL '1 day')");
  if (registrationIp) {
    if (isIP(registrationIp) === 0) throw new Error("请输入有效的 IPv4 或 IPv6 注册 IP");
    clauses.push("u.registration_ip = " + bind(registrationIp) + "::inet");
  }

  return { whereSql: clauses.length ? " WHERE " + clauses.join(" AND ") : "", params };
}


export const searchAdminUserDirectory = createServerFn({ method: "POST" })
  .validator((value: unknown) => {
    const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const page = Number(input.page ?? 1);
    const pageSize = Number(input.pageSize ?? 25);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1_000_000) {
      throw new Error("用户列表页码无效");
    }
    if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      throw new Error("每页数量必须在 1 到 100 之间");
    }
    const built = buildAdminUserExportWhere(input);
    return { ...built, page, pageSize };
  })
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.read");
    const canViewPayoutDetails =
      admin.permissions.includes("*") ||
      admin.permissions.includes("users.payout_details.read");
    const sql = await getSql();
    const offset = (data.page - 1) * data.pageSize;
    const [countRows, summaryRows, rows] = await Promise.all([
      sql.query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM "user" u LEFT JOIN user_payout_profiles p ON p.user_id = u.id' +
        data.whereSql,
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
        'FROM "user" u LEFT JOIN user_payout_profiles p ON p.user_id = u.id' +
        data.whereSql,
        data.params,
      ),
      sql.query<AdminUserSearchRow>(
        adminUserSearchSelect + data.whereSql +
        ' ORDER BY u."createdAt" DESC, u.id DESC LIMIT 
  .validator((value: unknown) => buildAdminUserExportWhere(value))
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.export");
    const canViewPayoutDetails =
      admin.permissions.includes("*") ||
      admin.permissions.includes("users.payout_details.read");
    const sql = await getSql();
    const rows = await sql.query<AdminUserSearchRow>(
      adminUserSearchSelect +
      data.whereSql +
      ' ORDER BY u."createdAt" DESC, u.id DESC',
      data.params,
    );

    const headers = [
      "用户 ID", "用户名", "注册邮箱", "手机号", "USDT 可用余额", "账户状态",
      "收款方式", "收款选项", "收款账户（脱敏）", "收款人姓名", "绑定时间",
      "注册时间", "注册 IP", "最近登录时间", "最近登录 IP", "上级邀请人 ID",
      "注册来源", "个人邀请码", "游戏局数", "成功充值笔数/金额", "成功提款笔数/金额",
    ];
    const rowsForExcel = rows.map((row) => {
      let holderName = "";
      if (canViewPayoutDetails && row.payload_ciphertext) {
        try {
          const payload = JSON.parse(decryptText(row.payload_ciphertext)) as { holderName?: string };
          holderName = payload.holderName ?? "";
        } catch {
          holderName = "[解密失败]";
        }
      }
      return [
        row.id, row.name, row.email, row.phone ?? "", row.wallet_balance,
        row.account_status, row.payout_method ?? "", row.payout_option ?? "",
        row.masked_account ?? "", holderName, row.bound_at ?? "", row.created_at,
        row.registered_ip ?? "", row.last_login_at ?? "", row.last_login_ip ?? "",
        row.inviter_id ?? "", row.registration_source === "referral" ? "邀请注册" : row.registration_source === "organic" ? "自然注册" : "未记录",
        row.referral_code, "待游戏模块接入", "待充值模块接入", "待提款模块接入",
      ];
    });

    const contentBase64 = createUserDirectoryXlsx(headers, rowsForExcel);
    await recordAdminAudit(admin.userId, {
      action: "user.directory.export",
      resourceType: "user_directory",
      afterData: { exportedCount: rows.length, format: "xlsx" },
    });

    return {
      filename: "happymall-users-" + new Date().toISOString().slice(0, 10) + ".xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      contentBase64,
      exportedCount: rows.length,
    };
  });
 + (data.params.length + 1) +
        ' OFFSET 
  .validator((value: unknown) => buildAdminUserExportWhere(value))
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.export");
    const canViewPayoutDetails =
      admin.permissions.includes("*") ||
      admin.permissions.includes("users.payout_details.read");
    const sql = await getSql();
    const rows = await sql.query<AdminUserSearchRow>(
      adminUserSearchSelect +
      data.whereSql +
      ' ORDER BY u."createdAt" DESC, u.id DESC',
      data.params,
    );

    const headers = [
      "用户 ID", "用户名", "注册邮箱", "手机号", "USDT 可用余额", "账户状态",
      "收款方式", "收款选项", "收款账户（脱敏）", "收款人姓名", "绑定时间",
      "注册时间", "注册 IP", "最近登录时间", "最近登录 IP", "上级邀请人 ID",
      "注册来源", "个人邀请码", "游戏局数", "成功充值笔数/金额", "成功提款笔数/金额",
    ];
    const rowsForExcel = rows.map((row) => {
      let holderName = "";
      if (canViewPayoutDetails && row.payload_ciphertext) {
        try {
          const payload = JSON.parse(decryptText(row.payload_ciphertext)) as { holderName?: string };
          holderName = payload.holderName ?? "";
        } catch {
          holderName = "[解密失败]";
        }
      }
      return [
        row.id, row.name, row.email, row.phone ?? "", row.wallet_balance,
        row.account_status, row.payout_method ?? "", row.payout_option ?? "",
        row.masked_account ?? "", holderName, row.bound_at ?? "", row.created_at,
        row.registered_ip ?? "", row.last_login_at ?? "", row.last_login_ip ?? "",
        row.inviter_id ?? "", row.registration_source === "referral" ? "邀请注册" : row.registration_source === "organic" ? "自然注册" : "未记录",
        row.referral_code, "待游戏模块接入", "待充值模块接入", "待提款模块接入",
      ];
    });

    const contentBase64 = createUserDirectoryXlsx(headers, rowsForExcel);
    await recordAdminAudit(admin.userId, {
      action: "user.directory.export",
      resourceType: "user_directory",
      afterData: { exportedCount: rows.length, format: "xlsx" },
    });

    return {
      filename: "happymall-users-" + new Date().toISOString().slice(0, 10) + ".xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      contentBase64,
      exportedCount: rows.length,
    };
  });
 + (data.params.length + 2),
        [...data.params, data.pageSize, offset],
      ),
    ]);
    const total = Number(countRows[0]?.total ?? 0);
    const summary = summaryRows[0];
    await recordAdminAudit(admin.userId, {
      action: "user.directory.search",
      resourceType: "user_directory",
      afterData: { page: data.page, pageSize: data.pageSize, total, filtersApplied: data.params.length > 0 },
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
      users: mapAdminUserSearchRows(rows, canViewPayoutDetails).map((user) => ({
        ...user,
        // These remain null until authoritative game/deposit/withdrawal records
        // are written by their respective business modules; never infer totals.
        gameRounds: null as number | null,
        successfulDepositCount: null as number | null,
        successfulDepositAmount: null as number | null,
        successfulWithdrawalCount: null as number | null,
        successfulWithdrawalAmount: null as number | null,
      })),
    };
  });

export const exportAdminUserDirectory = createServerFn({ method: "POST" })
  .validator((value: unknown) => buildAdminUserExportWhere(value))
  .handler(async ({ data }) => {
    const admin = await requireAdminContext("users.export");
    const canViewPayoutDetails =
      admin.permissions.includes("*") ||
      admin.permissions.includes("users.payout_details.read");
    const sql = await getSql();
    const rows = await sql.query<AdminUserSearchRow>(
      adminUserSearchSelect +
      data.whereSql +
      ' ORDER BY u."createdAt" DESC, u.id DESC',
      data.params,
    );

    const headers = [
      "用户 ID", "用户名", "注册邮箱", "手机号", "USDT 可用余额", "账户状态",
      "收款方式", "收款选项", "收款账户（脱敏）", "收款人姓名", "绑定时间",
      "注册时间", "注册 IP", "最近登录时间", "最近登录 IP", "上级邀请人 ID",
      "注册来源", "个人邀请码", "游戏局数", "成功充值笔数/金额", "成功提款笔数/金额",
    ];
    const rowsForExcel = rows.map((row) => {
      let holderName = "";
      if (canViewPayoutDetails && row.payload_ciphertext) {
        try {
          const payload = JSON.parse(decryptText(row.payload_ciphertext)) as { holderName?: string };
          holderName = payload.holderName ?? "";
        } catch {
          holderName = "[解密失败]";
        }
      }
      return [
        row.id, row.name, row.email, row.phone ?? "", row.wallet_balance,
        row.account_status, row.payout_method ?? "", row.payout_option ?? "",
        row.masked_account ?? "", holderName, row.bound_at ?? "", row.created_at,
        row.registered_ip ?? "", row.last_login_at ?? "", row.last_login_ip ?? "",
        row.inviter_id ?? "", row.registration_source === "referral" ? "邀请注册" : row.registration_source === "organic" ? "自然注册" : "未记录",
        row.referral_code, "待游戏模块接入", "待充值模块接入", "待提款模块接入",
      ];
    });

    const contentBase64 = createUserDirectoryXlsx(headers, rowsForExcel);
    await recordAdminAudit(admin.userId, {
      action: "user.directory.export",
      resourceType: "user_directory",
      afterData: { exportedCount: rows.length, format: "xlsx" },
    });

    return {
      filename: "happymall-users-" + new Date().toISOString().slice(0, 10) + ".xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      contentBase64,
      exportedCount: rows.length,
    };
  });
