import { ReviewStatus } from "@/generated/prisma/client";
import { ApproveButton } from "@/components/admin/approve-button";
import { RejectButton } from "@/components/admin/reject-button";
import { ReviewStatusBadge } from "@/components/admin/review-status-badge";
import { EmptyState } from "@/components/ui/empty-state";

type ReviewRow = {
  id: string;
  title: string;
  description: string | null;
  optionALabel: string;
  optionBLabel: string;
  category: {
    name: string;
  };
  createdBy: {
    id: string;
    name: string | null;
    email: string | null;
  };
  createdAt: Date;
  closeAt: Date;
  reviewStatus: ReviewStatus;
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function ReviewQueueTable({ questions }: { questions: ReviewRow[] }) {
  if (questions.length === 0) {
    return (
      <EmptyState
        title="Review queue is empty"
        description="There are no user-submitted questions waiting for moderation."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-black/10">
        <thead className="bg-stone-50 text-left text-sm font-medium text-gray-600">
          <tr>
            <th className="px-6 py-4">Title</th>
            <th className="px-6 py-4">Description</th>
            <th className="px-6 py-4">Category</th>
            <th className="px-6 py-4">Submitted by</th>
            <th className="px-6 py-4">Created at</th>
            <th className="px-6 py-4">Close date</th>
            <th className="px-6 py-4">Options</th>
            <th className="px-6 py-4">Review status</th>
            <th className="px-6 py-4">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/10 text-sm text-gray-700">
          {questions.map((question) => (
            <tr key={question.id}>
              <td className="px-6 py-4 font-medium text-gray-950">
                {question.title}
              </td>
              <td className="px-6 py-4 text-gray-600">
                {question.description ?? "No description"}
              </td>
              <td className="px-6 py-4">{question.category.name}</td>
              <td className="px-6 py-4">
                {question.createdBy.email ??
                  question.createdBy.name ??
                  question.createdBy.id}
              </td>
              <td className="px-6 py-4">{formatDate(question.createdAt)}</td>
              <td className="px-6 py-4">{formatDate(question.closeAt)}</td>
              <td className="px-6 py-4">
                {question.optionALabel} / {question.optionBLabel}
              </td>
              <td className="px-6 py-4">
                <ReviewStatusBadge reviewStatus={question.reviewStatus} />
              </td>
              <td className="px-6 py-4">
                <div className="flex flex-wrap gap-2">
                  <ApproveButton questionId={question.id} />
                  <RejectButton questionId={question.id} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
