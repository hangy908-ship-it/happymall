import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Users, Settings, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

const items = [
  { to: "/admin" as const, label: "后台总览", icon: LayoutDashboard },
  { to: "/admin/users" as const, label: "用户管理", icon: Users },
];

export function AdminShell({ children, title, description }: { children: ReactNode; title: string; description: string }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-mark">H</span>
          <span><strong>Happy Mall</strong><small>ADMIN CONSOLE</small></span>
        </div>
        <div className="admin-nav-label">工作台</div>
        <nav className="admin-nav">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to;
            return <Link key={item.to} to={item.to} className={active ? "admin-nav-link active" : "admin-nav-link"}><Icon size={18} /><span>{item.label}</span></Link>;
          })}
        </nav>
        <div className="admin-sidebar-foot"><ShieldCheck size={16} /> 服务端权限验证</div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div><div className="admin-breadcrumb">Happy Mall / 管理后台</div><h1>{title}</h1><p>{description}</p></div>
          <span className="admin-status"><i /> 管理系统</span>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
