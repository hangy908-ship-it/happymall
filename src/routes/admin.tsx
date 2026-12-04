import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/admin-shell";
import { getAdminOverview } from "@/lib/admin/overview";

export const Route = createFileRoute("/admin")({
  loader: () => getAdminOverview(),
  component: AdminPage,
});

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
          <a href="/auth?next=%2Fadmin" className="mt-5 inline-flex h-11 items-center justify-center rounded-xl border border-[#dce3ed] bg-[#e36b45] px-6 text-sm font-semibold text-white">
            {data.loginRequired ? "登录管理员账号" : "切换管理员账号"}
          </a>
        </section>
      </main>
    );
  }

  return (
    <AdminShell title="用户管理" description="Happy Mall PC 管理系统">
      {pathname === "/admin" ? (
        <main className="min-h-screen bg-[#f4f6fa] px-6 py-8 text-[#182230]">
          <section className="max-w-3xl rounded-2xl border border-[#e1e6ee] bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#e36b45]">Happy Mall · Admin</p>
            <h1 className="mt-2 text-2xl font-bold">当前开发模块：用户管理</h1>
            <p className="mt-2 text-sm leading-6 text-[#687386]">本阶段只开放用户管理。其他后台模块将在你逐项确认需求后再开发，不提前创建占位入口。</p>
            <Link to="/admin/users" className="mt-5 inline-flex h-10 items-center rounded-xl bg-[#e36b45] px-5 text-sm font-semibold text-white">进入用户管理</Link>
          </section>
        </main>
      ) : <Outlet />}
    </AdminShell>
  );
}
