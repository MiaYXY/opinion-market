type MarketOutcomeBarProps = {
  optionALabel: string;
  optionBLabel: string;
  optionAPercentage: number;
  optionBPercentage: number;
};

export function MarketOutcomeBar({
  optionALabel,
  optionBLabel,
  optionAPercentage,
  optionBPercentage,
}: MarketOutcomeBarProps) {
  return (
    <div className="space-y-3">
      <div className="h-3 overflow-hidden rounded-full bg-stone-200">
        <div className="flex h-full">
          <div
            className="bg-emerald-500 transition-all"
            style={{ width: `${optionAPercentage}%` }}
          />
          <div
            className="bg-rose-500 transition-all"
            style={{ width: `${optionBPercentage}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm font-medium text-gray-700">
        <span>{optionALabel}</span>
        <span>{optionBLabel}</span>
      </div>
    </div>
  );
}

