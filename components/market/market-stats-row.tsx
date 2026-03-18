type MarketStatsRowProps = {
  optionALabel: string;
  optionBLabel: string;
  optionAPercentage: number;
  optionBPercentage: number;
  totalVotes: number;
};

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

export function MarketStatsRow({
  optionALabel,
  optionBLabel,
  optionAPercentage,
  optionBPercentage,
  totalVotes,
}: MarketStatsRowProps) {
  return (
    <div className="flex items-center justify-between text-sm text-gray-600">
      <div className="flex gap-4">
        <span className="font-medium text-emerald-700">
          {optionALabel} {formatPercent(optionAPercentage)}
        </span>
        <span className="font-medium text-rose-700">
          {optionBLabel} {formatPercent(optionBPercentage)}
        </span>
      </div>
      <span>{totalVotes} votes</span>
    </div>
  );
}

