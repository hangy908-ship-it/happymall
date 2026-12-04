import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { Button } from "@/components/ui";
import { useCopy } from "@/lib/copy";
import { maskEmail, maskPhone, moneyAuto } from "@/lib/format";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/me")({ component: MePage });

function MePage() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  if (path !== "/me") return <Outlet />;
  return (
    <MallGate>
      <MeBody />
    </MallGate>
  );
}

function MeBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const user = useSession();
  const logout = useStore((state) => state.logout);
  const guestMode = useStore((state) => state.guestMode);
  const navigate = useNavigate();
  if (!user) {
    return (
      <Screen testId="me-guest" title={t.tabMe} tabs>
        <section className="panel space-y-3">
          <h2 className="text-base font-semibold">{guestMode ? "访客测试模式" : "尚未登录"}</h2>
          <p className="text-sm leading-6 text-muted">当前没有登录正式账户。访客模式仅供浏览页面，不会创建用户、余额、奖励或资金记录。</p>
          <Button asChild block><Link to="/auth">登录 / 注册正式账户</Link></Button>
        </section>
      </Screen>
    );
  }
  const count = user.giftCards.reduce((sum, card) => sum + card.qty, 0);

  return (
    <Screen testId="me" title={t.tabMe} tabs>
      <div className="space-y-5">
        <section className="space-y-1">
          <h2 className="display text-3xl">{user.username}</h2>
          <p className="text-sm font-medium">
            {t.regId} {user.regId}
          </p>
          <p className="text-sm text-muted">{maskEmail(user.email)}</p>
          <p className="text-sm text-muted">{maskPhone(user.phone)}</p>
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-medium">{t.assets}</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="panel space-y-1">
              <p className="text-xs text-muted">{t.giftBalance}</p>
              <p className="display text-2xl tabular-nums">{moneyAuto(user.giftBalance, lang)}</p>
            </div>
            <div className="panel space-y-1">
              <p className="text-xs text-muted">{t.cardCount}</p>
              <p className="display text-2xl tabular-nums">
                {count}
                <span className="ml-1 text-sm font-medium">{t.pieces}</span>
              </p>
            </div>
          </div>
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-medium">{t.redeemCards}</h2>
          <Button asChild block>
            <Link to="/me/cards">{t.toBalance}</Link>
          </Button>
          <p className="text-xs text-muted">{t.secretHint}</p>
          <Button block disabled>
            {t.toSecret} · {t.soldOut}
          </Button>
        </section>
        <div className="space-y-2">
          <Button variant="secondary" asChild block>
            <Link to="/me/recharge">{t.recharge}</Link>
          </Button>
          <Button variant="secondary" asChild block>
            <Link to="/me/withdraw">{t.withdraw}</Link>
          </Button>
        </div>
        <div>
          <TextLink to="/me/payout" label={t.payoutManage} />
          <TextLink to="/notices" label={t.noticesEntry} />
        </div>
        <button
          type="button"
          className="press h-11 w-full text-left text-sm text-danger"
          onClick={() => {
            logout();
            toast(t.loggedOut);
            navigate({ to: "/" });
          }}
        >
          {t.logout}
        </button>
      </div>
    </Screen>
  );
}

function TextLink({ to, label }: { to: "/me/payout" | "/notices"; label: string }) {
  return (
    <Link to={to} className="press flex h-11 items-center justify-between border-b border-line text-sm">
      {label}
      <ChevronRight className="size-4 text-muted" />
    </Link>
  );
}
