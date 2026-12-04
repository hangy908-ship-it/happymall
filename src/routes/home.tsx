import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo, LangButton, Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { cn } from "@/lib/cn";
import { banners, products, type Product } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { money } from "@/lib/format";
import { mixTicker } from "@/lib/ticker";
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
  const wins = useStore((state) => state.wins);
  const users = useStore((state) => state.users);
  const t = useCopy(lang);
  const feed = mixTicker(wins ?? [], users);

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
        <section className="space-y-3">
          <h2 className="text-base font-medium text-muted">{t.feedTitle}</h2>
          <div className="overflow-hidden rounded-2xl bg-[#f7f8fb]">
            <div className="grid grid-cols-[1.15fr_1.25fr_0.8fr_0.85fr] gap-1 px-3 py-3 text-xs font-semibold">
              <span>{t.feedUser}</span>
              <span>{t.feedPrize}</span>
              <span>{t.feedPaid}</span>
              <span>{t.feedWon}</span>
            </div>
            <div className="h-72 overflow-hidden">
              <ul className="reward-roll">
                {[...feed, ...feed].map((row, index) => {
                  const product = products.find((item) => item.id === row.productId);
                  if (!product) return null;
                  return (
                    <li key={`${row.id}-${index}`} className="grid h-12 grid-cols-[1.15fr_1.25fr_0.8fr_0.85fr] items-center gap-1 border-t border-white px-3 text-sm">
                      <span className="truncate font-mono text-xs">{row.regId}</span>
                      <span className="flex min-w-0 items-center gap-1.5">
                        <PrizeMark product={product} />
                        <span className="truncate text-xs">{product.mark}</span>
                      </span>
                      <span className="tabular-nums text-xs">{rewardMoney(row.paid)}</span>
                      <span className="tabular-nums text-xs font-semibold text-[#12b5c9]">{rewardMoney(row.won)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </Screen>
  );
}

function rewardMoney(n: number) {
  const text = n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${text}`;
}

function PrizeMark({ product }: { product: Product }) {
  if (!product.image) return null;
  return <img src={product.image} alt="" className="h-5 w-8 shrink-0 object-contain" />;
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
