import { rejectSubmittedMarketAction } from "@/app/admin/actions";

export function RejectButton({ questionId }: { questionId: string }) {
  return (
    <form action={rejectSubmittedMarketAction}>
      <input type="hidden" name="id" value={questionId} />
      <button
        type="submit"
        className="rounded-full bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-500"
      >
        Reject
      </button>
    </form>
  );
}

