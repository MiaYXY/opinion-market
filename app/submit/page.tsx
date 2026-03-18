import { AdminNotice } from "@/components/admin/admin-notice";
import { SubmitQuestionForm } from "@/components/submit/submit-question-form";
import { PageShell } from "@/components/ui/page-shell";
import { getAuthSession, getCurrentUserFromSession } from "@/lib/auth/session";
import {
  getAdminCategories,
} from "@/lib/services/admin-service";
import { redirect } from "next/navigation";

type SubmitPageProps = {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

export default async function SubmitPage({ searchParams }: SubmitPageProps) {
  const session = await getAuthSession();

  if (!session?.user?.id) {
    redirect("/auth/signin?callbackUrl=/submit");
  }

  const user = await getCurrentUserFromSession(session);

  if (!user) {
    redirect("/auth/signin?callbackUrl=/submit");
  }

  const categories = await getAdminCategories();
  const { error, success } = await searchParams;

  return (
    <PageShell
      title="Submit a Question"
      description="Suggest a new market question for admin moderation. Submissions go into review before they can be published."
    >
      <AdminNotice
        error={error}
        success={
          success === "submitted"
            ? "Your question has been submitted for review."
            : undefined
        }
      />
      <SubmitQuestionForm categories={categories} />
    </PageShell>
  );
}
