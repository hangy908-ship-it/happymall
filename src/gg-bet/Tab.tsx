import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import SelectedColor from "./SelectedColor";
import TotalBets from "./TotalBets";

function winningColor(win: number) {
  if (win % 2 === 0) return win === 0 ? "white" : "red";
  return "gray";
}

export default function Tab({ isSpinning, result }: { isSpinning: boolean; result: number }) {
  const { userInformation, setUserInformation } = useAuth();
  const [tab, setTab] = useState<"normal" | "auto">("normal");
  const [betDetails, setBetDetails] = useState({
    isPlaying: false,
    selectedColor: "red",
    numberOfBets: "",
    bet: "",
    error: "",
  });
  const wasSpinning = useRef(false);
  const isDisabled = isSpinning || betDetails.isPlaying;

  const placeBet = (amount: number) => {
    setBetDetails((prev) => ({ ...prev, isPlaying: true, error: "" }));
    setUserInformation((prev) => ({ ...prev, balance: Math.round((prev.balance - amount) * 100) / 100 }));
  };

  useEffect(() => {
    const finished = wasSpinning.current && !isSpinning;
    wasSpinning.current = isSpinning;
    if (!finished || !betDetails.isPlaying) return;
    const color = winningColor(result);
    if (color === betDetails.selectedColor) {
      const multiplier = color === "white" ? 14 : 2;
      const amount = Number(betDetails.bet);
      setUserInformation((prev) => ({
        ...prev,
        balance: Math.round((prev.balance + amount * multiplier) * 100) / 100,
      }));
    }
    if (tab === "normal") {
      setBetDetails((prev) => ({ ...prev, isPlaying: false, bet: "" }));
      return;
    }
    const left = Number(betDetails.numberOfBets);
    if (betDetails.numberOfBets !== "" && left - 1 <= 0) {
      setBetDetails((prev) => ({ ...prev, isPlaying: false, numberOfBets: "", bet: "" }));
      return;
    }
    const nextLeft = betDetails.numberOfBets === "" ? "" : String(left - 1);
    const amount = Number(betDetails.bet);
    if (!amount || amount > userInformation.balance) {
      setBetDetails((prev) => ({ ...prev, isPlaying: false, error: "余额不够，自动已停" }));
      return;
    }
    setBetDetails((prev) => ({ ...prev, numberOfBets: nextLeft, isPlaying: true }));
    setUserInformation((prev) => ({ ...prev, balance: Math.round((prev.balance - amount) * 100) / 100 }));
  }, [isSpinning, result, betDetails.isPlaying, betDetails.selectedColor, betDetails.bet, betDetails.numberOfBets, tab, setUserInformation, userInformation.balance]);

  const updateBetDetails = (key: string, value: string) => {
    setBetDetails((prev) => ({ ...prev, [key]: value }));
  };

  const handleChange = (value: string) => {
    const amount = Number(value);
    let error = "";
    if (value !== "" && amount > userInformation.balance) error = "不能超过余额";
    else if (value !== "" && amount <= 0) error = "金额要大于 0";
    setBetDetails((prev) => ({
      ...prev,
      error,
      bet: value === "" || Number.isNaN(amount) || amount <= 0 ? "" : value,
    }));
  };

  const handleBet = () => {
    const amount = Number(betDetails.bet);
    if (!amount || betDetails.error) {
      setBetDetails((prev) => ({ ...prev, error: "请输入金额" }));
      return;
    }
    if (amount > userInformation.balance) {
      setBetDetails((prev) => ({ ...prev, error: "不能超过余额" }));
      return;
    }
    placeBet(amount);
  };

  return (
    <section className={`space-y-3 ${isDisabled ? "pointer-events-none opacity-80" : ""}`}>
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-paper p-1 text-sm">
        <button type="button" className={`rounded-md py-2 ${tab === "normal" ? "bg-sheet font-medium" : "text-muted"}`} onClick={() => setTab("normal")}>
          单次
        </button>
        <button type="button" className={`rounded-md py-2 ${tab === "auto" ? "bg-sheet font-medium" : "text-muted"}`} onClick={() => setTab("auto")}>
          自动
        </button>
      </div>
      <p className="text-sm text-muted">余额 ${userInformation.balance.toFixed(2)}</p>
      <div className="flex gap-2">
        <input
          type="number"
          inputMode="decimal"
          className="field-input"
          placeholder="金额"
          value={betDetails.bet}
          onChange={(event) => handleChange(event.target.value)}
        />
        <button type="button" className="press rounded-lg border border-line px-3 text-sm" onClick={() => handleChange(String(Number(betDetails.bet || 0) / 2))}>
          1/2
        </button>
        <button type="button" className="press rounded-lg border border-line px-3 text-sm" onClick={() => handleChange(String(Number(betDetails.bet || 0) * 2))}>
          2x
        </button>
      </div>
      {betDetails.error ? <p className="text-xs text-danger">{betDetails.error}</p> : null}
      <SelectedColor selectedColor={betDetails.selectedColor} updateBetDetails={updateBetDetails} />
      <TotalBets tab={tab} numberOfBets={betDetails.numberOfBets} updateBetDetails={updateBetDetails} />
      <button type="button" className="press h-11 w-full rounded-lg bg-accent text-sm font-medium text-accent-fg disabled:opacity-40" disabled={isDisabled} onClick={handleBet}>
        {betDetails.isPlaying ? "已确认，等待停下" : "开始"}
      </button>
    </section>
  );
}
