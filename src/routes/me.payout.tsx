import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Screen, GateSkeleton } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { useCopy } from "@/lib/copy";
import { getMyAccountState } from "@/lib/account";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/me/payout")({ component: PayoutPage });

function PayoutPage() {
  return (
    <MallGate>
      <PayoutBody />
    </MallGate>
  );
}

function PayoutBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();
  const user = useSession();
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof getMyAccountState>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void getMyAccountState().then((data) => {
      if (active) setProfile(data);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [user?.id]);

  return (
    <Screen testId="payout" title={t.payoutManage} onBack={() => navigate({ to: "/me" })}>
      <div className="space-y-4">
        {loading ? <GateSkeleton /> : profile?.payout ? (
          <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <p className="text-sm font-semibold">{lang === "zh" ? "已绑定收款资料" : "Bound payout details"}</p>
            <Info label={lang === "zh" ? "收款人姓名" : "Payee name"} value={profile.payout.holderName} />
            <Info label={lang === "zh" ? "收款方式" : "Payout method"} value={profile.payout.optionName} />
            <Info label={lang === "zh" ? "账户信息" : "Account"} value={profile.payout.maskedAccount} />
          </section>
        ) : (
          <p className="rounded-xl border border-line bg-sheet p-4 text-sm text-muted">
            {lang === "zh" ? "尚未绑定收款资料，请先完成绑定。" : "No payout details are bound yet. Complete binding first."}
          </p>
        )}
        <p className="rounded-xl bg-sheet p-3 text-xs leading-5 text-muted">
          {lang === "zh"
            ? "根据平台账户安全规则，邮箱、手机号及收款资料绑定后均不可由用户自行修改或更换。如填写错误，请联系平台客服处理。"
            : "Under the account security rules, email, phone and payout details cannot be changed by the user after binding. Contact support if information was entered incorrectly."}
        </p>
      </div>
    </Screen>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0">
    <span className="text-xs text-muted">{label}</span>
    <span className="text-sm font-medium text-ink">{value}</span>
  </div>;
}
