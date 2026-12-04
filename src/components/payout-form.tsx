import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui";
import {
  getMyAccountState,
  getPayoutOptions,
  submitPayoutBinding,
} from "@/lib/account";
import { useStore } from "@/lib/store";

type Option = {
  id: string;
  method: "bank" | "wallet" | "crypto";
  code: string;
  display_name: string;
  asset_code: string | null;
  network_code: string | null;
  enabled: boolean;
  sort_order: number;
};

export function PayoutForm({
  intent = "create",
  onBeforeSave,
}: {
  intent?: "create" | "update";
  onBeforeSave?: () => void;
}) {
  const lang = useStore((state) => state.lang);
  const syncAuthenticatedUser = useStore((state) => state.syncAuthenticatedUser);
  const navigate = useNavigate();
  const zh = lang === "zh";
  const [options, setOptions] = useState<Option[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [method, setMethod] = useState<"bank" | "wallet" | "crypto">("bank");
  const [optionId, setOptionId] = useState("");
  const [assetCode, setAssetCode] = useState("");
  const [holderName, setHolderName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [walletAccount, setWalletAccount] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getPayoutOptions()
      .then((items) => {
        if (active) setOptions(items);
      })
      .catch(() => {
        if (active) setError(zh ? "暂时无法读取收款方式，请稍后重试。" : "Unable to load payout methods. Please try again.");
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });
    return () => {
      active = false;
    };
  }, [zh]);

  const methodOptions = useMemo(
    () => options.filter((item) => item.method === method),
    [options, method],
  );
  const assets = useMemo(
    () => Array.from(new Set(options.filter((item) => item.method === "crypto").map((item) => item.asset_code ?? ""))).filter(Boolean),
    [options],
  );
  const networks = useMemo(
    () => options.filter((item) => item.method === "crypto" && item.asset_code === assetCode),
    [options, assetCode],
  );
  const selectedOptionId = method === "crypto" ? optionId : optionId;

  async function submit() {
    if (busy || intent === "update") return;
    setError("");
    if (!holderName.trim() || !selectedOptionId) {
      setError(zh ? "请填写收款人姓名并选择收款方式。" : "Enter the payee name and select a payout method.");
      return;
    }
    const payload = {
      method,
      optionId: selectedOptionId,
      holderName,
      ...(method === "bank" ? { accountNumber } : {}),
      ...(method === "wallet" ? { account: walletAccount } : {}),
      ...(method === "crypto" ? { address } : {}),
    };
    setBusy(true);
    onBeforeSave?.();
    try {
      const result = await submitPayoutBinding({ data: payload });
      if (!result.ok) {
        const messages: Record<string, string> = {
          duplicate: zh ? "该收款账户已被其他用户绑定，不能重复使用。" : "This payout account is already linked to another user.",
          already_bound: zh ? "你的收款资料已经绑定，不能重复绑定。" : "Your payout details are already bound.",
          invalid_option: zh ? "该收款方式已停用或不存在，请重新选择。" : "That payout option is unavailable. Please select another.",
        };
        setError(messages[result.reason] ?? (zh ? "绑定失败，请检查填写内容。" : "Binding failed. Check the details and try again."));
        setBusy(false);
        return;
      }
      const profile = await getMyAccountState();
      syncAuthenticatedUser({
        id: profile.id,
        username: profile.username,
        email: profile.email,
        phone: profile.phone ?? "",
        bound: profile.bound,
      });
      navigate({ to: "/home", replace: true });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      setError(message.includes("PAYOUT_DATA_ENCRYPTION_KEY")
        ? (zh ? "收款资料加密服务尚未配置，请联系平台管理员。" : "Payout encryption is not configured. Contact the administrator.")
        : (zh ? "绑定失败，请稍后重试。" : "Binding failed. Please try again."));
      setBusy(false);
    }
  }

  const fieldClass = "mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-accent";
  const labelClass = "block text-sm font-medium text-ink";

  if (intent === "update") {
    return <p className="rounded-xl border border-line bg-sheet p-4 text-sm text-muted">
      {zh ? "收款资料绑定后不可自行修改或更换。" : "Payout details are locked after binding and cannot be changed by the user."}
    </p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>{zh ? "收款人姓名" : "Payee name"}</label>
        <input className={fieldClass} value={holderName} maxLength={100} autoComplete="name"
          onChange={(event) => setHolderName(event.target.value)} placeholder={zh ? "填写收款人姓名" : "Enter the payee name"} />
      </div>

      <div>
        <label className={labelClass}>{zh ? "收款方式" : "Payout method"}</label>
        <select className={fieldClass} value={method} onChange={(event) => {
          setMethod(event.target.value as "bank" | "wallet" | "crypto");
          setOptionId("");
          setAssetCode("");
        }}>
          <option value="bank">{zh ? "银行卡" : "Bank card"}</option>
          <option value="wallet">{zh ? "电子钱包" : "E-wallet"}</option>
          <option value="crypto">{zh ? "数字货币" : "Cryptocurrency"}</option>
        </select>
      </div>

      {loadingOptions ? <p className="text-sm text-muted">{zh ? "正在读取可选收款方式…" : "Loading available payout methods…"}</p> : null}

      {!loadingOptions && method !== "crypto" ? (
        <div>
          <label className={labelClass}>{method === "bank" ? (zh ? "银行名称" : "Bank") : (zh ? "钱包名称" : "Wallet")}</label>
          <select className={fieldClass} value={optionId} onChange={(event) => setOptionId(event.target.value)}>
            <option value="">{zh ? "请选择" : "Select one"}</option>
            {methodOptions.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
          </select>
        </div>
      ) : null}

      {!loadingOptions && method === "crypto" ? (
        <>
          <div>
            <label className={labelClass}>{zh ? "数字货币币种" : "Cryptocurrency"}</label>
            <select className={fieldClass} value={assetCode} onChange={(event) => {
              setAssetCode(event.target.value);
              setOptionId("");
            }}>
              <option value="">{zh ? "请选择币种" : "Select currency"}</option>
              {assets.map((asset) => <option key={asset} value={asset}>{asset}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>{zh ? "区块链网络" : "Blockchain network"}</label>
            <select className={fieldClass} value={optionId} onChange={(event) => setOptionId(event.target.value)} disabled={!assetCode}>
              <option value="">{zh ? "请选择网络" : "Select network"}</option>
              {networks.map((item) => <option key={item.id} value={item.id}>{item.network_code}</option>)}
            </select>
          </div>
        </>
      ) : null}

      {method === "bank" ? (
        <div>
          <label className={labelClass}>{zh ? "银行卡号" : "Bank account number"}</label>
          <input className={fieldClass} value={accountNumber} maxLength={40} autoComplete="off"
            onChange={(event) => setAccountNumber(event.target.value)} placeholder={zh ? "填写银行卡号" : "Enter bank account number"} />
        </div>
      ) : null}

      {method === "wallet" ? (
        <div>
          <label className={labelClass}>{zh ? "电子钱包账户" : "E-wallet account"}</label>
          <input className={fieldClass} value={walletAccount} maxLength={120} autoComplete="off"
            onChange={(event) => setWalletAccount(event.target.value)} placeholder={zh ? "填写钱包账号或手机号" : "Enter wallet account or phone"} />
        </div>
      ) : null}

      {method === "crypto" ? (
        <div>
          <label className={labelClass}>{zh ? "数字货币收款地址" : "Crypto wallet address"}</label>
          <input className={fieldClass} value={address} maxLength={256} autoComplete="off"
            onChange={(event) => setAddress(event.target.value)} placeholder={zh ? "填写收款地址" : "Enter wallet address"} />
        </div>
      ) : null}

      <p className="rounded-xl bg-sheet p-3 text-xs leading-5 text-muted">
        {zh
          ? "收款资料提交成功后将永久锁定，不能自行修改或更换。请确认收款人姓名、账户及网络信息准确无误。"
          : "After submission, payout details are permanently locked and cannot be changed by the user. Check the payee name, account and network carefully."}
      </p>

      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      {!loadingOptions && methodOptions.length === 0 ? (
        <p className="text-xs text-muted">{zh ? "当前暂无已启用的该类收款选项，请联系平台管理员配置。" : "No enabled options are available for this method. Contact the platform administrator."}</p>
      ) : null}
      <Button block loading={busy} disabled={loadingOptions || !selectedOptionId || !holderName.trim()} onClick={() => void submit()}>
        {zh ? "确认并锁定收款资料" : "Confirm and lock payout details"}
      </Button>
    </div>
  );
}
