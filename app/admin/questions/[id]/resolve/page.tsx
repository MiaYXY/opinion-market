import { notFound } from "next/navigation";
import { AdminNotice } from "@/components/admin/admin-notice";
import { ResolutionForm } from "@/components/admin/resolution-form";
import { PageShell } from "@/components/ui/page-shell";
import {
  getAdminQuestionById,
  requireAdminUser,
} from "@/lib/services/admin-service";

type ResolveAdminQuestionPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function ResolveAdminQuestionPage({
  params,
  searchParams,
}: ResolveAdminQuestionPageProps) {
  await requireAdminUser();
  const { id } = await params;
  const { error } = await searchParams;
  const question = await getAdminQuestionById(id);

  if (!question) {
    notFound();
  }

  return (
    <PageShell
      title="Resolve Market"
      description="Set the final outcome for a closed market."
    >
      <AdminNotice error={error} />
      <ResolutionForm
        questionId={question.id}
        optionALabel={question.optionALabel}
        optionBLabel={question.optionBLabel}
      />
    </PageShell>
  );
}
