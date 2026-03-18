import {
  OutcomeOption,
  Prisma,
  QuestionStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { appLogger } from "@/lib/services/logger";

export class VoteServiceError extends Error {
  code: "UNAUTHORIZED" | "MARKET_NOT_FOUND" | "MARKET_CLOSED" | "INVALID_MARKET_STATUS" | "ALREADY_VOTED" | "INVALID_OPTION";
  status: number;

  constructor(
    code: VoteServiceError["code"],
    message: string,
    status: number,
  ) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export type VoteCounts = {
  questionId: string;
  optionAVotes: number;
  optionBVotes: number;
  totalVotes: number;
  optionAPercentage: number;
  optionBPercentage: number;
};

function buildVoteCounts(
  questionId: string,
  optionAVotes: number,
  optionBVotes: number,
): VoteCounts {
  const totalVotes = optionAVotes + optionBVotes;

  if (totalVotes === 0) {
    return {
      questionId,
      optionAVotes,
      optionBVotes,
      totalVotes,
      optionAPercentage: 50,
      optionBPercentage: 50,
    };
  }

  return {
    questionId,
    optionAVotes,
    optionBVotes,
    totalVotes,
    optionAPercentage: (optionAVotes / totalVotes) * 100,
    optionBPercentage: (optionBVotes / totalVotes) * 100,
  };
}

export async function getVoteCounts(questionId: string): Promise<VoteCounts> {
  const groupedVotes = await prisma.vote.groupBy({
    by: ["selectedOption"],
    where: {
      questionId,
    },
    _count: {
      _all: true,
    },
  });

  const optionAVotes =
    groupedVotes.find((item) => item.selectedOption === OutcomeOption.A)?._count
      ._all ?? 0;
  const optionBVotes =
    groupedVotes.find((item) => item.selectedOption === OutcomeOption.B)?._count
      ._all ?? 0;

  return buildVoteCounts(questionId, optionAVotes, optionBVotes);
}

type CreateVoteInput = {
  userId: string | null;
  questionId: string;
  selectedOption: string;
};

export async function createVote({
  userId,
  questionId,
  selectedOption,
}: CreateVoteInput): Promise<VoteCounts> {
  if (!userId) {
    throw new VoteServiceError(
      "UNAUTHORIZED",
      "You must be signed in to vote.",
      401,
    );
  }

  if (selectedOption !== OutcomeOption.A && selectedOption !== OutcomeOption.B) {
    throw new VoteServiceError(
      "INVALID_OPTION",
      "selectedOption must be A or B.",
      400,
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const question = await tx.question.findUnique({
        where: { id: questionId },
        select: {
          id: true,
          status: true,
          closeAt: true,
        },
      });

      if (!question) {
        throw new VoteServiceError(
          "MARKET_NOT_FOUND",
          "Market not found.",
          404,
        );
      }

      if (question.status !== QuestionStatus.PUBLISHED) {
        throw new VoteServiceError(
          question.status === QuestionStatus.CLOSED
            ? "MARKET_CLOSED"
            : "INVALID_MARKET_STATUS",
          question.status === QuestionStatus.DRAFT
            ? "Market is not available for voting."
            : "Market is closed for voting.",
          question.status === QuestionStatus.DRAFT ? 400 : 400,
        );
      }

      if (question.closeAt.getTime() <= Date.now()) {
        throw new VoteServiceError(
          "MARKET_CLOSED",
          "Market is closed for voting.",
          400,
        );
      }

      const existingVote = await tx.vote.findUnique({
        where: {
          userId_questionId: {
            userId,
            questionId,
          },
        },
        select: {
          id: true,
        },
      });

      if (existingVote) {
        throw new VoteServiceError(
          "ALREADY_VOTED",
          "You have already voted on this market.",
          409,
        );
      }

      await tx.vote.create({
        data: {
          userId,
          questionId,
          selectedOption,
        },
      });

      const groupedVotes = await tx.vote.groupBy({
        by: ["selectedOption"],
        where: {
          questionId,
        },
        _count: {
          _all: true,
        },
      });

      const optionAVotes =
        groupedVotes.find((item) => item.selectedOption === OutcomeOption.A)
          ?._count._all ?? 0;
      const optionBVotes =
        groupedVotes.find((item) => item.selectedOption === OutcomeOption.B)
          ?._count._all ?? 0;

      appLogger.info("vote_created", {
        userId,
        questionId,
        selectedOption,
        optionAVotes,
        optionBVotes,
      });

      return buildVoteCounts(questionId, optionAVotes, optionBVotes);
    });
  } catch (error) {
    if (error instanceof VoteServiceError) {
      throw error;
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new VoteServiceError(
        "ALREADY_VOTED",
        "You have already voted on this market.",
        409,
      );
    }

    appLogger.error("vote_service_failed", {
      userId,
      questionId,
      message: error instanceof Error ? error.message : "Unknown vote service error",
    });

    throw error;
  }
}
