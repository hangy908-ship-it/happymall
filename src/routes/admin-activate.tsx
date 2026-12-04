import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { completeAdminActivation, validateAdminActivation } from "@/lib/admin/bootstrap";

export const Route = createFileRoute("/admin-activate")({
  loader: async ({ location }) => {
    const token = new URLSearchParams(location.searchStr).get("token") ?? "";
    return { token, ...(await validateAdminActivation({ data: { token } })) };
  },
  component: ActivateAdminPage,
});

function ActivateAdminPage() {
  const { token, ok } = Route.useLoaderData();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const normalizedPhone = phone.replace(/\D/g, "");
  const phoneValid = phone.trim().startsWith("+") && normalizedPhone.length >= 7 && normalizedPhone.length <= 15;

  if (!ok) return <main className="min-h-screen bg-[#f4f6fa] p-6"><section className="mx-auto mt-16 max-w-md rounded-2xl bg-white p-6 text-center"><h1 className="text-xl font-semibold">激活链接无效或已过期</h1><p className="mt-2 text-sm text-slate-500">请联系项目维护者重新生成入口。</p></section></main>;

  return <main className="min-h-screen bg-[#f4f6fa] px-5 py-12 text-[#182230]"><section className="mx-auto max-w-md rounded-2xl border border-[#e2e7ef] bg-white p-6 shadow-sm">
    <h1 className="text-xl font-bold">设置后台管理员密码</h1>
    <p className="mt-2 text-sm leading-6 text-[#687386]">此入口仅用于创建 hangy908@gmail.com 的首个超级管理员。密码设置完成后，激活链接立即失效。</p>
    {done ? <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">超级管理员已开通。现在可以进入后台。</p> : <>
      <label className="mt-5 block text-sm font-medium">登录邮箱</label><input readOnly value="hangy908@gmail.com" className="mt-1 w-full rounded-lg border bg-slate-50 px-3 py-2.5 text-sm" />
      <label className="mt-4 block text-sm font-medium">管理员联系电话（含国际区号）</label><input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" placeholder="+14155550123" autoComplete="tel" />
      <label className="mt-4 block text-sm font-medium">设置密码（至少 10 位）</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" autoComplete="new-password" />
      <label className="mt-4 block text-sm font-medium">确认密码</label><input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" autoComplete="new-password" />
      <button disabled={busy || !phoneValid || password.length<10 || password!==confirm} onClick={async()=>{
        setBusy(true);setMessage("");
        try {
          const signup=await authClient.signUp.email({email:"hangy908@gmail.com",password,name:"Happy Mall Admin",phone:normalizedPhone ? "+" + normalizedPhone : ""} as Parameters<typeof authClient.signUp.email>[0]);
          if(signup.error) throw new Error(signup.error.message || "账号创建失败");
          const result=await completeAdminActivation({data:{token}});
          if(!result.ok) throw new Error(result.reason==="already_used_or_initialized"?"激活链接已使用或管理员已初始化":"管理员开通失败");
          setDone(true);
        } catch(e) { setMessage(e instanceof Error ? e.message : "操作失败，请稍后重试"); }
        finally { setBusy(false); }
      }} className="mt-5 w-full rounded-lg bg-[#e36b45] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"正在开通…":"创建超级管理员"}</button>
      {message?<p className="mt-3 text-sm text-red-600">{message}</p>:null}
    </>}
  </section></main>;
}
