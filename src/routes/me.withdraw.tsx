import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { MoneyForm } from "@/components/money-form";
import { useCopy } from "@/lib/copy";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/me/withdraw")({ component: WithdrawPage });

function WithdrawPage() {
  return (
    <MallGate>
      <WithdrawBody />
    </MallGate>
  );
}

function WithdrawBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();
  return (
    <Screen testId="withdraw" title={t.withdraw} onBack={() => navigate({ to: "/me" })}>
      <MoneyForm mode="withdraw" />
    </Screen>
  );
}
