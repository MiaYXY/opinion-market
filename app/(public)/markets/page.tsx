import { CategoryTabs } from "@/components/market/category-tabs";
import { MarketGrid } from "@/components/market/market-grid";
import { PageShell } from "@/components/ui/page-shell";
import { getCategories, getPublicMarkets } from "@/lib/services/market-queries";

export const dynamic = "force-dynamic";

export default async function MarketsPage() {
  const [categories, markets] = await Promise.all([
    getCategories(),
    getPublicMarkets(),
  ]);

  return (
    <PageShell
      title="Markets"
      description="Explore all public markets and compare the current vote split across categories."
    >
      <CategoryTabs categories={categories} />
      <MarketGrid markets={markets} />
    </PageShell>
  );
}
