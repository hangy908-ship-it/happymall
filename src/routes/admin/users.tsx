import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui";
import { getAdminOverview } from "@/lib/admin/overview";
import {
  getAdminPayoutOptions,
  getAdminUserDirectory,
  saveAdminPayoutOption,
  toggleAdminPayoutOption,
} from "@/lib/account";

export const Route = createFileRoute("/admin/users")({
  loader: async () => {
    const overview = await getAdminOverview();
    if (!overview.authorized) return { users: [], options: [], permissions: [] as string[] };
    const [users, options] = await Promise.all([getAdminUserDirectory(), getAdminPayoutOptions()]);
    return { users, options, permissions: overview.permissions };
  },
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const data = Route.useLoaderData();
  const [users] = useState(data.users);
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [filters, setFilters] = useState({
    id: "",
    username: "",
    email: "",
    phone: "",
    status: "all",
    payout: "all",
    binding: "all",
    startDate: "",
    endDate: "",
  });
  const [options, setOptions] = useState(data.options);
  const [method, setMethod] = useState<"bank" | "wallet" | "crypto">("bank");
  const [code, setCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [assetCode, setAssetCode] = useState("");
  const [networkCode, setNetworkCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const canManageOptions = data.permissions.includes("*") || data.permissions.includes("users.payout_options.manage");

  const counts = useMemo(() => ({
    total: users.length,
    bound: users.filter((user) => user.payoutMethod !== null).length,
  }), [users]);

  const filteredUsers = useMemo(() => {
    const contains = (value: string | null | undefined, query: string) =>
      (value ?? "").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    return users.filter((user) => {
      const registeredDate = user.registeredAt ? new Date(user.registeredAt).toISOString().slice(0, 10) : "";
      const statusMatches = filters.status === "all" || user.accountStatus === filters.status;
      const payoutMatches = filters.payout === "all" || user.payoutMethod === filters.payout;
      const bindingMatches =
        filters.binding === "all" ||
        (filters.binding === "bound" && user.payoutMethod !== null) ||
        (filters.binding === "unbound" && user.payoutMethod === null);
      return (
        contains(user.id, filters.id) &&
        contains(user.username, filters.username) &&
        contains(user.email, filters.email) &&
        contains(user.phone, filters.phone) &&
        statusMatches &&
        payoutMatches &&
        bindingMatches &&
        (!filters.startDate || registeredDate >= filters.startDate) &&
        (!filters.endDate || registeredDate <= filters.endDate)
      );
    });
  }, [users, filters]);

  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const visibleUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  async function addOption() {
    setNotice("");
    if (!displayName.trim()) {
      setNotice("请填写选项显示名称。");
      return;
    }
    if (method !== "crypto" && !code.trim()) {
      setNotice("请填写选项编码。");
      return;
    }
    if (method === "crypto" && (!assetCode.trim() || !networkCode.trim())) {
      setNotice("请填写币种和区块链网络。");
      return;
    }
    setBusy(true);
    try {
      const option = await saveAdminPayoutOption({
        data: { method, code, displayName, assetCode, networkCode },
      });
      if (option) setOptions((current) => [...current, option].sort((a, b) => a.method.localeCompare(b.method) || a.display_name.localeCompare(b.display_name)));
      setCode("");
      setDisplayName("");
      setAssetCode("");
      setNetworkCode("");
      setNotice("收款选项已保存，并已写入管理员审计记录。");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "保存失败，请检查权限或编码是否重复。");
    } finally {
      setBusy(false);
    }
  }

  async function toggleOption(id: string, enabled: boolean) {
    setNotice("");
    try {
      const updated = await toggleAdminPayoutOption({ data: { id, enabled } });
      if (updated) setOptions((current) => current.map((item) => item.id === id ? updated : item));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "更新失败。");
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f6fa] px-4 py-6 text-[#182230] sm:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to="/admin" className="inline-flex items-center gap-2 text-xs font-medium text-[#687386] hover:text-[#182230]">
              <ArrowLeft className="size-4" /> 返回后台首页
            </Link>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#e36b45]">Happy Mall · User Management</p>
            <h1 className="mt-1 text-2xl font-semibold">用户注册资料与收款绑定</h1>
            <p className="mt-1 text-sm text-[#687386]">本阶段提供真实用户资料查询、收款信息查看及收款选项配置。</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#e1e6ee] bg-white px-3 py-2 text-xs text-[#687386]">
            <ShieldCheck className="size-4 text-[#e36b45]" /> 后端权限校验已启用
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2">
          <Metric label="注册用户" value={counts.total} icon={<Users className="size-5" />} />
          <Metric label="已绑定收款资料" value={counts.bound} icon={<ShieldCheck className="size-5" />} />
        </section>

        <section className="rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold">筛选用户</h2>
            <p className="mt-1 text-xs text-[#788396]">可组合筛选用户 ID、用户名、注册邮箱、手机号、账户状态、收款方式、绑定状态和注册日期。</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FilterInput label="用户 ID" value={filters.id} onChange={(value) => setFilters((current) => ({ ...current, id: value }))} placeholder="输入用户 ID" />
            <FilterInput label="用户名" value={filters.username} onChange={(value) => setFilters((current) => ({ ...current, username: value }))} placeholder="输入用户名" />
            <FilterInput label="注册邮箱" value={filters.email} onChange={(value) => setFilters((current) => ({ ...current, email: value }))} placeholder="输入邮箱" />
            <FilterInput label="手机号" value={filters.phone} onChange={(value) => setFilters((current) => ({ ...current, phone: value }))} placeholder="输入手机号" />
            <label className="text-xs font-medium text-[#687386]">账户状态
              <select className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-3 text-sm text-[#182230]" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
                <option value="all">全部状态</option>
                <option value="normal">正常</option>
                <option value="frozen">冻结</option>
                <option value="restricted">限制使用</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#687386]">收款方式
              <select className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-3 text-sm text-[#182230]" value={filters.payout} onChange={(event) => setFilters((current) => ({ ...current, payout: event.target.value }))}>
                <option value="all">全部方式</option>
                <option value="bank">银行卡</option>
                <option value="wallet">电子钱包</option>
                <option value="crypto">数字货币</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#687386]">绑定状态
              <select className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-3 text-sm text-[#182230]" value={filters.binding} onChange={(event) => setFilters((current) => ({ ...current, binding: event.target.value }))}>
                <option value="all">全部状态</option>
                <option value="bound">已绑定</option>
                <option value="unbound">未绑定</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#687386]">注册开始日期
              <input type="date" className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-3 text-sm text-[#182230]" value={filters.startDate} onChange={(event) => setFilters((current) => ({ ...current, startDate: event.target.value }))} />
            </label>
            <label className="text-xs font-medium text-[#687386]">注册结束日期
              <input type="date" className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-3 text-sm text-[#182230]" value={filters.endDate} onChange={(event) => setFilters((current) => ({ ...current, endDate: event.target.value }))} />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#788396]">筛选结果：{filteredUsers.length} / {counts.total} 个账户</span>
            <button type="button" className="rounded-lg border border-[#dce3ed] px-3 py-2 text-xs font-medium text-[#526075] hover:bg-[#f7f8fa]" onClick={() => setFilters({ id: "", username: "", email: "", phone: "", status: "all", payout: "all", binding: "all", startDate: "", endDate: "" })}>重置筛选</button>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">用户资料</h2>
              <p className="mt-1 text-xs text-[#788396]">邮箱和手机号按用户查看权限展示；收款账户明文需额外具备 users.payout_details.read 权限，且查看会写入审计记录。</p>
            </div>
            <span className="rounded-full bg-[#f1f3f6] px-3 py-1 text-xs text-[#687386]">最多显示最近 250 个账户</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-[2400px] w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e7ebf1] text-xs text-[#788396]">
                  <th className="whitespace-nowrap px-3 py-3">用户ID</th>
                  <th className="whitespace-nowrap px-3 py-3">用户名</th>
                  <th className="whitespace-nowrap px-3 py-3">注册邮箱</th>
                  <th className="whitespace-nowrap px-3 py-3">手机号</th>
                  <th className="whitespace-nowrap px-3 py-3">当前可用余额（USDT）</th>
                  <th className="whitespace-nowrap px-3 py-3">账户状态</th>
                  <th className="whitespace-nowrap px-3 py-3">收款方式</th>
                  <th className="whitespace-nowrap px-3 py-3">收款账户（脱敏）</th>
                  <th className="whitespace-nowrap px-3 py-3">收款人姓名</th>
                  <th className="whitespace-nowrap px-3 py-3">绑定时间</th>
                  <th className="whitespace-nowrap px-3 py-3">注册时间</th>
                  <th className="whitespace-nowrap px-3 py-3">注册IP</th>
                  <th className="whitespace-nowrap px-3 py-3">最近登录时间</th>
                  <th className="whitespace-nowrap px-3 py-3">最近登录IP</th>
                  <th className="whitespace-nowrap px-3 py-3">游戏局数</th>
                  <th className="whitespace-nowrap px-3 py-3">成功充值笔数 / 金额</th>
                  <th className="whitespace-nowrap px-3 py-3">成功提款笔数 / 金额</th>
                  <th className="whitespace-nowrap px-3 py-3">上级邀请人ID</th>
                  <th className="whitespace-nowrap px-3 py-3">注册来源</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((user) => (
                  <tr key={user.id} className="border-b border-[#edf0f4] align-top last:border-0">
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">{user.id}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-medium">{user.username}</td>
                    <td className="whitespace-nowrap px-3 py-3">{user.email}</td>
                    <td className="whitespace-nowrap px-3 py-3">{user.phone || "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold tabular-nums">{formatUsdt(user.walletBalance)} USDT</td>
                    <td className="whitespace-nowrap px-3 py-3">{statusLabel(user.accountStatus)}</td>
                    <td className="whitespace-nowrap px-3 py-3">{user.payoutOption ?? "未绑定"}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">{user.maskedAccount ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3">{user.payoutDetails?.holderName ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs">{formatDate(user.boundAt)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs">{formatDate(user.registeredAt)}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">{user.registeredIp ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs">{formatDate(user.lastLoginAt)}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">{user.lastLoginIp ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums">{user.gameRounds ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums">{user.successfulDepositCount === null ? "待充值模块接入" : `${user.successfulDepositCount} 笔 / ${formatUsdt(user.successfulDepositAmount ?? 0)} USDT`}</td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums">{user.successfulWithdrawalCount === null ? "待提款模块接入" : `${user.successfulWithdrawalCount} 笔 / ${formatUsdt(user.successfulWithdrawalAmount ?? 0)} USDT`}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">{user.inviterId ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3">{user.registrationSource ?? "—"}</td>
                  </tr>
                ))}
                {filteredUsers.length === 0 ? (
                  <tr><td colSpan={19} className="px-3 py-10 text-center text-sm text-[#788396]">目前还没有注册用户。</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0f4] pt-4">
            <span className="text-xs text-[#788396]">第 {page} / {pageCount} 页 · 共 {filteredUsers.length} 个筛选结果，每页 {pageSize} 条</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-[#dce3ed] px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">上一页</button>
              <button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="rounded-lg border border-[#dce3ed] px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">下一页</button>
            </div>
          </div>
          {users.some((user) => user.payoutDetails) ? (
            <div className="mt-5 space-y-3">
              <h3 className="text-sm font-semibold">已绑定账户资料（授权管理员可见）</h3>
              {users.filter((user) => user.payoutDetails).map((user) => (
                <details key={user.id} className="rounded-xl border border-[#e7ebf1] px-4 py-3">
                  <summary className="cursor-pointer text-sm font-medium">{user.username} · {user.id} · {user.payoutOption}</summary>
                  <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                    {Object.entries(user.payoutDetails ?? {}).map(([key, value]) => (
                      <div key={key} className="rounded-lg bg-[#f7f8fa] p-2">
                        <span className="text-[#788396]">{detailLabel(key)}</span>
                        <p className="mt-1 break-all font-medium text-[#182230]">{value}</p>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold">收款方式选项配置</h2>
            <p className="mt-1 text-xs text-[#788396]">不预设国家或支付渠道。管理员可按后续实际接入情况添加银行、电子钱包及币种/网络组合；停用选项不会改变用户已绑定的历史资料。</p>
          </div>

          {canManageOptions ? (
            <div className="grid gap-3 rounded-xl bg-[#f7f8fa] p-3 md:grid-cols-4">
              <label className="text-xs font-medium text-[#687386]">类型
                <select className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-2 text-sm text-[#182230]" value={method} onChange={(event) => setMethod(event.target.value as typeof method)}>
                  <option value="bank">银行卡</option>
                  <option value="wallet">电子钱包</option>
                  <option value="crypto">数字货币</option>
                </select>
              </label>
              {method === "crypto" ? (
                <>
                  <label className="text-xs font-medium text-[#687386]">币种代码
                    <input className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-2 text-sm text-[#182230]" value={assetCode} onChange={(event) => setAssetCode(event.target.value)} placeholder="例如 USDT" />
                  </label>
                  <label className="text-xs font-medium text-[#687386]">区块链网络
                    <input className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-2 text-sm text-[#182230]" value={networkCode} onChange={(event) => setNetworkCode(event.target.value)} placeholder="例如 TRC20" />
                  </label>
                </>
              ) : (
                <label className="text-xs font-medium text-[#687386]">选项编码
                  <input className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-2 text-sm text-[#182230]" value={code} onChange={(event) => setCode(event.target.value)} placeholder="例如 BANK_A" />
                </label>
              )}
              <label className="text-xs font-medium text-[#687386]">前端显示名称
                <input className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-2 text-sm text-[#182230]" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder={method === "crypto" ? "例如 USDT / TRC20" : "填写银行或钱包名称"} />
              </label>
              <div className="flex items-end">
                <Button block loading={busy} onClick={() => void addOption()}><Plus className="mr-1 size-4" /> 添加选项</Button>
              </div>
            </div>
          ) : (
            <p className="rounded-lg bg-[#f7f8fa] p-3 text-xs text-[#788396]">当前管理员仅有查看权限，不能修改收款方式配置。</p>
          )}

          {notice ? <p role="status" className="mt-3 text-xs text-[#526075]">{notice}</p> : null}
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-[720px] w-full text-left text-sm">
              <thead><tr className="border-b border-[#e7ebf1] text-xs text-[#788396]"><th className="px-3 py-2">类型</th><th className="px-3 py-2">编码</th><th className="px-3 py-2">显示名称</th><th className="px-3 py-2">币种 / 网络</th><th className="px-3 py-2">状态</th>{canManageOptions ? <th className="px-3 py-2">操作</th> : null}</tr></thead>
              <tbody>
                {options.map((option) => (
                  <tr key={option.id} className="border-b border-[#edf0f4] last:border-0">
                    <td className="px-3 py-3">{methodLabel(option.method)}</td>
                    <td className="px-3 py-3 font-mono text-xs">{option.code}</td>
                    <td className="px-3 py-3">{option.display_name}</td>
                    <td className="px-3 py-3 text-xs">{option.method === "crypto" ? option.asset_code + " / " + option.network_code : "—"}</td>
                    <td className="px-3 py-3"><span className={option.enabled ? "text-emerald-700" : "text-[#788396]"}>{option.enabled ? "启用" : "停用"}</span></td>
                    {canManageOptions ? <td className="px-3 py-3"><button className="text-xs font-medium text-[#e36b45]" onClick={() => void toggleOption(option.id, !option.enabled)}>{option.enabled ? "停用" : "启用"}</button></td> : null}
                  </tr>
                ))}
                {options.length === 0 ? <tr><td colSpan={canManageOptions ? 6 : 5} className="px-3 py-8 text-center text-xs text-[#788396]">尚未配置任何收款选项。</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex items-center justify-between text-xs text-[#788396]">
          <span>资料锁定与唯一性由数据库及服务端执行，前端隐藏入口不作为安全边界。</span>
          <span className="inline-flex items-center gap-1"><RefreshCw className="size-3" /> 实时读取数据库</span>
        </div>
      </div>
    </main>
  );
}

function FilterInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="text-xs font-medium text-[#687386]">{label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1 h-10 w-full rounded-lg border border-[#dfe4ec] bg-white px-3 text-sm text-[#182230] outline-none focus:border-[#e36b45]"
      />
    </label>
  );
}

function Metric({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return <div className="flex items-center gap-3 rounded-2xl border border-[#e1e6ee] bg-white p-4 shadow-sm">
    <span className="grid size-10 place-items-center rounded-xl bg-[#fff1eb] text-[#e36b45]">{icon}</span>
    <div><p className="text-xs text-[#788396]">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p></div>
  </div>;
}

function formatUsdt(value: number | null | undefined) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value ?? 0);
}

function statusLabel(status: string) {
  return status === "frozen" ? "冻结" : status === "restricted" ? "限制使用" : "正常";
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function methodLabel(method: string) {
  return method === "bank" ? "银行卡" : method === "wallet" ? "电子钱包" : "数字货币";
}

function detailLabel(key: string) {
  const labels: Record<string, string> = {
    holderName: "收款人姓名",
    accountNumber: "银行卡号",
    account: "电子钱包账户",
    address: "数字货币地址",
    optionCode: "选项编码",
    optionName: "收款选项",
    assetCode: "币种",
    networkCode: "区块链网络",
  };
  return labels[key] ?? key;
}
