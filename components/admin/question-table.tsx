import Link from "next/link";
import { QuestionStatus } from "@/generated/prisma/client";
import { MarketStatusBadge } from "@/components/market/market-status-badge";
import { EmptyState } from "@/components/ui/empty-state";

type QuestionRow = {
  id: string;
  title: string;
  category: {
    name: string;
  };
  status: QuestionStatus;
  closeAt: Date;
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function QuestionTable({ questions }: { questions: QuestionRow[] }) {
  if (questions.length === 0) {
    return (
      <EmptyState
        title="No markets yet"
        description="Create the first market to start the admin workflow."
        action={
          <Link
            href="/admin/questions/new"
            className="rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            Create market
          </Link>
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-black/10">
        <thead className="bg-stone-50 text-left text-sm font-medium text-gray-600">
          <tr>
            <th className="px-6 py-4">Question</th>
            <th className="px-6 py-4">Category</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Close date</th>
            <th className="px-6 py-4">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/10 text-sm text-gray-700">
          {questions.map((question) => (
            <tr key={question.id}>
              <td className="px-6 py-4 font-medium text-gray-950">
                {question.title}
              </td>
              <td className="px-6 py-4">{question.category.name}</td>
              <td className="px-6 py-4">
                <MarketStatusBadge status={question.status} />
              </td>
              <td className="px-6 py-4">{formatDate(question.closeAt)}</td>
              <td className="px-6 py-4">
                <Link
                  href={`/admin/questions/${question.id}`}
                  className="font-medium text-gray-900 hover:text-black"
                >
                  Manage
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
