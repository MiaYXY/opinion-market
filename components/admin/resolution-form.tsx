import { resolveMarketAction } from "@/app/admin/actions";

type ResolutionFormProps = {
  questionId: string;
  optionALabel: string;
  optionBLabel: string;
};

export function ResolutionForm({
  questionId,
  optionALabel,
  optionBLabel,
}: ResolutionFormProps) {
  const action = resolveMarketAction.bind(null, questionId);

  return (
    <form action={action} className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-950">Resolve market</h2>
      <p className="mt-2 text-sm text-gray-600">
        Choose the final outcome. This action cannot be undone in the MVP.
      </p>

      <div className="mt-5 grid gap-3">
        <label className="flex items-center gap-3 rounded-2xl border border-black/10 px-4 py-3">
          <input type="radio" name="resolvedOutcome" value="A" required />
          <span className="text-sm font-medium text-gray-800">{optionALabel}</span>
        </label>
        <label className="flex items-center gap-3 rounded-2xl border border-black/10 px-4 py-3">
          <input type="radio" name="resolvedOutcome" value="B" required />
          <span className="text-sm font-medium text-gray-800">{optionBLabel}</span>
        </label>
      </div>

      <button
        type="submit"
        className="mt-5 rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
      >
        Confirm resolution
      </button>
    </form>
  );
}

