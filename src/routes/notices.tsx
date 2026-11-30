import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { notices } from "@/lib/remote";
import { useCopy } from "@/lib/copy";
import { formatTime } from "@/lib/format";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/notices")({ component: NoticesPage });

function NoticesPage() {
  return (
    <MallGate>
      <NoticesBody />
    </MallGate>
  );
}

function NoticesBody() {
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();
  return (
    <Screen testId="notices" title={t.notices} onBack={() => navigate({ to: "/home" })}>
      <div>
        {notices.map((notice) => (
          <Link key={notice.id} to="/notice/$id" params={{ id: notice.id }} className="press block border-b border-line py-3">
            <p className="text-sm font-medium">{lang === "zh" ? notice.zh : notice.en}</p>
            <p className="text-xs text-muted">{formatTime(notice.time, lang)}</p>
          </Link>
        ))}
      </div>
    </Screen>
  );
}
