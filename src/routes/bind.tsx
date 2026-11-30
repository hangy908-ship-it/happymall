import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { GateSkeleton, Screen } from "@/components/chrome";
import { PayoutForm } from "@/components/payout-form";
import { cn } from "@/lib/cn";
import { useCopy } from "@/lib/copy";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/bind")({ component: BindPage });

function BindPage() {
  const ready = useStore((state) => state.ready);
  const user = useSession();
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (!ready || hold) return;
    if (!user) navigate({ to: "/auth", replace: true });
    else if (user.bound) navigate({ to: "/home", replace: true });
  }, [ready, hold, user, navigate]);

  if (!ready || !user || (user.bound && !hold)) return <GateSkeleton />;

  return (
    <Screen testId="bind" title={t.bindTitle} sub={t.bindKicker}>
      <div className="space-y-4">
        <ol className="grid grid-cols-3 gap-2 text-xs">
          <Step state="done">{t.stepDone}</Step>
          <Step state="now">{t.stepNow}</Step>
          <Step state="next">{t.stepNext}</Step>
        </ol>
        <p className="text-sm font-medium">{t.bindRule}</p>
        <PayoutForm intent="create" onBeforeSave={() => setHold(true)} />
      </div>
    </Screen>
  );
}

function Step({ state, children }: { state: "done" | "now" | "next"; children: ReactNode }) {
  return (
    <li
      className={cn(
        "border-b-2 pb-2 text-center",
        state === "now" && "border-accent font-medium text-ink",
        state === "done" && "border-line text-muted",
        state === "next" && "border-line text-faint",
      )}
    >
      {children}
    </li>
  );
}
