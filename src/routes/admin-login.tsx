import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { getAdminOverview } from "@/lib/admin/overview";

export const Route = createFileRoute("/admin-login")({ component: AdminLoginPage });

function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getAdminOverview()
      .then((result) => {
        if (active && result.authorized) {
          navigate({ to: "/admin", replace: true });
        }
      })
      .catch(() => {
        // A missing session is expected on the standalone login page.
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !email.trim() || !password) return;

    setBusy(true);
    setError("");
    try {
      // Clear any customer session first so this page always authenticates
      // the explicitly supplied administrator credentials.
      await authClient.signOut();
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });
      if (result.error) {
        setError("账号或密码不正确，或当前无法完成登录。");
        return;
      }

      const access = await getAdminOverview();
      if (!access.authorized) {
        await authClient.signOut();
        setError("账号或密码有效，但该账号没有管理员权限。");
        return;
      }

      navigate({ to: "/admin", replace: true });
    } catch {
      setError("登录暂时无法完成，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-auth-screen min-h-screen bg-[#f4f6fa] px-5 py-12 text-[#182230]">
      <section className="w-full max-w-md rounded-2xl border border-[#e2e7ef] bg-white p-8 shadow-[0_18px_60px_rgba(24,34,48,0.08)]">
        <div className="mb-7 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-[#e36b45] text-lg font-black text-white">H</span>
          <span>
            <strong className="block text-lg">Happy Mall</strong>
            <span className="text-[10px] font-bold tracking-[0.2em] text-[#8792a3]">ADMIN CONSOLE</span>
          </span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#e36b45]">Secure administrator access</p>
        <h1 className="mt-2 text-2xl font-bold">管理员登录</h1>
        <p className="mt-2 text-sm leading-6 text-[#687386]">此入口仅用于 PC 管理后台。请使用已开通管理员权限的邮箱和密码。</p>

        <form className="mt-7 space-y-4" onSubmit={submit}>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-[#344054]">管理员邮箱</span>
            <input
              className="h-12 w-full rounded-xl border border-[#dce3ed] bg-white px-3 text-sm outline-none transition focus:border-[#e36b45] focus:ring-2 focus:ring-[#e36b45]/10"
              type="email"
              autoComplete="username"
              inputMode="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={busy || checking}
              placeholder="请输入管理员邮箱"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-[#344054]">登录密码</span>
            <input
              className="h-12 w-full rounded-xl border border-[#dce3ed] bg-white px-3 text-sm outline-none transition focus:border-[#e36b45] focus:ring-2 focus:ring-[#e36b45]/10"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy || checking}
              placeholder="请输入登录密码"
            />
          </label>

          {error ? <p role="alert" className="rounded-lg bg-[#fff1ed] px-3 py-2.5 text-sm text-[#b5472b]">{error}</p> : null}

          <button
            type="submit"
            disabled={busy || checking || !email.trim() || !password}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#e36b45] px-4 text-sm font-bold text-white transition hover:bg-[#ce5c3a] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {checking ? "正在检查登录状态…" : busy ? "正在验证…" : "登录管理后台"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#edf0f4] pt-4 text-xs leading-5 text-[#8792a3]">
          管理员权限由服务器端角色与权限记录验证。普通用户账号不能通过此入口进入管理后台。
        </div>
      </section>
    </main>
  );
}
