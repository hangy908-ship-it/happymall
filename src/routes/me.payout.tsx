import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { PayoutForm } from "@/components/payout-form";
import { useCopy } from "@/lib/copy";
import { useStore } from "@/lib/store";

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
  return (
    <Screen testId="payout" title={t.payoutManage} onBack={() => navigate({ to: "/me" })}>
      <div className="space-y-4">
        <p className="text-sm text-muted">{t.manageLead}</p>
        <PayoutForm intent="update" />
      </div>
    </Screen>
  );
}
