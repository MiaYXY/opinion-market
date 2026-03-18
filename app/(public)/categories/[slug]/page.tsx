import { notFound } from "next/navigation";
import { CategoryTabs } from "@/components/market/category-tabs";
import { MarketGrid } from "@/components/market/market-grid";
import { PageShell } from "@/components/ui/page-shell";
import {
  getCategories,
  getMarketsByCategory,
} from "@/lib/services/market-queries";

export const dynamic = "force-dynamic";

type CategoryPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [categories, result] = await Promise.all([
    getCategories(),
    getMarketsByCategory(slug),
  ]);

  if (!result.category) {
    notFound();
  }

  return (
    <PageShell
      title={result.category.name}
      description={
        result.category.description ??
        "Browse public markets in this category."
      }
    >
      <CategoryTabs categories={categories} activeSlug={result.category.slug} />
      <MarketGrid markets={result.markets} />
    </PageShell>
  );
}
