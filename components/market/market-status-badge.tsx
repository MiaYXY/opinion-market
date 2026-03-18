import { QuestionStatus } from "@/generated/prisma/client";

const badgeStyles: Record<QuestionStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  CLOSED: "bg-amber-100 text-amber-800",
};

const statusLabels: Record<QuestionStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
};

export function MarketStatusBadge({ status }: { status: QuestionStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${badgeStyles[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}
