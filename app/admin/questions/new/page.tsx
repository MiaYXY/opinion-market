import { AdminNotice } from "@/components/admin/admin-notice";
import { QuestionForm } from "@/components/admin/question-form";
import { PageShell } from "@/components/ui/page-shell";
import {
  getAdminCategories,
  requireAdminUser,
} from "@/lib/services/admin-service";

type NewAdminQuestionPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function NewAdminQuestionPage({
  searchParams,
}: NewAdminQuestionPageProps) {
  await requireAdminUser();
  const categories = await getAdminCategories();
  const { error } = await searchParams;

  return (
    <PageShell
      title="Create Market"
      description="Create a new draft market with clear wording and a defined close date."
    >
      <AdminNotice error={error} />
      <QuestionForm mode="create" categories={categories} />
    </PageShell>
  );
}
