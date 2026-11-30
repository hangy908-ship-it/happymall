import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "press inline-flex items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-fg hover:bg-ink h-11",
        secondary: "bg-sheet text-ink border border-line hover:border-ink h-11",
        ghost: "bg-transparent text-ink hover:bg-sheet h-11",
        danger: "bg-sheet text-danger border border-line hover:border-danger h-11",
      },
      block: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", block: false },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
    success?: boolean;
  };

export function Button({
  className,
  variant,
  block,
  asChild,
  loading,
  success,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, block }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {children}
          {success ? <span aria-hidden>✓</span> : null}
        </>
      )}
    </Comp>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="block text-xs text-danger">
          {error}
        </span>
      ) : hint ? (
        <span className="block text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function StatusBlock({
  tone,
  title,
  body,
  children,
}: {
  tone: "ok" | "danger" | "info";
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  const toneClass = tone === "ok" ? "text-ok" : tone === "danger" ? "text-danger" : "text-accent";
  return (
    <section className="panel space-y-3" role={tone === "danger" ? "alert" : "status"}>
      <h2 className={cn("text-base font-semibold", toneClass)}>{title}</h2>
      {body ? <p className="text-sm text-muted">{body}</p> : null}
      {children}
    </section>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="panel space-y-3 text-center">
      <h2 className="text-base font-semibold">{title}</h2>
      {body ? <p className="text-sm text-muted">{body}</p> : null}
      {action}
    </div>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function Stepper({
  value,
  min = 1,
  max = 20,
  onChange,
  label,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button
        type="button"
        className="press size-11 rounded-lg border border-line bg-sheet text-lg disabled:opacity-40"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="-"
      >
        −
      </button>
      <span className="w-8 text-center text-base font-medium tabular-nums">{value}</span>
      <button
        type="button"
        className="press size-11 rounded-lg border border-line bg-sheet text-lg disabled:opacity-40"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="+"
      >
        +
      </button>
    </div>
  );
}
