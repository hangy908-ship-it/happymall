import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/cn";
import { findProduct, productBlurb, productName, shownLikes } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { formatCount } from "@/lib/format";
import { useStore } from "@/lib/store";
import { remote } from "@/lib/remote";

export const Route = createFileRoute("/product/$id")({ component: ProductPage });

function ProductPage() {
  return (
    <MallGate>
      <ProductBody />
    </MallGate>
  );
}

function ProductBody() {
  const { id } = Route.useParams();
  const product = findProduct(id);
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();
  const [face, setFace] = useState<number | null>(() => (product && product.faces.length ? Math.min(...product.faces) : null));
  const [qty, setQty] = useState(1);
  const [qtyDraft, setQtyDraft] = useState<string | null>(null);
  const likes = useStore((state) => (product ? shownLikes(product.id, state.likes?.[product.id] ?? 0) : 0));

  useEffect(() => {
    if (!product || product.faces.length === 0) return;
    setFace(Math.min(...product.faces));
    useStore.getState().likeProduct(product.id);
  }, [product]);

  if (!product) {
    return (
      <Screen testId="product-missing" title={t.tabShop} onBack={() => navigate({ to: "/shop" })}>
        <EmptyState title={t.emptyTitle} action={<Button onClick={() => navigate({ to: "/shop" })}>{t.back}</Button>} />
      </Screen>
    );
  }

  const cap = remote.maxGameQty > 0 ? remote.maxGameQty : Number.POSITIVE_INFINITY;
  const total = remote.cardPrice * qty;

  return (
    <Screen
      testId="product"
      title={productName(product, lang)}
      onBack={() => navigate({ to: "/shop" })}
      footer={
        <>
          <div>
            <p className="text-xs text-muted">{t.payable}</p>
            <p className="text-base font-semibold tabular-nums">{face ? `$${total}` : t.pickFace}</p>
          </div>
          <Button
            className="shrink-0"
            disabled={!face}
            onClick={() => {
              if (!face) return;
              useStore.getState().notePurchase(product.id);
              navigate({
                to: "/game",
                search: { product: product.id, face, qty, token: crypto.randomUUID() },
              });
            }}
          >
            {t.buy}
          </Button>
        </>
      }
    >
      <div className="-mx-4 -mt-4">
        <div className="relative">
          <img src={product.image} alt="" className="aspect-[5/3] w-full bg-white object-contain px-14 pt-8 pb-16" />
          <p className="absolute bottom-8 left-4 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-ink shadow-sm">
            {t.sold} {formatCount(likes, lang)}
          </p>
        </div>
        <div className="relative -mt-6 space-y-5 rounded-t-3xl bg-sheet px-4 pt-5 pb-2">
          <div>
            <p className="text-sm font-semibold">{productName(product, lang)}</p>
          </div>
          <div>
            <p className="text-sm font-medium">{t.face}</p>
            <p className="mb-2 text-xs text-muted">{t.faceHint}</p>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t.face}>
              {product.faces.map((value) => {
                const on = face === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setFace(value)}
                    className={cn(
                      "press h-11 rounded-lg text-sm tabular-nums",
                      on ? "bg-accent text-accent-fg" : "bg-accent/10 text-accent",
                    )}
                  >
                    {`$${value}`}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-sm font-medium">{t.qtyTitle}</p>
              <p className="text-xs text-muted">
                {qty}
                {t.qtyUnit}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="press h-11 w-11 rounded-lg bg-accent/10 text-lg font-medium text-accent disabled:opacity-40"
                disabled={qty <= 1}
                onClick={() => {
                  setQtyDraft(null);
                  setQty((value) => Math.max(1, value - 1));
                }}
              >
                −
              </button>
              <label className="flex h-11 min-w-20 items-center justify-center rounded-lg bg-sheet px-2">
                <input
                  inputMode="numeric"
                  aria-label={t.qtyTitle}
                  className="w-10 bg-transparent text-center text-sm font-medium tabular-nums outline-none"
                  value={qtyDraft ?? String(qty)}
                  onFocus={() => setQtyDraft(String(qty))}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
                    if (!digits) {
                      setQtyDraft("");
                      return;
                    }
                    const next = Number(digits);
                    if (next > cap) {
                      setQty(cap);
                      setQtyDraft(String(cap));
                      return;
                    }
                    setQtyDraft(digits);
                    if (next >= 1) setQty(next);
                  }}
                  onBlur={() => {
                    const next = Number(qtyDraft);
                    setQty(Number.isFinite(next) && next >= 1 ? Math.min(cap, Math.floor(next)) : 1);
                    setQtyDraft(null);
                  }}
                />
                <span className="text-sm font-medium">{t.qtyUnit}</span>
              </label>
              <button
                type="button"
                className="press h-11 w-11 rounded-lg bg-accent text-lg font-medium text-accent-fg disabled:opacity-40"
                disabled={qty >= cap}
                onClick={() => {
                  setQtyDraft(null);
                  setQty((value) => Math.min(cap, value + 1));
                }}
              >
                +
              </button>
            </div>
            {cap < Number.POSITIVE_INFINITY ? <p className="mt-2 text-xs text-muted">{lang === "zh" ? `最多 ${cap} 张` : `Max ${cap}`}</p> : null}
          </div>
          <p className="text-sm">{productBlurb(product, lang)}</p>
        </div>
      </div>
    </Screen>
  );
}
