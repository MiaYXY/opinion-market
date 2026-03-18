"use client";

import { startTransition, useOptimistic, useState } from "react";
import { useRouter } from "next/navigation";
import { OutcomeSplitBar } from "@/components/market/outcome-split-bar";
import { VotePanel } from "@/components/market/vote-panel";

type VoteOption = "A" | "B";
type MarketStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "CLOSED";

type MarketDetailClientProps = {
  questionId: string;
  status: MarketStatus;
  closeAt: string;
  optionALabel: string;
  optionBLabel: string;
  optionAVotes: number;
  optionBVotes: number;
  totalVotes: number;
  optionAPercentage: number;
  optionBPercentage: number;
  viewerVote: VoteOption | null;
};

type OptimisticState = {
  optionAVotes: number;
  optionBVotes: number;
  totalVotes: number;
  optionAPercentage: number;
  optionBPercentage: number;
  viewerVote: VoteOption | null;
};

type VoteApiSuccess = {
  success: true;
  counts: {
    optionAVotes: number;
    optionBVotes: number;
    totalVotes: number;
    optionAPercentage: number;
    optionBPercentage: number;
  };
};

type VoteApiError = {
  error: {
    code: string;
    message: string;
  };
};

function canVote(status: MarketStatus, closeAt: string, viewerVote: VoteOption | null) {
  return (
    status === "PUBLISHED" &&
    new Date(closeAt).getTime() > Date.now() &&
    viewerVote === null
  );
}

export function MarketDetailClient({
  questionId,
  status,
  closeAt,
  optionALabel,
  optionBLabel,
  optionAVotes,
  optionBVotes,
  totalVotes,
  optionAPercentage,
  optionBPercentage,
  viewerVote,
}: MarketDetailClientProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const [optimisticState, applyOptimisticVote] = useOptimistic<
    OptimisticState,
    VoteOption
  >(
    {
      optionAVotes,
      optionBVotes,
      totalVotes,
      optionAPercentage,
      optionBPercentage,
      viewerVote,
    },
    (state, selectedOption) => {
      const nextOptionAVotes =
        state.optionAVotes + (selectedOption === "A" ? 1 : 0);
      const nextOptionBVotes =
        state.optionBVotes + (selectedOption === "B" ? 1 : 0);
      const nextTotalVotes = nextOptionAVotes + nextOptionBVotes;

      return {
        optionAVotes: nextOptionAVotes,
        optionBVotes: nextOptionBVotes,
        totalVotes: nextTotalVotes,
        optionAPercentage: (nextOptionAVotes / nextTotalVotes) * 100,
        optionBPercentage: (nextOptionBVotes / nextTotalVotes) * 100,
        viewerVote: selectedOption,
      };
    },
  );

  const votingAllowed = canVote(status, closeAt, optimisticState.viewerVote);

  async function submitVote(selectedOption: VoteOption) {
    if (!votingAllowed || isPending) {
      return;
    }

    setErrorMessage(null);
    setIsPending(true);

    startTransition(() => {
      applyOptimisticVote(selectedOption);
    });

    try {
      const response = await fetch("/api/votes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          questionId,
          selectedOption,
        }),
      });

      const data = (await response.json()) as VoteApiSuccess | VoteApiError;

      if (!response.ok || "error" in data) {
        setErrorMessage(
          "error" in data ? data.error.message : "Unable to submit vote.",
        );
        router.refresh();
        return;
      }

      router.refresh();
    } catch {
      setErrorMessage("Unable to submit vote.");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <OutcomeSplitBar
        optionALabel={optionALabel}
        optionBLabel={optionBLabel}
        optionAPercentage={optimisticState.optionAPercentage}
        optionBPercentage={optimisticState.optionBPercentage}
        optionAVotes={optimisticState.optionAVotes}
        optionBVotes={optimisticState.optionBVotes}
        totalVotes={optimisticState.totalVotes}
      />

      <VotePanel
        optionALabel={optionALabel}
        optionBLabel={optionBLabel}
        onVote={submitVote}
        disabled={!votingAllowed || isPending}
        errorMessage={errorMessage}
        isPending={isPending}
        viewerVote={optimisticState.viewerVote}
        status={status}
        closeAt={closeAt}
      />
    </div>
  );
}
