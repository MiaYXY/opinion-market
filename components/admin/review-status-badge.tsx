import { ReviewStatus } from "@/generated/prisma/client";

const badgeStyles: Record<ReviewStatus, string> = {
  PENDING: "bg-violet-100 text-violet-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
};

const statusLabels: Record<ReviewStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function ReviewStatusBadge({
  reviewStatus,
}: {
  reviewStatus: ReviewStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${badgeStyles[reviewStatus]}`}
    >
      {statusLabels[reviewStatus]}
    </span>
  );
}
