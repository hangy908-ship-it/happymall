export default function TotalBets({
  tab,
  numberOfBets,
  updateBetDetails,
}: {
  tab: "normal" | "auto";
  numberOfBets: string;
  updateBetDetails: (key: string, value: string) => void;
}) {
  if (tab !== "auto") return null;
  return (
    <input
      type="number"
      inputMode="numeric"
      className="field-input"
      placeholder="自动局数，留空则一直继续"
      value={numberOfBets}
      onChange={(event) => updateBetDetails("numberOfBets", event.target.value)}
    />
  );
}
