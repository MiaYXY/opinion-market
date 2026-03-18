import { MarketListItem } from "@/lib/services/market-queries";
import { MarketCard } from "@/components/market/market-card";
import { EmptyState } from "@/components/ui/empty-state";

export function MarketGrid({ markets }: { markets: MarketListItem[] }) {
  if (markets.length === 0) {
    return (
      <EmptyState
        title="No public markets yet"
        description="There are no published opinion markets available right now."
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {markets.map((market) => (
        <MarketCard key={market.id} market={market} />
      ))}
    </div>
  );
}
