import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronRight, Search, Wallet } from "lucide-react";
import { Screen, LangButton } from "@/components/chrome";
import { categories, productBlurb, productName, products, shownLikes } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/shop")({ component: ShopPage });

function ShopPage() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const user = useSession();
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const clicks = useStore((state) => state.likes);

  const list = useMemo(() => products
    .filter((product) => product.categoryId === categoryId)
    .filter((product) => {
      const keyword = query.trim().toLocaleLowerCase();
      if (!keyword) return true;
      return [productName(product, lang), productBlurb(product, lang), product.mark]
        .some((value) => value.toLocaleLowerCase().includes(keyword));
    })
    .slice()
    .sort((a, b) => shownLikes(b.id, clicks?.[b.id] ?? 0) - shownLikes(a.id, clicks?.[a.id] ?? 0)),
  [categoryId, clicks, lang, query]);

  const header = (
    <header className="flex min-h-[3.5rem] items-center gap-2 border-b border-line bg-sheet px-3">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold tracking-[0.16em] text-faint">HAPPY MALL</p>
        <h1 className="text-base font-bold leading-tight">{t.tabShop}</h1>
      </div>
      {user ? (
        <Link to="/me" className="press flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-paper px-2.5 py-2 text-right">
          <Wallet className="size-4 text-accent" />
          <span className="flex flex-col leading-tight">
            <small className="text-[9px] text-muted">{lang === "zh" ? "可用余额" : "Available"}</small>
            <b className="text-xs tabular-nums">{user.giftBalance.toFixed(2)} <span className="text-[9px] font-semibold text-muted">USDT</span></b>
          </span>
        </Link>
      ) : (
        <Link to="/auth" className="press shrink-0 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-fg">
          {lang === "zh" ? "登录 / 注册" : "Sign in"}
        </Link>
      )}
      <LangButton />
    </header>
  );

  return (
    <Screen testId="shop" tabs header={header}>
      <div className="space-y-3">
        <label className="flex h-11 items-center gap-2 rounded-xl border border-line bg-sheet px-3 text-muted shadow-sm">
          <Search className="size-4 shrink-0" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={lang === "zh" ? "搜索品牌、礼品卡" : "Search brands and gift cards"}
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
          />
          {query ? <button type="button" onClick={() => setQuery("")} className="text-xs text-accent">{lang === "zh" ? "清除" : "Clear"}</button> : null}
        </label>

        <div className="flex min-h-[calc(100dvh-13.5rem)] items-start gap-2.5">
          <nav aria-label={lang === "zh" ? "商品分类" : "Product categories"} className="sticky top-0 flex w-[5.5rem] max-h-[calc(100dvh-15rem)] shrink-0 flex-col gap-1.5 overflow-y-auto rounded-2xl bg-[#eef2f8] p-1.5">
            {categories.map((category) => {
              const active = category.id === categoryId;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => setCategoryId(category.id)}
                  className={active
                    ? "press min-h-12 rounded-xl bg-white px-2 py-2 text-left text-xs font-bold text-accent shadow-sm ring-1 ring-accent/10"
                    : "press min-h-12 rounded-xl px-2 py-2 text-left text-xs font-medium leading-snug text-muted hover:bg-white/70"}
                >
                  <span className="block">{lang === "zh" ? category.zh : category.en}</span>
                </button>
              );
            })}
          </nav>

          <section className="min-w-0 flex-1 space-y-2.5" aria-live="polite">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 className="text-sm font-bold">{categories.find((item) => item.id === categoryId)?.[lang === "zh" ? "zh" : "en"] ?? t.tabShop}</h2>
              <span className="text-[10px] tabular-nums text-faint">{list.length} {lang === "zh" ? "件商品" : "items"}</span>
            </div>

            {list.length ? list.map((product) => {
              const likes = shownLikes(product.id, clicks?.[product.id] ?? 0);
              return (
                <Link
                  key={product.id}
                  to="/product/$id"
                  params={{ id: product.id }}
                  className="press flex min-w-0 items-center gap-2.5 rounded-2xl border border-line/80 bg-sheet p-2.5 shadow-[0_3px_12px_rgba(23,35,59,0.035)]"
                >
                  <img
                    src={product.image}
                    alt={productName(product, lang)}
                    loading="lazy"
                    className="size-[4.25rem] shrink-0 rounded-xl bg-[#f5f7fa] object-contain p-2"
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <b className="truncate text-xs font-bold text-ink">{productName(product, lang)}</b>
                    <small className="line-clamp-2 text-[10px] leading-snug text-muted">{productBlurb(product, lang)}</small>
                    <span className="mt-0.5 flex flex-wrap gap-1">
                      {product.faces.slice(0, 3).map((face) => (
                        <span key={face} className="rounded-md bg-[#f3f5f8] px-1.5 py-0.5 text-[9px] tabular-nums text-muted">${face}</span>
                      ))}
                      {product.faces.length > 3 ? <span className="rounded-md bg-[#f3f5f8] px-1.5 py-0.5 text-[9px] text-muted">+{product.faces.length - 3}</span> : null}
                    </span>
                    <small className="text-[9px] text-faint">{t.sold} {likes.toLocaleString(lang === "zh" ? "zh-CN" : "en-US")}</small>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-faint" />
                </Link>
              );
            }) : (
              <div className="rounded-2xl border border-dashed border-line bg-sheet px-3 py-8 text-center">
                <p className="text-xs font-semibold text-muted">{lang === "zh" ? "没有找到相关商品" : "No matching products"}</p>
                <p className="mt-1 text-[10px] text-faint">{lang === "zh" ? "试试其他关键词" : "Try another search"}</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </Screen>
  );
}
