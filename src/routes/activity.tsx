import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { Button, Field, StatusBlock } from "@/components/ui";
import { useCopy } from "@/lib/copy";
import { isCodeShape, moneyAuto } from "@/lib/format";
import { runSubmit } from "@/lib/submit";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/activity")({ component: ActivityPage });

const emptySearch = { product: "", face: 0, qty: 0, token: "" };

function ActivityPage() {
  return (
    <MallGate>
      <ActivityBody />
    </MallGate>
  );
}

function ActivityBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const user = useSession();
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"idle" | "submitting" | "bad" | "used" | "fail" | "ok" | "net">("idle");
  const [credit, setCredit] = useState<{ amount: number; balance: number } | null>(null);

  async function submit() {
    const raw = code.trim();
    if (!raw) return;
    setPhase("submitting");
    setCredit(null);
    const online = await runSubmit();
    if (!online) {
      setPhase("net");
      return;
    }
    if (!isCodeShape(raw)) {
      setPhase("bad");
      return;
    }
    const result = useStore.getState().redeemCode(raw);
    if (!result.ok) {
      setPhase(result.reason === "used" ? "used" : "fail");
      return;
    }
    setCredit({ amount: result.amount, balance: result.balance });
    setPhase("ok");
  }

  return (
    <Screen testId="activity" title={t.tabActivity} tabs>
      <div className="space-y-4">
        <section className="panel space-y-3">
          <Field label={t.codeLabel} error={phase === "bad" ? t.codeBad : undefined}>
            <input
              className="field-input"
              value={code}
              placeholder={t.codePh}
              data-invalid={phase === "bad" ? "true" : "false"}
              disabled={phase === "submitting"}
              onChange={(event) => {
                setCode(event.target.value);
                setPhase("idle");
                setCredit(null);
              }}
            />
          </Field>
          <Button block loading={phase === "submitting"} disabled={!code.trim()} onClick={() => void submit()}>
            {phase === "submitting" ? t.submitting : t.redeem}
          </Button>
          <p className="text-sm text-muted">{t.codeRules}</p>
        </section>
        <p className="text-sm">
          {t.giftedNow}{" "}
          <span className="font-medium tabular-nums">{moneyAuto(user?.giftBalance ?? 0, lang)}</span>
        </p>
        {phase === "net" ? (
          <StatusBlock tone="danger" title={t.netFail} body={t.netFailBody}>
            <Button variant="secondary" onClick={() => setPhase("idle")}>
              {t.retry}
            </Button>
          </StatusBlock>
        ) : null}
        {phase === "used" ? <StatusBlock tone="danger" title={t.codeUsed} /> : null}
        {phase === "fail" ? <StatusBlock tone="danger" title={t.codeFail} /> : null}
        {phase === "ok" && credit ? (
          <StatusBlock tone="ok" title={t.codeOk}>
            <p className="text-sm text-muted">{t.giftedLine}</p>
            <p className="display text-3xl tabular-nums">{moneyAuto(credit.amount, lang)}</p>
            <p className="text-sm">
              {t.giftedNow} {moneyAuto(credit.balance, lang)}
            </p>
            <Button asChild block>
              <Link to="/game" search={emptySearch}>
                {t.goGame}
              </Link>
            </Button>
            <Button variant="secondary" asChild block>
              <Link to="/me">{t.goMe}</Link>
            </Button>
          </StatusBlock>
        ) : null}
      </div>
    </Screen>
  );
}
