import Link from "next/link";
import { QuestionStatus, ReviewStatus } from "@/generated/prisma/client";
import {
  closeMarketAction,
  publishMarketAction,
} from "@/app/admin/actions";

export function QuestionActions({
  id,
  status,
  reviewStatus,
}: {
  id: string;
  status: QuestionStatus;
  reviewStatus: ReviewStatus;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      {status === QuestionStatus.DRAFT && reviewStatus === ReviewStatus.APPROVED ? (
        <form action={publishMarketAction}>
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            className="rounded-full bg-gray-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            Publish
          </button>
        </form>
      ) : null}

      {status === QuestionStatus.PUBLISHED ? (
        <form action={closeMarketAction}>
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            className="rounded-full bg-amber-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-400"
          >
            Close market
          </button>
        </form>
      ) : null}

      {status === QuestionStatus.CLOSED ? (
        <Link
          href={`/admin/questions/${id}/resolve`}
          className="rounded-full bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-500"
        >
          Resolve market
        </Link>
      ) : null}
    </div>
  );
}
