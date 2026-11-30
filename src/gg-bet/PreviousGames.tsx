import Card from "./Card";

export default function PreviousGames({ latestGames }: { latestGames: number[] }) {
  return (
    <div className="border-t border-line px-3 py-3">
      <p className="text-xs text-muted">最近开奖</p>
      <div className="mt-2 flex gap-1 overflow-x-auto">
        {latestGames
          .slice()
          .reverse()
          .map((num, index) => (
            <Card number={num} mini key={`${num}-${index}`} />
          ))}
      </div>
    </div>
  );
}
