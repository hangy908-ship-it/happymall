import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin-shell";
import { ShieldCheck, Users, Wallet, Package, Gift, ScrollText, LockKeyhole } from "lucide-react";
import { getAdminOverview } from "@/lib/admin/overview";

export const Route = createFileRoute("/admin")({
  loader: () => getAdminOverview(),
  component: AdminPage,
});

const modules: Array<{ title: string; description: string; icon: typeof Users; status: string; href?: "/admin/users" }> = [
  { title: "用户管理", description: "注册资料、收款绑定及唯一性管理", icon: Users, status: "第一阶段已接入", href: "/admin/users" },
  { title: "资金管理", description: "钱包余额、资金流水、充值与提款审核", icon: Wallet, status: "等待第一阶段账务底座" },
  { title: "商品管理", description: "商品分类、地区、面值、上下架与兑换配置", icon: Package, status: "待接入" },
  { title: "活动与奖励", description: "注册奖励、游戏奖励、活动规则与发放记录", icon: Gift, status: "待接入" },
  { title: "权限管理", description: "管理员账号、角色分配与权限控制", icon: LockKeyhole, status: "权限基础已建立" },
  { title: "操作审计", description: "管理员操作记录、时间与变更内容", icon: ScrollText, status: "审计基础已建立" },
];

function AdminPage() {
  const data = Route.useLoaderData();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (!data.authorized) {
    return (
      <main className="admin-auth-screen min-h-screen bg-[#f4f6fa] px-5 py-12 text-[#182230]">
        <section className="mx-auto max-w-lg rounded-2xl border border-[#e2e7ef] bg-white p-7 text-center shadow-sm">
          <ShieldCheck className="mx-auto mb-3 size-10 text-[#e36b45]" />
          <h1 className="text-xl font-semibold">{data.loginRequired ? "请先登录管理员账号" : "当前账号没有后台权限"}</h1>
          <p className="mt-2 text-sm leading-6 text-[#687386]">
            {data.loginRequired
              ? "请使用已开通超级管理员权限的账号登录。登录成功后会返回后台管理系统。"
              : "当前登录账号未被授予后台管理权限。请退出当前账号，再使用管理员账号登录。"}
          </p>
          {data.loginRequired ? (
            <a href="/auth?next=%2Fadmin" className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-[#e36b45] px-6 text-sm font-semibold text-white">登录管理员账号</a>
          ) : (
            <a href="/auth?next=%2Fadmin" className="mt-5 inline-flex h-11 items-center justify-center rounded-xl border border-[#dce3ed] px-6 text-sm font-semibold text-[#526075]">切换管理员账号</a>
          )}
        </section>
      </main>
    );
  }

  return (
    <AdminShell title={pathname === "/admin" ? "后台管理总览" : "管理工作台"} description="Happy Mall PC 管理系统">
      {pathname === "/admin" ? (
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
              const card = (
                <article className="rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#fff1eb] text-[#e36b45]"><Icon className="size-5" /></span>
                    <span className="rounded-full bg-[#f1f3f6] px-2.5 py-1 text-[11px] font-medium text-[#687386]">{item.status}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#788396]">{item.description}</p>
                </article>
              );
              return item.href
                ? <Link key={item.title} to={item.href as "/admin/users"} className="block">{card}</Link>
                : <div key={item.title}>{card}</div>;
            })}
          </div>
        </section>
        <section className="rounded-2xl border border-[#dce3ed] bg-white p-4">
          <h2 className="text-sm font-semibold">当前账号权限</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {data.permissions.map((permission) => <span key={permission} className="rounded-lg bg-[#f1f4f8] px-2.5 py-1 text-xs text-[#526075]">{permission}</span>)}
          </div>
        </section>
      </div>
    </main>
      ) : <Outlet />}
    </AdminShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article className="rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm"><p className="text-xs text-[#788396]">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums">{value}</p></article>;
}
