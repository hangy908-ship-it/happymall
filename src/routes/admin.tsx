import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin-shell";
import { getAdminOverview } from "@/lib/admin/overview";

export const Route = createFileRoute("/admin")({
  loader: async () => {
    const data = await getAdminOverview();
    if (!data.authorized) {
      throw redirect({ to: "/admin-login" });
    }
    return data;
  },
  component: AdminPage,
});

function AdminPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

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
