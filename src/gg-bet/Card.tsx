import { useSkin } from "./skin";

const grayNumbers = [1, 3, 5, 7, 9, 11, 13];

export function cardType(number: number) {
  if (grayNumbers.includes(number)) return "gray" as const;
  if (number === 0) return "white" as const;
  return "red" as const;
}

const ring = {
  red: "#F12C4C",
  white: "#101114",
  gray: "#64748b",
};

export default function Card({ number, mini = false, copy }: { number: number; mini?: boolean; copy?: number }) {
  const type = cardType(number);
  const product = useSkin()[type];
  return (
    <div
      data-copy={copy}
      data-slot={number}
      className={mini ? "m-1.5 flex h-6 w-6 items-center justify-center rounded-md border-2 bg-white" : "m-4 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-4 bg-white"}
      style={{ borderColor: ring[type] }}
    >
      <img src={product.image} alt="" className={mini ? "size-4 object-contain" : "size-10 object-contain"} />
    </div>
  );
}
