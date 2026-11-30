import { products } from "@/lib/catalog";
import { remote } from "@/lib/remote";

export type TickerRow = {
  id: string;
  regId: string;
  productId: string;
  paid: number;
  won: number;
};

export function withdrawTickerRow(regId: string, productId: string, paid: number, won: number, id: string): TickerRow | null {
  const product = products.find((item) => item.id === productId);
  if (!product || !(paid > 0) || !(won > paid)) return null;
  return { id, regId, productId, paid, won };
}

function payoutPairs(faces: number[]) {
  const recharges = [...remote.rechargeAmounts].filter((amount) => amount > 0).sort((a, b) => a - b);
  const small = recharges.filter((amount) => amount <= 10);
  const paidAmounts = small.length > 0 ? small : recharges.slice(0, 1);
  return [...faces].sort((a, b) => a - b).flatMap((won, index) => {
    const paid = paidAmounts[index % paidAmounts.length];
    if (paid === undefined || won <= paid) return [];
    return [{ paid, won }];
  });
}

function showcaseRows(regIds: string[]) {
  const taken = new Set(regIds);
  const nums = regIds.map(Number).filter((n) => Number.isInteger(n) && n >= 100001);
  const latest = nums.length > 0 ? Math.max(...nums) : 100000;
  const buckets = products
    .map((product) => ({ product, options: payoutPairs(product.faces) }))
    .filter((bucket) => bucket.options.length > 0);
  const rows: TickerRow[] = [];
  const used = new Set<string>();
  let round = 0;
  let pending = buckets.length > 0;
  while (pending) {
    pending = false;
    for (const bucket of buckets) {
      const option = bucket.options[round];
      if (!option) continue;
      pending = true;
      rows.push({
        id: `s-${bucket.product.id}-${option.paid}-${option.won}`,
        regId: showcaseRegId(rows.length, used, taken, latest),
        productId: bucket.product.id,
        paid: option.paid,
        won: option.won,
      });
    }
    round += 1;
  }
  return shuffleRows(rows);
}

function showcaseRegId(index: number, used: Set<string>, taken: Set<string>, ceiling: number) {
  const start = Math.max(10000, ceiling - 240);
  const width = Math.max(1, ceiling - start);
  let n = start + ((index * 7919 + 104729) % width);
  let guard = 0;
  while (
    (n >= ceiling || used.has(String(n)) || taken.has(String(n)) || (n >= 100001 && (n - 100001) % 3 === 0)) &&
    guard < 5000
  ) {
    n -= 1;
    if (n < start) n = ceiling - 1;
    guard += 1;
  }
  used.add(String(n));
  return String(n);
}

function shuffleRows(rows: TickerRow[]) {
  const copy = [...rows];
  let seed = 17;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    seed = (seed * 33 + i) % 10007;
    const j = seed % (i + 1);
    const left = copy[i];
    const right = copy[j];
    if (!left || !right) continue;
    copy[i] = right;
    copy[j] = left;
  }
  return copy;
}

function realUsable(row: TickerRow) {
  const product = products.find((item) => item.id === row.productId);
  return Boolean(product) && row.paid > 0 && row.won > row.paid;
}

export function mixTicker(live: TickerRow[], users: { regId: string }[]) {
  const regIds = users.map((user) => user.regId);
  const seen = new Set<string>();
  const real = live.filter((row) => {
    if (!realUsable(row)) return false;
    const key = `${row.regId}-${row.productId}-${row.won}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return weave(showcaseRows(regIds), real);
}

function weave(fake: TickerRow[], real: TickerRow[]) {
  if (real.length === 0) return fake;
  const rows = [...fake];
  const gap = Math.max(2, Math.floor((rows.length + real.length) / (real.length + 1)));
  real.forEach((row, index) => {
    const at = Math.min(rows.length, gap * (index + 1));
    rows.splice(at, 0, row);
  });
  return rows;
}
