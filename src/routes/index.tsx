import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { GateSkeleton, Screen } from "@/components/chrome";
import { Button } from "@/components/ui";
import { useCopy } from "@/lib/copy";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/")({ component: SplashPage });

function SplashPage() {
  const ready = useStore((state) => state.ready);
  const user = useSession();
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();

  if (!ready) return <GateSkeleton />;

  function go() {
    if (!user) navigate({ to: "/auth" });
    else if (!user.bound) navigate({ to: "/bind" });
    else navigate({ to: "/home" });
  }

  return (
    <Screen
      testId="splash"
      plain
      footer={
        <Button block onClick={go}>
          {t.enter}
        </Button>
      }
    >
      <div className="flex min-h-full flex-col">
        <div className="relative pb-14">
          <img src="/splash/cards-a.png" alt="" className="block w-full rounded-[1.35rem]" />
          <img
            src="/splash/cards-b.png"
            alt=""
            className="absolute bottom-0 right-2 w-[58%] rounded-2xl shadow-[0_14px_32px_rgba(16,24,40,0.18)] ring-[3px] ring-white"
          />
        </div>
        <div className="mt-auto px-2 pb-2 text-center">
          <p className="text-xs font-medium tracking-[0.28em] text-muted">{t.splashKicker}</p>
          <p className="display mt-3 text-[2rem] leading-none">{t.splashEmphasis}</p>
          <p className="mt-3 text-sm text-muted">{t.splashTail}</p>
        </div>
      </div>
    </Screen>
  );
}
