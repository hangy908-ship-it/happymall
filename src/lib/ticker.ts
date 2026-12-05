import { products } from "@/lib/catalog";

export type TickerRow = {
  id: string;
  regId: string;
  productId: string;
  paid: number;
  won: number;
};

export function withdrawTickerRow(
  regId: string,
  productId: string,
  paid: number,
  won: number,
  id: string,
): TickerRow | null {
  const product = products.find((item) => item.id === productId);
  if (!product || !Number.isFinite(paid) || !Number.isFinite(won) || paid <= 0 || won <= paid) {
    return null;
  }
  return { id, regId, productId, paid, won };
}

/**
 * Only display server-confirmed redemption records.
 *
 * Historical demo/showcase rows have deliberately been removed: fabricated
 * account IDs and redemption amounts must never be presented as live activity.
 * The caller should pass records loaded from the authenticated server API.
 */
export function mixTicker(live: TickerRow[], _users: { regId: string }[] = []) {
  const seen = new Set<string>();
  return live.filter((row) => {
    const product = products.find((item) => item.id === row.productId);
    if (
      !product ||
      !row.id ||
      !row.regId ||
      !Number.isFinite(row.paid) ||
      !Number.isFinite(row.won) ||
      row.paid <= 0 ||
      row.won <= row.paid
    ) {
      return false;
    }
    const key = `${row.id}:${row.regId}:${row.productId}:${row.won}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
