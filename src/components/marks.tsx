import type { PayoutMethod } from "@/lib/types";

function Logo({ src }: { src: string }) {
  return <img src={src} alt="" className="size-7 shrink-0" />;
}

function Coin({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-full text-white" style={{ background: color }}>
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
        {children}
      </svg>
    </span>
  );
}

export function MethodMark({ method }: { method: PayoutMethod }) {
  if (method === "bank") {
    return (
      <Coin color="#2563eb">
        <rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
      </Coin>
    );
  }
  if (method === "wallet") {
    return (
      <Coin color="#0f766e">
        <rect x="3" y="7" width="18" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="16" cy="13" r="1.2" fill="currentColor" />
      </Coin>
    );
  }
  if (method === "trc20") return <Logo src="/chains/trc20.png" />;
  if (method === "bep20") return <Logo src="/chains/bnb.png" />;
  if (method === "eth") return <Logo src="/chains/eth.png" />;
  return <Logo src="/chains/sol.png" />;
}
