import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo, LangButton, Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { cn } from "@/lib/cn";
import { banners } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { money } from "@/lib/format";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/home")({ component: HomePage });

function HomePage() {
  return (
    <MallGate>
      <HomeBody />
    </MallGate>
  );
}

function HomeBody() {
  const lang = useStore((state) => state.lang);
  const user = useSession();
  const t = useCopy(lang);

  return (
    <Screen
      testId="home"
      tabs
      header={
        <header className="topbar" data-solid="true">
          <BrandLogo />
          <span className="ml-auto flex items-center">
            <span className="text-sm font-semibold tabular-nums">{money(user?.giftBalance ?? 0, lang, 2)}</span>
            <LangButton />
          </span>
        </header>
      }
    >
      <div className="space-y-5">
        <Carousel />
        <section className="space-y-2 rounded-2xl border border-line bg-white p-4">
          <h2 className="text-base font-semibold text-ink">
            {lang === "zh" ? "礼品卡兑换动态" : "Gift card activity"}
          </h2>
          <p className="text-sm leading-6 text-muted">
            {lang === "zh"
              ? "真实兑换记录将在订单与供应商交付接口接通后展示。当前不展示模拟用户、虚构订单或游戏输赢数据。"
              : "Verified redemption activity will appear after order and supplier-delivery services are connected. Simulated users, invented orders, and game results are not displayed here."}
          </p>
          <Link to="/shop" className="inline-flex min-h-10 items-center text-sm font-semibold text-accent">
            {lang === "zh" ? "去商城选购" : "Browse the shop"}
          </Link>
        </section>
      </div>
    </Screen>
  );
}

function Carousel() {
  const lang = useStore((state) => state.lang);
  const [active, setActive] = useState(0);
  const banner = banners[active] ?? banners[0];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((index) => (index + 1) % banners.length), 4500);
    return () => window.clearInterval(id);
  }, []);

  if (!banner) return null;
  const title = lang === "zh" ? banner.zh : banner.en;

  return (
    <section className="space-y-2">
      <BannerLink banner={banner}>
        <div className="relative overflow-hidden rounded-2xl bg-white">
          <img src={banner.image} alt="" className="aspect-[16/9] w-full object-cover" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-4 py-3 text-sm font-semibold text-white">
            {title}
          </span>
        </div>
      </BannerLink>
      <div className="flex justify-center">
        {banners.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-label={lang === "zh" ? item.zh : item.en}
            aria-selected={index === active}
            className="press grid size-8 place-items-center"
            onClick={() => setActive(index)}
          >
            <span className={cn("h-1.5 rounded-full", index === active ? "w-6 bg-ink" : "w-2 bg-line")} />
          </button>
        ))}
      </div>
    </section>
  );
}

function BannerLink({ banner, children }: { banner: (typeof banners)[number]; children: ReactNode }) {
  const className = "block";
  if (banner.to === "/product/$id" && banner.productId) {
    return (
      <Link to="/product/$id" params={{ id: banner.productId }} className={className}>
        {children}
      </Link>
    );
  }
  if (banner.to === "/activity") {
    return (
      <Link to="/activity" className={className}>
        {children}
      </Link>
    );
  }
  return (
    <Link to="/shop" className={className}>
      {children}
    </Link>
  );
}
