import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ProductCard } from "@/components/catalog-ui";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { categories, products, shownLikes } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/shop")({ component: ShopPage });

function ShopPage() {
  return (
    <MallGate>
      <ShopBody />
    </MallGate>
  );
}

function ShopBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const clicks = useStore((state) => state.likes);
  const list = products
    .filter((product) => product.categoryId === categoryId)
    .slice()
    .sort((a, b) => shownLikes(b.id, clicks?.[b.id] ?? 0) - shownLikes(a.id, clicks?.[a.id] ?? 0));
  return (
    <Screen testId="shop" title={t.tabShop} tabs>
      <div className="flex items-start gap-3">
        <div className="sticky top-0 w-24 shrink-0 space-y-2 bg-paper">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className={
                category.id === categoryId
                  ? "press min-h-11 w-full rounded-xl bg-accent px-2 py-2 text-xs font-medium text-accent-fg"
                  : "press min-h-11 w-full rounded-xl bg-sheet px-2 py-2 text-xs font-medium"
              }
              aria-current={category.id === categoryId ? "true" : undefined}
              onClick={() => setCategoryId(category.id)}
            >
              {lang === "zh" ? category.zh : category.en}
            </button>
          ))}
        </div>
        <div className="min-w-0 flex-1 space-y-4">
          {list.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </Screen>
  );
}