import type { ComponentPropsWithoutRef } from "react";

export default function ColorButton({ selected, className, ...props }: ComponentPropsWithoutRef<"button"> & { selected: boolean }) {
  return (
    <button
      type="button"
      className={`rounded-lg px-3 py-3 text-xs font-medium ${selected ? "border-2 border-ink" : "border border-line"} ${className ?? ""}`}
      {...props}
    />
  );
}
