import Link from "next/link";
import { QuestionStatus, ReviewStatus } from "@/generated/prisma/client";
import { MarketsOverviewTable } from "@/components/admin/markets-overview-table";
import { ReviewQueueTable } from "@/components/admin/review-queue-table";
import { UsersOverviewTable } from "@/components/admin/users-overview-table";
import { PageShell } from "@/components/ui/page-shell";
import { PlaceholderCard } from "@/components/ui/placeholder-card";
import {
  getAdminMarketsOverview,
  getAdminQuestionList,
  getAdminUsersOverview,
  getPendingReviewQuestions,
  requireAdminUser,
} from "@/lib/services/admin-service";

export default async function AdminPage() {
  await requireAdminUser();
  const [questions, pendingQuestions, users, markets] = await Promise.all([
    getAdminQuestionList(),
    getPendingReviewQuestions(),
    getAdminUsersOverview(),
    getAdminMarketsOverview(),
  ]);
  const totalQuestions = questions.length;
  const publishedCount = questions.filter(
    (question) => question.status === QuestionStatus.PUBLISHED,
  ).length;
  const pendingReviewCount = questions.filter(
    (question) => question.reviewStatus === ReviewStatus.PENDING,
  ).length;
  const approvedCount = questions.filter(
    (question) => question.reviewStatus === ReviewStatus.APPROVED,
  ).length;
  const rejectedCount = questions.filter(
    (question) => question.reviewStatus === ReviewStatus.REJECTED,
  ).length;

  return (
    <PageShell
      title="Admin"
      description="Inspect submissions, moderate review workflows, and manage markets and users."
    >
      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/review"
          className="rounded-full border border-black/10 px-5 py-3 text-sm font-medium text-gray-800 transition hover:bg-stone-50"
        >
          Open review queue
        </Link>
        <Link
          href="/admin/questions"
          className="rounded-full border border-black/10 px-5 py-3 text-sm font-medium text-gray-800 transition hover:bg-stone-50"
        >
          All markets
        </Link>
        <Link
          href="/admin/questions/new"
          className="rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
        >
          Create market
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <PlaceholderCard title="Total markets">
          {totalQuestions} market{totalQuestions === 1 ? "" : "s"}
        </PlaceholderCard>
        <PlaceholderCard title="Currently published">
          {publishedCount} live market{publishedCount === 1 ? "" : "s"}
        </PlaceholderCard>
        <PlaceholderCard title="Pending review">
          {pendingReviewCount} submission{pendingReviewCount === 1 ? "" : "s"} waiting for moderation
        </PlaceholderCard>
        <PlaceholderCard title="Approved / Rejected">
          {approvedCount} approved / {rejectedCount} rejected
        </PlaceholderCard>
      </div>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-950">Pending submissions</h2>
          <p className="mt-1 text-sm text-gray-600">
            Review newly submitted binary questions before publishing them.
          </p>
        </div>
        <ReviewQueueTable questions={pendingQuestions} />
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-950">Users overview</h2>
          <p className="mt-1 text-sm text-gray-600">
            Track who joined, who is submitting questions, and who is voting.
          </p>
        </div>
        <UsersOverviewTable users={users} />
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-950">Markets overview</h2>
          <p className="mt-1 text-sm text-gray-600">
            Monitor market lifecycle state, vote totals, and close dates across all markets.
          </p>
        </div>
        <MarketsOverviewTable markets={markets} />
      </section>
    </PageShell>
  );
}
