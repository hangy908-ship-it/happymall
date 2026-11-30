import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button, Field, StatusBlock } from "@/components/ui";
import { cn } from "@/lib/cn";
import { methodLabel } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { money, moneyAuto } from "@/lib/format";
import { remote } from "@/lib/remote";
import { runSubmit } from "@/lib/submit";
import { useSession, useStore } from "@/lib/store";
import type { Lang, Payout } from "@/lib/types";

function parseAmount(raw: string, min: number, max: number) {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < min || value > max) return null;
  return value;
}

function summarize(payout: Payout, lang: Lang) {
  const name = methodLabel(payout.method, lang);
  if (payout.method === "bank") return `${name} · ${payout.bank} · ••${payout.cardNo.slice(-4)}`;
  if (payout.method === "wallet") return `${name} · ${payout.account}`;
  return `${name} · ${payout.address.slice(0, 4)}…${payout.address.slice(-4)}`;
}

export function MoneyForm({ mode }: { mode: "recharge" | "withdraw" }) {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const user = useSession();
  const applyWithdraw = useStore((state) => state.applyWithdraw);
  const applyRecharge = useStore((state) => state.applyRecharge);
  const navigate = useNavigate();
  const [tier, setTier] = useState<number | null>(null);
  const [customOn, setCustomOn] = useState(false);
  const [custom, setCustom] = useState("");
  const [phase, setPhase] = useState<"edit" | "submitting" | "success" | "net">("edit");

  const tiers = mode === "withdraw" ? remote.withdrawAmounts : remote.rechargeAmounts;
  const min = mode === "withdraw" ? remote.withdrawMin : remote.rechargeMin;
  const max = mode === "withdraw" ? remote.withdrawMax : remote.rechargeMax;
  const rate = mode === "withdraw" ? remote.withdrawFeeRate : remote.rechargeFeeRate;
  const amount = customOn ? parseAmount(custom, min, max) : tier;
  const over = Boolean(mode === "withdraw" && user && amount !== null && amount > user.giftBalance);
  const fee = amount === null ? 0 : Math.round(amount * rate * 100) / 100;
  const expected = amount === null ? null : Math.round((amount - fee) * 100) / 100;
  const ready = amount !== null && !over;

  async function submit() {
    if (!ready || amount === null) return;
    setPhase("submitting");
    const online = await runSubmit();
    if (!online) {
      setPhase("net");
      return;
    }
    if (mode === "withdraw") applyWithdraw(amount);
    else applyRecharge(amount, Math.round((amount - fee) * 100) / 100);
    setPhase("success");
  }

  if (!user?.payout) {
    return null;
  }

  if (phase === "success") {
    const title = mode === "recharge" ? t.rechargeOk : t.withdrawOk;
    const body = mode === "recharge" ? t.rechargeBody : t.withdrawBody;
    return (
      <StatusBlock tone="ok" title={title} body={body}>
        <Button block onClick={() => navigate({ to: "/me" })}>
          {t.done}
        </Button>
      </StatusBlock>
    );
  }

  return (
    <div className="space-y-4">
      {phase === "net" ? (
        <StatusBlock tone="danger" title={t.netFail} body={t.netFailBody}>
          <Button variant="secondary" onClick={() => setPhase("edit")}>
            {t.retry}
          </Button>
        </StatusBlock>
      ) : null}

      <section className="panel space-y-1">
        <p className="text-xs text-muted">{t.boundAs}</p>
        <p className="text-sm font-medium">{summarize(user.payout, lang)}</p>
        {mode === "withdraw" || mode === "recharge" ? (
          <p className="text-xs text-muted">
            {t.giftBalance} {moneyAuto(user.giftBalance, lang)}
          </p>
        ) : null}
      </section>

      <div>
        <p className="mb-2 text-sm font-medium">{t.amount}</p>
        <div className="grid grid-cols-3 gap-2">
          {tiers.map((value) => {
            const on = !customOn && tier === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                disabled={phase === "submitting"}
                onClick={() => {
                  setCustomOn(false);
                  setTier(value);
                }}
                className={cn(
                  "press h-11 rounded-lg border text-sm tabular-nums",
                  on ? "border-accent bg-accent text-accent-fg" : "border-line bg-sheet",
                )}
              >
                {moneyAuto(value, lang)}
              </button>
            );
          })}
        </div>
      </div>

      {mode === "recharge" ? (
        <Field label={t.otherAmount} error={over ? t.overBalance : undefined}>
          <input
            className="field-input"
            inputMode="decimal"
            value={custom}
            data-invalid={over ? "true" : "false"}
            disabled={phase === "submitting"}
            onFocus={() => setCustomOn(true)}
            onChange={(event) => {
              setCustom(event.target.value);
              setCustomOn(true);
            }}
          />
        </Field>
      ) : null}

      <section className="panel space-y-1 text-sm">
        <p className="text-xs text-muted">{t.fee}</p>
        <p className="tabular-nums">{amount === null ? "—" : money(fee, lang, 2)}</p>
        <p className="text-xs text-muted">
          {rate === 0
            ? t.feeZero
            : lang === "zh"
              ? `手续费为 ${Math.round(rate * 1000) / 10}%`
              : `Fee ${Math.round(rate * 1000) / 10}%`}
        </p>
        <p className="text-xs text-muted">{t.expected}</p>
        <p className="font-medium tabular-nums">{expected === null ? "—" : money(expected, lang, 2)}</p>
      </section>

      {!ready ? <p className="text-xs text-muted">{over ? t.overBalance : t.needAmount}</p> : null}

      <Button block loading={phase === "submitting"} disabled={!ready} onClick={() => void submit()}>
        {phase === "submitting" ? t.submitting : mode === "recharge" ? t.submitRecharge : t.submitWithdraw}
      </Button>
    </div>
  );
}
