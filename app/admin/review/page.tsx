import { AdminNotice } from "@/components/admin/admin-notice";
import { ReviewQueueTable } from "@/components/admin/review-queue-table";
import { PageShell } from "@/components/ui/page-shell";
import {
  getPendingReviewQuestions,
  requireAdminUser,
} from "@/lib/services/admin-service";

type AdminReviewPageProps = {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

export default async function AdminReviewPage({
  searchParams,
}: AdminReviewPageProps) {
  await requireAdminUser();
  const questions = await getPendingReviewQuestions();
  const { error, success } = await searchParams;

  const successMessage =
    success === "approved"
      ? "Question approved and published."
      : success === "rejected"
        ? "Question rejected."
        : undefined;

  return (
    <PageShell
      title="Review Queue"
      description="Moderate user-submitted questions waiting for approval."
    >
      <AdminNotice error={error} success={successMessage} />
      <ReviewQueueTable questions={questions} />
    </PageShell>
  );
}
