type VoteOption = "A" | "B";

type VoteButtonGroupProps = {
  optionALabel: string;
  optionBLabel: string;
  disabled: boolean;
  isPending: boolean;
  onVote: (selectedOption: VoteOption) => void;
};

export function VoteButtonGroup({
  optionALabel,
  optionBLabel,
  disabled,
  isPending,
  onVote,
}: VoteButtonGroupProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onVote("A")}
        className={`rounded-2xl px-4 py-4 text-base font-semibold text-white transition ${
          disabled
            ? "bg-emerald-400 opacity-60"
            : "bg-emerald-500 hover:bg-emerald-400"
        }`}
      >
        {isPending ? "Submitting..." : optionALabel}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onVote("B")}
        className={`rounded-2xl px-4 py-4 text-base font-semibold text-white transition ${
          disabled
            ? "bg-rose-400 opacity-60"
            : "bg-rose-500 hover:bg-rose-400"
        }`}
      >
        {isPending ? "Submitting..." : optionBLabel}
      </button>
    </div>
  );
}
