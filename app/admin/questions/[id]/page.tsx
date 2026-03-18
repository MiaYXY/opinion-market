import Link from "next/link";
import { QuestionStatus } from "@/generated/prisma/client";
import { notFound } from "next/navigation";
import { AdminNotice } from "@/components/admin/admin-notice";
import { QuestionActions } from "@/components/admin/question-actions";
import { ReviewStatusBadge } from "@/components/admin/review-status-badge";
import { QuestionForm } from "@/components/admin/question-form";
import { MarketStatusBadge } from "@/components/market/market-status-badge";
import { PageShell } from "@/components/ui/page-shell";
import {
  getAdminCategories,
  getAdminQuestionById,
  requireAdminUser,
} from "@/lib/services/admin-service";

type AdminQuestionPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

export default async function AdminQuestionPage({
  params,
  searchParams,
}: AdminQuestionPageProps) {
  await requireAdminUser();
  const { id } = await params;
  const { error, success } = await searchParams;
  const [question, categories] = await Promise.all([
    getAdminQuestionById(id),
    getAdminCategories(),
  ]);

  if (!question) {
    notFound();
  }

  const successMessage =
    success === "updated"
      ? "Market updated."
      : success === "published"
        ? "Market published."
        : success === "closed"
          ? "Market closed."
          : success === "resolved"
            ? "Market resolved."
            : undefined;

  return (
    <PageShell
      title="Manage Market"
      description="Update market fields and move the market through its lifecycle."
    >
      <AdminNotice error={error} success={successMessage} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-8">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">
              Market status
            </p>
            <div className="mt-2">
              <MarketStatusBadge status={question.status} />
            </div>
          </div>

          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">
              Review status
            </p>
            <div className="mt-2">
              <ReviewStatusBadge reviewStatus={question.reviewStatus} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <QuestionActions
            id={question.id}
            status={question.status}
            reviewStatus={question.reviewStatus}
          />
          {question.status === QuestionStatus.CLOSED ? (
            <Link
              href={`/admin/questions/${question.id}/resolve`}
              className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-gray-800 transition hover:bg-stone-50"
            >
              Open resolve page
            </Link>
          ) : null}
        </div>
      </div>

      <QuestionForm
        mode="edit"
        categories={categories}
        question={{
          id: question.id,
          title: question.title,
          description: question.description,
          categoryId: question.categoryId,
          closeAt: question.closeAt,
          optionALabel: question.optionALabel,
          optionBLabel: question.optionBLabel,
        }}
      />
    </PageShell>
  );
}
