import { MarketOutcomeBar } from "@/components/market/market-outcome-bar";

type OutcomeSplitBarProps = {
  optionALabel: string;
  optionBLabel: string;
  optionAPercentage: number;
  optionBPercentage: number;
  optionAVotes: number;
  optionBVotes: number;
  totalVotes: number;
};

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

export function OutcomeSplitBar(props: OutcomeSplitBarProps) {
  return (
    <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-950">Market split</h2>

      <div className="mt-5 space-y-5">
        <MarketOutcomeBar
          optionALabel={props.optionALabel}
          optionBLabel={props.optionBLabel}
          optionAPercentage={props.optionAPercentage}
          optionBPercentage={props.optionBPercentage}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-emerald-50 p-4">
            <p className="text-sm font-medium text-emerald-800">
              {props.optionALabel}
            </p>
            <p className="mt-2 text-2xl font-semibold text-emerald-950">
              {formatPercent(props.optionAPercentage)}
            </p>
            <p className="mt-1 text-sm text-emerald-800">
              {props.optionAVotes} votes
            </p>
          </div>

          <div className="rounded-2xl bg-rose-50 p-4">
            <p className="text-sm font-medium text-rose-800">
              {props.optionBLabel}
            </p>
            <p className="mt-2 text-2xl font-semibold text-rose-950">
              {formatPercent(props.optionBPercentage)}
            </p>
            <p className="mt-1 text-sm text-rose-800">
              {props.optionBVotes} votes
            </p>
          </div>

          <div className="rounded-2xl bg-stone-100 p-4">
            <p className="text-sm font-medium text-stone-700">Total votes</p>
            <p className="mt-2 text-2xl font-semibold text-gray-950">
              {props.totalVotes}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              Aggregate public opinion
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

