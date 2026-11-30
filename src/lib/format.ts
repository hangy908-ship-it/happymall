import type { Lang } from "@/lib/types";

export function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function money(n: number, lang: Lang, digits = 0) {
  return new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function moneyAuto(n: number, lang: Lang) {
  return money(n, lang, Number.isInteger(n) ? 0 : 2);
}

export function formatTime(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatCount(n: number, lang: Lang) {
  return new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US").format(n);
}

export function maskEmail(email: string) {
  const [name, host] = email.split("@");
  if (!host) return email;
  const head = name.slice(0, 1);
  return `${head}***@${host}`;
}

export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return phone;
  return `${digits.slice(0, 3)}****${digits.slice(-2)}`;
}

export function phoneDigits(phone: string) {
  return phone.replace(/\D/g, "");
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isPhone(value: string) {
  return /^\+?\d{8,15}$/.test(value.replace(/[\s-]/g, ""));
}

export function isCardNo(value: string) {
  return /^\d{12,19}$/.test(value.replace(/\s/g, ""));
}

export function isHolder(value: string) {
  return /^[\p{L}\p{M} .·'-]{2,40}$/u.test(value.trim());
}

export function isBankName(value: string) {
  const v = value.trim();
  return v.length >= 2 && v.length <= 40;
}

export function isWalletAccount(value: string) {
  return /^[A-Za-z0-9_@.+-]{4,64}$/.test(value.trim());
}

const chainAddress: Record<string, { prefix: string; length: number; body: RegExp }> = {
  trc20: { prefix: "T", length: 34, body: /^[1-9A-HJ-NP-Za-km-z]{33}$/ },
  bep20: { prefix: "0x", length: 42, body: /^[a-fA-F0-9]{40}$/ },
  eth: { prefix: "0x", length: 42, body: /^[a-fA-F0-9]{40}$/ },
  sol: { prefix: "", length: 44, body: /^[1-9A-HJ-NP-Za-km-z]{44}$/ },
};

export function addressMask(chain: string) {
  if (chain === "trc20") return "Tx123...";
  if (chain === "sol") return "Ab12...";
  if (chain === "bep20" || chain === "eth") return "0x123...";
  return "";
}

export function addressRule(chain: string) {
  return chainAddress[chain];
}

export function isAddress(chain: string, value: string) {
  const rule = chainAddress[chain];
  const v = value.trim();
  if (!rule || v.length !== rule.length) return false;
  if (rule.prefix && !v.startsWith(rule.prefix)) return false;
  return rule.body.test(rule.prefix ? v.slice(rule.prefix.length) : v);
}

export function isCodeShape(value: string) {
  return /^[A-Za-z0-9]{6,12}$/.test(value.trim());
}

export async function pauseForNet(forceNet: boolean) {
  await delay(720);
  if (forceNet) return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  return true;
}

export function assignedUsername(taken: string[]) {
  for (let i = 0; i < 12; i += 1) {
    const id = `LL${100000 + Math.floor(Math.random() * 900000)}`;
    if (!taken.includes(id)) return id;
  }
  return `LL${Date.now().toString().slice(-6)}`;
}

export function assignedPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint32Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
