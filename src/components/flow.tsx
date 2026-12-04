import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { GateSkeleton } from "@/components/chrome";
import { useSession, useStore } from "@/lib/store";

export function useMallGuard() {
  const ready = useStore((state) => state.ready);
  const user = useSession();
  const guestMode = useStore((state) => state.guestMode);
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready) return;
    if (!user && !guestMode) navigate({ to: "/auth", replace: true });
  }, [ready, user, guestMode, navigate]);
  return { ready, user, allowed: Boolean(ready && (user || guestMode)) };
}

export function MallGate({ children }: { children: ReactNode }) {
  const { allowed } = useMallGuard();
  if (!allowed) return <GateSkeleton />;
  return children;
}
