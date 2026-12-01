import { Link } from "@tanstack/react-router";
import { productName, shownLikes, type Product } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { formatCount, money } from "@/lib/format";
import { remote } from "@/lib/remote";
import { useStore } from "@/lib/store";

export function Cover({ product, mini }: { product: Product; mini?: boolean }) {
  const lang = useStore((state) => state.lang);
  return (
    <img
      src={product.image}
      alt={productName(product, lang)}
      className={mini ? "h-16 w-full rounded-xl bg-white object-contain p-2" : "aspect-[1.9/1] w-full rounded-2xl bg-white object-contain px-8 pt-5 pb-9"}
      loading="lazy"
    />
  );
}

export function ProductCard({ product }: { product: Product }) {
  const lang = useStore((state) => state.lang);
  const likes = useStore((state) => shownLikes(product.id, state.likes?.[product.id] ?? 0));
  const t = useCopy(lang);
  return (
    <Link to="/product/$id" params={{ id: product.id }} className="press block">
      <div className="relative">
        <Cover product={product} />
        <p className="absolute bottom-2 left-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-medium text-ink shadow-sm">
          {t.sold} {formatCount(likes, lang)}
        </p>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-medium">{productName(product, lang)}</p>
        <p className="shrink-0 text-sm font-semibold tabular-nums">{money(remote.cardPrice, lang)}</p>
      </div>
      <p className="text-xs text-muted tabular-nums">
        {t.face} {product.faces.map((face) => `$${face}`).join(" · ")}
      </p>
    </Link>
  );
}