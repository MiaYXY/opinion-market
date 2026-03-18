import { approveSubmittedMarketAction } from "@/app/admin/actions";

export function ApproveButton({ questionId }: { questionId: string }) {
  return (
    <form action={approveSubmittedMarketAction}>
      <input type="hidden" name="id" value={questionId} />
      <button
        type="submit"
        className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
      >
        Approve
      </button>
    </form>
  );
}

