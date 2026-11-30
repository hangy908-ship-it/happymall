import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Screen } from "@/components/chrome";
import { MallGate } from "@/components/flow";
import { Button, EmptyState } from "@/components/ui";
import { notices } from "@/lib/remote";
import { useCopy } from "@/lib/copy";
import { formatTime } from "@/lib/format";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/notice/$id")({ component: NoticePage });

function NoticePage() {
  return (
    <MallGate>
      <NoticeBody />
    </MallGate>
  );
}

function NoticeBody() {
  const { id } = Route.useParams();
  const notice = notices.find((item) => item.id === id);
  const lang = useStore((state) => state.lang);
  const t = useCopy(lang);
  const navigate = useNavigate();

  if (!notice) {
    return (
      <Screen testId="notice-missing" title={t.notices} onBack={() => navigate({ to: "/notices" })}>
        <EmptyState title={t.emptyTitle} action={<Button onClick={() => navigate({ to: "/notices" })}>{t.back}</Button>} />
      </Screen>
    );
  }

  return (
    <Screen
      testId="notice"
      title={lang === "zh" ? notice.zh : notice.en}
      sub={formatTime(notice.time, lang)}
      onBack={() => navigate({ to: "/notices" })}
    >
      <p className="text-sm">{lang === "zh" ? notice.bodyZh : notice.bodyEn}</p>
    </Screen>
  );
}
