import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { findProduct, products } from "@/lib/catalog";
import { AuthProvider } from "@/gg-bet/AuthContext";
import Game from "@/gg-bet/Game";
import { SkinProvider, type DoubleSkin } from "@/gg-bet/skin";

type GameSearch = { product: string; face: number; qty: number; token: string };

export const Route = createFileRoute("/game")({
  validateSearch: (search: Record<string, unknown>): GameSearch => ({
    product: typeof search.product === "string" ? search.product : "",
    face: Number(search.face) || 0,
    qty: Number(search.qty) || 0,
    token: typeof search.token === "string" ? search.token : "",
  }),
  component: GamePage,
});

function skinFor(productId: string): DoubleSkin {
  const entry = findProduct(productId) ?? products[0];
  const rest = products.filter((item) => item.id !== entry.id);
  return { red: entry, white: rest[0] ?? entry, gray: rest[1] ?? entry };
}

function GamePage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const entry = findProduct(search.product);
  return (
    <MallGate>
      <Screen
        testId="game"
        title="开奖"
        onBack={() => {
          if (entry) navigate({ to: "/product/$id", params: { id: entry.id } });
          else navigate({ to: "/shop" });
        }}
      >
        <SkinProvider value={skinFor(search.product)}>
          <AuthProvider>
            <Game />
          </AuthProvider>
        </SkinProvider>
      </Screen>
    </MallGate>
  );
}
