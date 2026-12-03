import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, Users, Wallet, Package, Gift, ScrollText, LockKeyhole } from "lucide-react";
import { getAdminOverview } from "@/lib/admin/overview";
import { bootstrapFirstAdmin } from "@/lib/admin/bootstrap";
import { authClient } from "@/lib/auth/client";

export const Route = createFileRoute("/admin")({
  loader: () => getAdminOverview(),
  component: AdminPage,
});

const modules = [
  { title: "用户管理", description: "用户资料、账户状态与客服处理", icon: Users, status: "待接入" },
  { title: "资金管理", description: "钱包余额、资金流水、充值与提款审核", icon: Wallet, status: "等待第一阶段账务底座" },
  { title: "商品管理", description: "商品分类、地区、面值、上下架与兑换配置", icon: Package, status: "待接入" },
  { title: "活动与奖励", description: "注册奖励、游戏奖励、活动规则与发放记录", icon: Gift, status: "待接入" },
  { title: "权限管理", description: "管理员账号、角色分配与权限控制", icon: LockKeyhole, status: "权限基础已建立" },
  { title: "操作审计", description: "管理员操作记录、时间与变更内容", icon: ScrollText, status: "审计基础已建立" },
];

function AdminPage() {
  const data = Route.useLoaderData();
  const [bootstrapMessage, setBootstrapMessage] = useState("");
  const [bootstrapBusy, setBootstrapBusy] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginMessage, setLoginMessage] = useState("");

  if (!data.authorized) {
    return (
      <main className="min-h-screen bg-[#f4f6fa] px-5 py-12 text-[#182230]">
        <section className="mx-auto max-w-lg rounded-2xl border border-[#e2e7ef] bg-white p-6 text-center shadow-sm">
          <ShieldCheck className="mx-auto mb-3 size-10 text-[#e36b45]" />
          <h1 className="text-xl font-semibold">没有后台访问权限</h1>
          <p className="mt-2 text-sm leading-6 text-[#687386]">
            此页面仅供已开通后台权限的管理员使用。请先使用指定的 Google 账号登录。
          </p>
          {"loginRequired" in data && data.loginRequired ? (
            <div className="mt-5 rounded-xl bg-[#f6f8fb] p-4 text-left">
              <p className="text-sm font-semibold">管理员登录</p>
              <p className="mt-1 text-xs leading-5 text-[#687386]">
                使用 hangy908@gmail.com 登录。登录成功后，系统会核对邮箱验证状态，再开放首个管理员初始化入口。
              </p>
              <button
                type="button"
                disabled={loginBusy || !("googleLoginReady" in data && data.googleLoginReady)}
                onClick={async () => {
                  setLoginBusy(true);
                  setLoginMessage("");
                  try {
                    const result = await authClient.signIn.social({
                      provider: "google",
                      callbackURL: "/admin",
                    });
                    if (result.error) {
                      setLoginMessage(result.error.message || "Google 登录暂时无法启动。");
                    }
                  } catch {
                    setLoginMessage("Google 登录暂时无法启动，请检查 OAuth 配置。");
                  } finally {
                    setLoginBusy(false);
                  }
                }}
                className="mt-3 inline-flex items-center justify-center rounded-lg border border-[#d7deea] bg-white px-4 py-2.5 text-sm font-semibold text-[#263348] disabled:opacity-50"
              >
                {loginBusy ? "正在连接 Google…" : "使用 Google 账号登录"}
              </button>
              {"googleLoginReady" in data && !data.googleLoginReady ? (
                <p className="mt-2 text-xs text-[#9a6b25]">
                  Google OAuth 凭据尚未配置，完成配置后此按钮即可使用。
                </p>
              ) : null}
              {loginMessage ? <p className="mt-2 text-xs text-[#b5472a]">{loginMessage}</p> : null}
            </div>
          ) : null}
          {"bootstrapEligible" in data && data.bootstrapEligible ? (
            <div className="mt-5 rounded-xl bg-[#fff7f2] p-4 text-left">
              <p className="text-sm font-semibold">检测到指定的首个管理员账号</p>
              <p className="mt-1 text-xs leading-5 text-[#687386]">
                当前登录邮箱已匹配初始化邮箱。点击下方按钮后，将为该账号开通超级管理员权限；此操作仅能在尚无启用管理员时执行。
              </p>
              <button
                type="button"
                disabled={bootstrapBusy}
                onClick={async () => {
                  setBootstrapBusy(true);
                  setBootstrapMessage("");
                  try {
                    const result = await bootstrapFirstAdmin();
                    if (result.ok) {
                      window.location.reload();
                      return;
                    }
                    const messages: Record<string, string> = {
                      not_signed_in: "请先登录指定账号。",
                      email_mismatch: "当前登录邮箱不匹配。",
                      email_unverified: "当前邮箱尚未验证，不能初始化管理员。",
                      already_initialized: "管理员已初始化，不能重复执行。",
                      not_configured: "管理员初始化尚未配置。",
                    };
                    setBootstrapMessage(messages[result.reason]);
                  } catch {
                    setBootstrapMessage("初始化失败，请稍后重试。");
                  } finally {
                    setBootstrapBusy(false);
                  }
                }}
                className="mt-3 rounded-lg bg-[#e36b45] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {bootstrapBusy ? "正在初始化…" : "初始化超级管理员"}
              </button>
              {bootstrapMessage ? <p className="mt-2 text-xs text-[#b5472a]">{bootstrapMessage}</p> : null}
            </div>
          ) : null}
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f6fa] px-4 py-6 text-[#182230] sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#e36b45]">Happy Mall · Admin</p>
            <h1 className="mt-1 text-2xl font-bold">后台管理总览</h1>
            <p className="mt-1 text-sm text-[#687386]">管理员身份已通过服务端权限验证</p>
          </div>
          <div className="rounded-xl border border-[#dce3ed] bg-white px-4 py-2 text-xs text-[#526075]">
            管理员 ID：<span className="font-semibold">{data.userId}</span>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-3">
          <Metric label="启用中的管理员" value={data.activeAdminCount} />
          <Metric label="已配置角色" value={data.roleCount} />
          <Metric label="近 24 小时审计记录" value={data.auditEvents24h} />
        </section>

        <section>
          <div className="mb-3">
            <h2 className="text-base font-semibold">业务管理模块</h2>
            <p className="mt-1 text-xs text-[#788396]">模块状态按当前实际开发情况展示，未接入的功能不会伪装成可用。</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {modules.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#fff1eb] text-[#e36b45]">
                      <Icon className="size-5" />
                    </span>
                    <span className="rounded-full bg-[#f1f3f6] px-2.5 py-1 text-[11px] font-medium text-[#687386]">{item.status}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#788396]">{item.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#dce3ed] bg-white p-4">
          <h2 className="text-sm font-semibold">当前账号权限</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {data.permissions.map((permission) => (
              <span key={permission} className="rounded-lg bg-[#f1f4f8] px-2.5 py-1 text-xs text-[#526075]">{permission}</span>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm">
      <p className="text-xs text-[#788396]">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
    </article>
  );
}
