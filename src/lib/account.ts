import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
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
  const users = await sql.query<{ id: string; name: string; email: string; phone: string }>(
    'SELECT id, name, email, phone FROM "user" WHERE id = $1 LIMIT 1',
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
    '(SELECT s."ipAddress" FROM "session" s WHERE s."userId" = u.id ORDER BY s."createdAt" ASC LIMIT 1) AS registered_ip, ' +
    "p.method AS payout_method, o.display_name AS payout_option, p.masked_account, " +
    "p.payload_ciphertext, p.created_at AS bound_at " +
    'FROM "user" u LEFT JOIN wallet_accounts w ON w.user_id = u.id ' +
    'LEFT JOIN user_payout_profiles p ON p.user_id = u.id ' +
    "LEFT JOIN payout_options o ON o.id = p.option_id ORDER BY u.\"createdAt\" DESC LIMIT 250",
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
    inviterId: null as string | null,
    registrationSource: null as string | null,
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
