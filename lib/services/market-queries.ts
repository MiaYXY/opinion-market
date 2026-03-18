import {
  OutcomeOption,
  Prisma,
  QuestionStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

const PUBLIC_STATUSES = [
  QuestionStatus.PUBLISHED,
  QuestionStatus.CLOSED,
] as const;

export type MarketListItem = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: {
    name: string;
    slug: string;
  };
  status: QuestionStatus;
  optionALabel: string;
  optionBLabel: string;
  closeAt: Date;
  totalVotes: number;
  optionAVotes: number;
  optionBVotes: number;
  optionAPercentage: number;
  optionBPercentage: number;
};

export type MarketDetail = MarketListItem & {
  resolvedOutcome: OutcomeOption | null;
  resolveAt: Date | null;
  questionId: string;
};

type PublicQuestionPayload = Prisma.QuestionGetPayload<{
  include: {
    category: {
      select: {
        name: true;
        slug: true;
      };
    };
    votes: {
      select: {
        selectedOption: true;
      };
    };
  };
}>;

function toPercentages(optionAVotes: number, optionBVotes: number) {
  const totalVotes = optionAVotes + optionBVotes;

  if (totalVotes === 0) {
    return {
      totalVotes,
      optionAPercentage: 50,
      optionBPercentage: 50,
    };
  }

  return {
    totalVotes,
    optionAPercentage: (optionAVotes / totalVotes) * 100,
    optionBPercentage: (optionBVotes / totalVotes) * 100,
  };
}

function mapQuestionWithVotes(question: PublicQuestionPayload): MarketListItem {
  const optionAVotes = question.votes.filter(
    (vote) => vote.selectedOption === OutcomeOption.A,
  ).length;
  const optionBVotes = question.votes.filter(
    (vote) => vote.selectedOption === OutcomeOption.B,
  ).length;
  const { totalVotes, optionAPercentage, optionBPercentage } = toPercentages(
    optionAVotes,
    optionBVotes,
  );

  return {
    id: question.id,
    slug: question.slug,
    title: question.title,
    description: question.description,
    category: {
      name: question.category.name,
      slug: question.category.slug,
    },
    status: question.status,
    optionALabel: question.optionALabel,
    optionBLabel: question.optionBLabel,
    closeAt: question.closeAt,
    totalVotes,
    optionAVotes,
    optionBVotes,
    optionAPercentage,
    optionBPercentage,
  };
}

export async function getCategories() {
  return prisma.category.findMany({
    where: {
      isActive: true,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
    },
  });
}

export async function getPublicMarkets() {
  const questions = await prisma.question.findMany({
    where: {
      status: {
        in: [...PUBLIC_STATUSES],
      },
    },
    include: {
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
      votes: {
        select: {
          selectedOption: true,
        },
      },
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });

  return questions.map(mapQuestionWithVotes);
}

export async function getMarketsByCategory(categorySlug: string) {
  const [category, questions] = await Promise.all([
    prisma.category.findFirst({
      where: {
        slug: categorySlug,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
      },
    }),
    prisma.question.findMany({
      where: {
        status: {
          in: [...PUBLIC_STATUSES],
        },
        category: {
          slug: categorySlug,
          isActive: true,
        },
      },
      include: {
        category: {
          select: {
            name: true,
            slug: true,
          },
        },
        votes: {
          select: {
            selectedOption: true,
          },
        },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  return {
    category,
    markets: questions.map(mapQuestionWithVotes),
  };
}

export async function getMarketBySlug(slug: string): Promise<MarketDetail | null> {
  const question = await prisma.question.findUnique({
    where: { slug },
    include: {
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
      votes: {
        select: {
          selectedOption: true,
        },
      },
    },
  });

  if (!question || !PUBLIC_STATUSES.includes(question.status as (typeof PUBLIC_STATUSES)[number])) {
    return null;
  }

  const market = mapQuestionWithVotes(question);

  return {
    ...market,
    questionId: question.id,
    resolvedOutcome: question.resolvedOutcome,
    resolveAt: question.resolveAt,
  };
}

export async function getUserVoteForQuestion(
  questionId: string,
  userId: string | null,
) {
  if (!userId) {
    return null;
  }

  const vote = await prisma.vote.findUnique({
    where: {
      userId_questionId: {
        userId,
        questionId,
      },
    },
    select: {
      selectedOption: true,
    },
  });

  return vote?.selectedOption ?? null;
}
