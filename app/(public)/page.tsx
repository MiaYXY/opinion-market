import { CategoryTabs } from "@/components/market/category-tabs";
import { MarketGrid } from "@/components/market/market-grid";
import { PageShell } from "@/components/ui/page-shell";
import { getCategories, getPublicMarkets } from "@/lib/services/market-queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, markets] = await Promise.all([
    getCategories(),
    getPublicMarkets(),
  ]);
  const featuredMarkets = markets.slice(0, 4);

  return (
    <PageShell
      title="Opinion signals, organized like markets."
      description="Browse active binary opinion markets, track aggregate sentiment, and explore public questions by category."
    >
      <CategoryTabs categories={categories} />
      <MarketGrid markets={featuredMarkets} />
    </PageShell>
  );
}
