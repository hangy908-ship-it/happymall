import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, CircleUser, Home, Store, Ticket } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { toast } from "sonner";
import { useCopy } from "@/lib/copy";
import { useSession, useStore } from "@/lib/store";
import { SkeletonBlock } from "@/components/ui";

export function Studio({ children }: { children: ReactNode }) {
  useHydrateStore();
  const lang = useStore((state) => state.lang);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }, [lang]);
  return (
    <div className="studio">
      <div className="device">
        <div className="flex min-h-0 w-full flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}

export function BrandLogo() {
  return (
    <span className="flex min-w-0 items-center gap-2 pl-1">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#FF5A36" />
        <path d="M11 13.2V11.6a5 5 0 0 1 10 0v1.6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <rect x="8.5" y="13.2" width="15" height="11.2" rx="2.6" fill="#fff" />
        <path d="M13.2 19.4c.9.8 4.7.8 5.6 0" fill="none" stroke="#FF5A36" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="truncate text-[17px] leading-none" style={{ fontFamily: '"Nunito", "Noto Sans SC", sans-serif' }}>
        <span className="font-extrabold text-[#ff5a36]">happy</span>
        <span className="font-semibold"> mall</span>
      </span>
    </span>
  );
}

export function LangButton() {
  const lang = useStore((state) => state.lang);
  const setLang = useStore((state) => state.setLang);
  const t = useCopy(lang);
  return (
    <button
      type="button"
      className="press h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-ink"
      aria-label={t.langName}
      onClick={() => {
        const next = lang === "zh" ? "en" : "zh";
        setLang(next);
        toast(next === "en" ? "已切换为 English" : "Switched to 中文");
      }}
    >
      {t.langSwitch}
    </button>
  );
}

export function Screen({
  title,
  sub,
  onBack,
  tabs = false,
  plain = false,
  footer,
  header,
  children,
  testId,
}: {
  title?: string;
  sub?: string;
  onBack?: () => void;
  tabs?: boolean;
  plain?: boolean;
  footer?: ReactNode;
  header?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col" data-screen={testId}>
      {header ?? (
      <header className="topbar" data-solid={plain ? "false" : "true"}>
        {onBack ? (
          <button type="button" className="press grid size-11 place-items-center rounded-lg" onClick={onBack} aria-label="back">
            <ChevronLeft className="size-5" />
          </button>
        ) : (
          <span className="w-2" />
        )}
        <div className="min-w-0 flex-1">
          {title ? <h1 className="truncate text-base font-semibold">{title}</h1> : null}
          {sub ? <p className="truncate text-xs text-muted">{sub}</p> : null}
        </div>
        <LangButton />
      </header>
      )}
      <div className="screen-scroll">{children}</div>
      {footer ? <div className="dock">{footer}</div> : null}
      {tabs ? <TabBar /> : null}
      <div className="gesture" aria-hidden />
    </div>
  );
}

const tabs = [
  { to: "/home", key: "tabHome", icon: Home },
  { to: "/shop", key: "tabShop", icon: Store },
  { to: "/activity", key: "tabActivity", icon: Ticket },
  { to: "/me", key: "tabMe", icon: CircleUser },
] as const;

function TabBar() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const path = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav className="tabbar" aria-label="tabs">
      {tabs.map((tab) => {
        const active = path === tab.to;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className="tab-link"
            data-active={active ? "true" : "false"}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
            <span>{t[tab.key]}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function useHydrateStore() {
  const setReady = useStore((state) => state.setReady);
  useEffect(() => {
    if (useStore.persist.hasHydrated()) setReady(true);
    const done = () => setReady(true);
    const unsub = useStore.persist.onFinishHydration(done);
    void useStore.persist.rehydrate();
    return () => {
      unsub();
    };
  }, [setReady]);
}

export function useGate(mode: "mall" | "bind" | "guest" | "open") {
  const ready = useStore((state) => state.ready);
  const user = useSession();
  return { ready, user, mode };
}

export function GateSkeleton() {
  return (
    <Screen testId="loading">
      <div className="space-y-3">
        <SkeletonBlock className="h-36" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-24" />
      </div>
    </Screen>
  );
}
