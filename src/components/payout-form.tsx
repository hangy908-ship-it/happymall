import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { MethodMark } from "@/components/marks";
import { Button, StatusBlock } from "@/components/ui";
import { methodLabel, payoutMethods } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { addressMask, addressRule, isAddress, isBankName, isCardNo, isHolder, isWalletAccount } from "@/lib/format";
import { runSubmit } from "@/lib/submit";
import { useSession, useStore } from "@/lib/store";
import type { ChainMethod, Payout, PayoutMethod } from "@/lib/types";

const chainSet = new Set<PayoutMethod>(["trc20", "bep20", "eth", "sol"]);

function isChain(method: PayoutMethod): method is ChainMethod {
  return chainSet.has(method);
}

const wallets = [
  { href: "https://www.binance.com/en/download", mark: "bep20" as const, key: "getBinance" as const },
  { href: "https://trustwallet.com/download", mark: "eth" as const, key: "getTrust" as const },
  { href: "https://www.tronlink.org/", mark: "trc20" as const, key: "getTron" as const },
];

export function PayoutForm({
  intent,
  onBeforeSave,
}: {
  intent: "create" | "update";
  onBeforeSave?: () => void;
}) {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const user = useSession();
  const bind = useStore((state) => state.bind);
  const navigate = useNavigate();
  const initial = user?.payout ?? null;
  const [method, setMethod] = useState<PayoutMethod | null>(initial?.method ?? null);
  const [open, setOpen] = useState(false);
  const [holder, setHolder] = useState(initial?.method === "bank" ? initial.holder : "");
  const [cardNo, setCardNo] = useState(initial?.method === "bank" ? initial.cardNo : "");
  const [bank, setBank] = useState(initial?.method === "bank" ? initial.bank : "");
  const [account, setAccount] = useState(initial?.method === "wallet" ? initial.account : "");
  const [address, setAddress] = useState(
    initial && initial.method !== "bank" && initial.method !== "wallet" ? initial.address : "",
  );
  const [blurred, setBlurred] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<"edit" | "submitting" | "success" | "net">("edit");
  const [taken, setTaken] = useState(false);

  const errors = useMemo(() => {
    const next: Record<string, string> = {};
    if (method === "bank") {
      if (!holder.trim()) next.holder = t.fieldRequired;
      else if (!isHolder(holder)) next.holder = t.holderBad;
      if (!cardNo.trim()) next.cardNo = t.cardEmpty;
      else if (!isCardNo(cardNo)) next.cardNo = t.cardBad;
      if (!bank.trim()) next.bank = t.bankEmpty;
      else if (!isBankName(bank)) next.bank = t.bankEmpty;
    } else if (method === "wallet") {
      if (!account.trim()) next.account = t.accountEmpty;
      else if (!isWalletAccount(account)) next.account = t.accountBad;
    } else if (method && isChain(method)) {
      if (!address.trim()) next.address = t.addressEmpty;
      else if (!isAddress(method, address)) next.address = chainHint(method, t);
      else if (taken) next.address = t.bindUsed;
    }
    if (taken && method === "bank" && !next.cardNo) next.cardNo = t.bindUsed;
    if (taken && method === "wallet" && !next.account) next.account = t.bindUsed;
    return next;
  }, [account, address, bank, cardNo, holder, method, t, taken]);

  const valid = Boolean(method) && Object.keys(errors).length === 0;

  function blur(key: string) {
    setBlurred((prev) => ({ ...prev, [key]: true }));
  }

  function shown(key: string) {
    return blurred[key] ? errors[key] : undefined;
  }

  function payload(): Payout | null {
    if (!valid || !method) return null;
    if (method === "bank") {
      return { method, holder: holder.trim(), cardNo: cardNo.replace(/\s/g, ""), bank: bank.trim() };
    }
    if (method === "wallet") return { method, account: account.trim() };
    if (isChain(method)) return { method, address: address.trim() };
    return null;
  }

  async function submit() {
    const next = payload();
    if (!next) {
      setBlurred({ holder: true, cardNo: true, bank: true, account: true, address: true });
      return;
    }
    onBeforeSave?.();
    setPhase("submitting");
    const online = await runSubmit();
    if (!online) {
      setPhase("net");
      return;
    }
    const result = bind(next);
    if (!result.ok) {
      setPhase("edit");
      setTaken(true);
      setBlurred({ holder: true, cardNo: true, bank: true, account: true, address: true });
      return;
    }
    if (intent === "create") {
      navigate({ to: "/home", replace: true });
      return;
    }
    setPhase("success");
    toast(t.saved);
  }

  if (phase === "success") {
    return (
      <StatusBlock tone="ok" title={t.saved} body={t.manageLead}>
        <Button block onClick={() => navigate({ to: "/me" })}>
          {t.done}
        </Button>
      </StatusBlock>
    );
  }

  const chains = payoutMethods.filter((item) => item.group === "chain");
  const fiat = payoutMethods.filter((item) => item.group === "fiat");

  return (
    <div className="space-y-4">
      {phase === "net" ? (
        <StatusBlock tone="danger" title={t.netFail} body={t.netFailBody}>
          <Button variant="secondary" onClick={() => setPhase("edit")}>
            {t.retry}
          </Button>
        </StatusBlock>
      ) : null}

      <button
        type="button"
        className="press flex w-full items-center justify-between rounded-lg bg-neutral-700 px-4 py-3 text-left text-sm text-white"
        onClick={() => setOpen(true)}
      >
        {t.findAddress}
        <ChevronRight className="size-4" />
      </button>

      <Row label={t.withdrawMethod}>
        <button
          type="button"
          disabled={phase === "submitting"}
          onClick={() => setOpen(true)}
          className="press flex h-11 w-full items-center gap-2 rounded-lg border border-line bg-sheet px-2 text-left"
        >
          {method ? <MethodMark method={method} /> : null}
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            {method ? methodLabel(method, lang) : t.chooseMethod}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted" />
        </button>
      </Row>

      {method === "bank" ? (
        <>
          <Row label={t.holder} error={shown("holder")}>
            <input className="field-input" value={holder} disabled={phase === "submitting"} data-invalid={shown("holder") ? "true" : "false"} onBlur={() => blur("holder")} onChange={(event) => setHolder(event.target.value)} />
          </Row>
          <Row label={t.cardNo} error={shown("cardNo")}>
            <input className="field-input" value={cardNo} inputMode="numeric" disabled={phase === "submitting"} data-invalid={shown("cardNo") ? "true" : "false"} onBlur={() => blur("cardNo")} onChange={(event) => { setCardNo(event.target.value); setTaken(false); }} />
          </Row>
          <Row label={t.bankName} error={shown("bank")}>
            <input className="field-input" value={bank} disabled={phase === "submitting"} data-invalid={shown("bank") ? "true" : "false"} onBlur={() => blur("bank")} onChange={(event) => setBank(event.target.value)} />
          </Row>
        </>
      ) : null}

      {method === "wallet" ? (
        <Row label={t.accountId} error={shown("account")}>
          <input className="field-input" value={account} disabled={phase === "submitting"} data-invalid={shown("account") ? "true" : "false"} onBlur={() => blur("account")} onChange={(event) => { setAccount(event.target.value); setTaken(false); }} />
        </Row>
      ) : null}

      {method && isChain(method) ? (
        <>
          <Row label={t.walletAddress} hint={shown("address") ? undefined : chainHint(method, t)} error={shown("address")}>
            <input
              className="field-input font-mono"
              value={address}
              placeholder={addressMask(method)}
              disabled={phase === "submitting"}
              data-invalid={shown("address") ? "true" : "false"}
              onBlur={() => blur("address")}
              onChange={(event) => {
              setAddress(event.target.value.trim());
              setTaken(false);
            }}
            />
          </Row>
          <p className="text-xs leading-5 text-danger">{t.addressCare}</p>
        </>
      ) : null}

      <Button block loading={phase === "submitting"} disabled={!valid} onClick={() => void submit()}>
        {phase === "submitting" ? t.submitting : intent === "update" ? t.saveBind : t.bindSubmit}
      </Button>

      {open ? (
        <PhoneLayer>
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-5">
            <div className="max-h-[86%] w-full overflow-y-auto rounded-2xl bg-sheet p-4 shadow-xl">
              <div className="relative mb-3 text-center text-sm text-muted">
                {t.chooseMethod}
                <button type="button" className="press absolute right-0 top-0 grid size-7 place-items-center" onClick={() => setOpen(false)} aria-label="close">
                  <X className="size-4" />
                </button>
              </div>
              <div className="space-y-2">
                {[...chains, ...fiat].map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    className="press flex h-12 w-full items-center gap-3 rounded-xl border border-line bg-sheet px-3 text-left shadow-sm"
                    onClick={() => {
                      setMethod(row.id);
                      setOpen(false);
                    }}
                  >
                    <MethodMark method={row.id} />
                    <span className="text-sm font-semibold">{lang === "zh" ? row.zh : row.en}</span>
                  </button>
                ))}
              </div>
              <p className="mb-3 mt-5 text-center text-xs font-semibold tracking-[0.2em] underline">{t.helpTitle}</p>
              <div className="space-y-3">
                {wallets.map((item) => (
                  <a key={item.key} href={item.href} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm">
                    <MethodMark method={item.mark} />
                    <span className="font-medium underline">{t[item.key]}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </PhoneLayer>
      ) : null}
    </div>
  );
}

function chainHint(chain: string, t: { addressStarts: string; addressExact: string }) {
  const rule = addressRule(chain);
  if (!rule) return "";
  if (rule.prefix) {
    return t.addressStarts.replace("{sample}", addressMask(chain)).replace("{prefix}", rule.prefix).replace("{n}", String(rule.length));
  }
  return t.addressExact.replace("{sample}", addressMask(chain)).replace("{n}", String(rule.length));
}

function Row({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-28 shrink-0 pt-3 text-sm font-medium leading-5">{label}</span>
      <div className="min-w-0 flex-1">
        {children}
        {error ? (
          <p role="alert" className="mt-1 text-xs text-danger">
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1 text-xs text-muted">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

function PhoneLayer({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setHost(document.querySelector(".device") as HTMLElement | null);
  }, []);
  if (!host) return null;
  return createPortal(children, host);
}
