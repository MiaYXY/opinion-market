import { VoteButtonGroup } from "@/components/market/vote-button-group";

type VoteOption = "A" | "B";
type MarketStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "CLOSED";

type VotePanelProps = {
  optionALabel: string;
  optionBLabel: string;
  disabled: boolean;
  isPending: boolean;
  errorMessage: string | null;
  viewerVote: VoteOption | null;
  status: MarketStatus;
  closeAt: string;
  onVote: (selectedOption: VoteOption) => void;
};

function getVoteMessage(
  status: MarketStatus,
  closeAt: string,
  viewerVote: VoteOption | null,
) {
  if (viewerVote) {
    return "Your vote has been recorded. Votes cannot be changed after submission.";
  }

  if (status !== "PUBLISHED") {
    return "Voting is unavailable because this market is no longer open.";
  }

  if (new Date(closeAt).getTime() <= Date.now()) {
    return "Voting is unavailable because this market has passed its close time.";
  }

  return "Choose one side to cast your vote. You must be signed in, and each user can vote once per market.";
}

export function VotePanel({
  optionALabel,
  optionBLabel,
  disabled,
  isPending,
  errorMessage,
  viewerVote,
  status,
  closeAt,
  onVote,
}: VotePanelProps) {
  return (
    <aside className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-950">Vote</h2>
      <p className="mt-3 text-sm leading-6 text-gray-600">
        {getVoteMessage(status, closeAt, viewerVote)}
      </p>

      {errorMessage ? (
        <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </p>
      ) : null}

      <div className="mt-5">
        <VoteButtonGroup
          optionALabel={optionALabel}
          optionBLabel={optionBLabel}
          disabled={disabled}
          isPending={isPending}
          onVote={onVote}
        />
      </div>
    </aside>
  );
}
