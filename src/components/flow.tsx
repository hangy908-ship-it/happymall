import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { GateSkeleton } from "@/components/chrome";
import { useSession, useStore } from "@/lib/store";

export function useMallGuard() {
  const ready = useStore((state) => state.ready);
  const user = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready) return;
    if (!user) navigate({ to: "/auth", replace: true });
    else if (!user.bound) navigate({ to: "/bind", replace: true });
  }, [ready, user, navigate]);
  return { ready, user, allowed: Boolean(ready && user?.bound) };
}

export function MallGate({ children }: { children: ReactNode }) {
  const { allowed } = useMallGuard();
  if (!allowed) return <GateSkeleton />;
  return children;
}
