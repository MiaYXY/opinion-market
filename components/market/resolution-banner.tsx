import { OutcomeOption, QuestionStatus } from "@/generated/prisma/client";

type ResolutionBannerProps = {
  status: QuestionStatus;
  resolvedOutcome: OutcomeOption | null;
  optionALabel: string;
  optionBLabel: string;
};

export function ResolutionBanner({
  status,
  resolvedOutcome,
  optionALabel,
  optionBLabel,
}: ResolutionBannerProps) {
  if (status !== QuestionStatus.CLOSED || !resolvedOutcome) {
    return null;
  }

  const outcomeLabel = resolvedOutcome === OutcomeOption.A ? optionALabel : optionBLabel;

  return (
    <div className="rounded-3xl border border-sky-200 bg-sky-50 p-5 text-sky-950">
      <p className="text-sm font-medium uppercase tracking-[0.22em] text-sky-700">
        Resolution
      </p>
      <p className="mt-2 text-lg font-semibold">
        Final outcome: {outcomeLabel}
      </p>
    </div>
  );
}
