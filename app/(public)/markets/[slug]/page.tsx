import { getCurrentUser } from "@/lib/auth/session";
import { MarketDetailClient } from "@/components/market/market-detail-client";
import { notFound } from "next/navigation";
import { QuestionDescription } from "@/components/market/question-description";
import { QuestionHeader } from "@/components/market/question-header";
import { ResolutionBanner } from "@/components/market/resolution-banner";
import {
  getMarketBySlug,
  getUserVoteForQuestion,
} from "@/lib/services/market-queries";

export const dynamic = "force-dynamic";

type MarketDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function MarketDetailPage({
  params,
}: MarketDetailPageProps) {
  const { slug } = await params;
  const market = await getMarketBySlug(slug);

  if (!market) {
    notFound();
  }

  const currentUser = await getCurrentUser();
  const viewerVote = await getUserVoteForQuestion(
    market.questionId,
    currentUser?.id ?? null,
  );

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
      <QuestionHeader
        title={market.title}
        categoryName={market.category.name}
        status={market.status}
      />

      <ResolutionBanner
        status={market.status}
        resolvedOutcome={market.resolvedOutcome}
        optionALabel={market.optionALabel}
        optionBLabel={market.optionBLabel}
      />

      <div className="space-y-6">
        <QuestionDescription description={market.description} />
        <MarketDetailClient
          questionId={market.questionId}
          status={market.status}
          closeAt={market.closeAt.toISOString()}
          optionALabel={market.optionALabel}
          optionBLabel={market.optionBLabel}
          optionAVotes={market.optionAVotes}
          optionBVotes={market.optionBVotes}
          totalVotes={market.totalVotes}
          optionAPercentage={market.optionAPercentage}
          optionBPercentage={market.optionBPercentage}
          viewerVote={viewerVote}
        />
      </div>
    </section>
  );
}
