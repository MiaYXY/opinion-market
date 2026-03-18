import Link from "next/link";
import { MarketListItem } from "@/lib/services/market-queries";
import { MarketOutcomeBar } from "@/components/market/market-outcome-bar";
import { MarketStatsRow } from "@/components/market/market-stats-row";
import { MarketStatusBadge } from "@/components/market/market-status-badge";

export function MarketCard({ market }: { market: MarketListItem }) {
  return (
    <Link
      href={`/market/${market.id}`}
      className="group rounded-3xl border border-black/10 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-gray-500">
            {market.category.name}
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-gray-950 transition group-hover:text-black">
            {market.title}
          </h2>
        </div>
        <MarketStatusBadge status={market.status} />
      </div>

      <div className="mt-6 space-y-4">
        <MarketOutcomeBar
          optionALabel={market.optionALabel}
          optionBLabel={market.optionBLabel}
          optionAPercentage={market.optionAPercentage}
          optionBPercentage={market.optionBPercentage}
        />
        <MarketStatsRow
          optionALabel={market.optionALabel}
          optionBLabel={market.optionBLabel}
          optionAPercentage={market.optionAPercentage}
          optionBPercentage={market.optionBPercentage}
          totalVotes={market.totalVotes}
        />
      </div>
    </Link>
  );
}
