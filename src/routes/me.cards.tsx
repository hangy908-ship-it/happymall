import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { Button, StatusBlock } from "@/components/ui";
import { productName, products } from "@/lib/catalog";
import { useCopy } from "@/lib/copy";
import { money, moneyAuto } from "@/lib/format";
import { useSession, useStore } from "@/lib/store";

export const Route = createFileRoute("/me/cards")({ component: CardsPage });

function CardsPage() {
  return (
    <MallGate>
      <CardsBody />
    </MallGate>
  );
}

function CardsBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const user = useSession();
  const redeemCard = useStore((state) => state.redeemCard);
  const navigate = useNavigate();
  const [done, setDone] = useState<{ name: string; face: number; balance: number } | null>(null);
  if (!user) return null;

  return (
    <Screen testId="cards" title={t.redeemCards} onBack={() => navigate({ to: "/me" })}>
      {done ? (
        <StatusBlock tone="ok" title={t.convertOk} body={t.convertBody}>
          <p className="text-sm font-medium">
            {done.name} · {money(done.face, lang)}
          </p>
          <p className="text-sm">
            {t.giftedNow} {moneyAuto(done.balance, lang)}
          </p>
          <Button block onClick={() => navigate({ to: "/me" })}>
            {t.done}
          </Button>
        </StatusBlock>
      ) : (
        <div className="space-y-4">
          <section className="panel space-y-1">
            <p className="text-xs text-muted">{t.giftBalance}</p>
            <p className="display text-2xl tabular-nums">{moneyAuto(user.giftBalance, lang)}</p>
          </section>
          {products.map((product) => (
            <div key={product.id} className="panel space-y-3">
              <p className="truncate text-sm font-medium">{productName(product, lang)}</p>
              <div className="grid grid-cols-2 gap-2">
                {product.faces.map((face) => {
                  const ready = user.giftBalance >= face;
                  return (
                    <Button
                      key={face}
                      variant="secondary"
                      disabled={!ready}
                      onClick={() => {
                        const result = redeemCard(product.id, face);
                        if (!result.ok) return;
                        setDone({ name: productName(product, lang), face, balance: result.balance });
                      }}
                    >
                      {money(face, lang)}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="text-xs text-muted">{t.secretHint}</p>
          <Button block disabled>
            {t.toSecret} · {t.soldOut}
          </Button>
        </div>
      )}
    </Screen>
  );
}
