import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { MoneyForm } from "@/components/money-form";
import { useCopy } from "@/lib/copy";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/me/recharge")({ component: RechargePage });

function RechargePage() {
  return (
    <MallGate>
      <RechargeBody />
    </MallGate>
  );
}

function RechargeBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();
  return (
    <Screen testId="recharge" title={t.recharge} onBack={() => navigate({ to: "/me" })}>
      <MoneyForm mode="recharge" />
    </Screen>
  );
}
