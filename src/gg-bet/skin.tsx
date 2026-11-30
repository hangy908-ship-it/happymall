import { createContext, useContext } from "react";
import type { Product } from "@/lib/catalog";

export type DoubleSkin = { red: Product; gray: Product; white: Product };

const SkinContext = createContext<DoubleSkin | null>(null);

export function SkinProvider({ value, children }: { value: DoubleSkin; children: React.ReactNode }) {
  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>;
}

export function useSkin() {
  const skin = useContext(SkinContext);
  if (!skin) throw new Error("missing skin");
  return skin;
}
