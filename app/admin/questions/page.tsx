import Link from "next/link";
import { QuestionTable } from "@/components/admin/question-table";
import { PageShell } from "@/components/ui/page-shell";
import {
  getAdminQuestionList,
  requireAdminUser,
} from "@/lib/services/admin-service";

export default async function AdminQuestionsPage() {
  await requireAdminUser();
  const questions = await getAdminQuestionList();

  return (
    <PageShell
      title="Admin Questions"
      description="Review all markets and open the appropriate workflow for each one."
    >
      <div className="flex justify-end">
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/review"
            className="rounded-full border border-black/10 px-5 py-3 text-sm font-medium text-gray-800 transition hover:bg-stone-50"
          >
            Review queue
          </Link>
          <Link
            href="/admin/questions/new"
            className="rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            Create market
          </Link>
        </div>
      </div>

      <QuestionTable questions={questions} />
    </PageShell>
  );
}
