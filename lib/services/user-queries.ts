import { redirect } from "next/navigation";
import { OutcomeOption } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function requireAuthenticatedUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/signin");
  }

  return user;
}

export async function requireOnboardedUser() {
  const user = await requireAuthenticatedUser();

  if (!user.username) {
    redirect("/onboarding");
  }

  return user;
}

export async function getUserDashboardSummary(userId: string) {
  const [voteCount, recentVotes] = await Promise.all([
    prisma.vote.count({
      where: { userId },
    }),
    prisma.vote.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        question: {
          select: {
            title: true,
            optionALabel: true,
            optionBLabel: true,
          },
        },
      },
    }),
  ]);

  return {
    voteCount,
    recentVotes: recentVotes.map((vote) => ({
      id: vote.id,
      questionTitle: vote.question.title,
      selectedOptionLabel:
        vote.selectedOption === OutcomeOption.A
          ? vote.question.optionALabel
          : vote.question.optionBLabel,
      createdAt: vote.createdAt,
    })),
  };
}

export async function getUserVoteHistory(userId: string) {
  const votes = await prisma.vote.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      question: {
        select: {
          title: true,
          optionALabel: true,
          optionBLabel: true,
        },
      },
    },
  });

  return votes.map((vote) => ({
    id: vote.id,
    questionTitle: vote.question.title,
    selectedOptionLabel:
      vote.selectedOption === OutcomeOption.A
        ? vote.question.optionALabel
        : vote.question.optionBLabel,
    votedAt: vote.createdAt,
  }));
}
