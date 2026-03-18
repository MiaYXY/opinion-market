import { MarketStatusBadge } from "@/components/market/market-status-badge";
import { QuestionStatus } from "@/generated/prisma/client";

type QuestionHeaderProps = {
  title: string;
  categoryName: string;
  status: QuestionStatus;
};

export function QuestionHeader({
  title,
  categoryName,
  status,
}: QuestionHeaderProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium uppercase tracking-[0.22em] text-gray-500">
          {categoryName}
        </p>
        <MarketStatusBadge status={status} />
      </div>
      <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-gray-950">
        {title}
      </h1>
    </div>
  );
}

