import {
  MarketType,
  OutcomeOption,
  Prisma,
  QuestionAuditAction,
  QuestionStatus,
  ReviewStatus,
  Role,
} from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { appLogger } from "@/lib/services/logger";
import { redirect } from "next/navigation";

export class AdminServiceError extends Error {
  constructor(message: string) {
    super(message);
  }
}

type EnumRow = {
  enumlabel: string;
};

const QUESTION_STATUS_VALUES = new Set<QuestionStatus>(
  Object.values(QuestionStatus),
);
const REVIEW_STATUS_VALUES = new Set<ReviewStatus>(Object.values(ReviewStatus));

function isQuestionStatusValue(value: string): value is QuestionStatus {
  return QUESTION_STATUS_VALUES.has(value as QuestionStatus);
}

function isReviewStatusValue(value: string): value is ReviewStatus {
  return REVIEW_STATUS_VALUES.has(value as ReviewStatus);
}

export type MarketFormValues = {
  title: string;
  description: string;
  categoryId: string;
  closeAt: string;
  optionALabel: string;
  optionBLabel: string;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeMarketInput(values: MarketFormValues) {
  const title = values.title.trim();
  const description = values.description.trim();
  const categoryId = values.categoryId.trim();
  const optionALabel = values.optionALabel.trim() || "Yes";
  const optionBLabel = values.optionBLabel.trim() || "No";
  const closeAtDate = new Date(values.closeAt);

  if (!title) {
    throw new AdminServiceError("Title is required.");
  }

  if (!categoryId) {
    throw new AdminServiceError("Category is required.");
  }

  if (Number.isNaN(closeAtDate.getTime())) {
    throw new AdminServiceError("Close date must be valid.");
  }

  return {
    title,
    description: description || null,
    categoryId,
    optionALabel,
    optionBLabel,
    closeAt: closeAtDate,
  };
}

async function getAdminUserOrRedirect() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/signin");
  }

  if (user.role !== Role.ADMIN) {
    redirect("/");
  }

  return user;
}

async function ensureCategoryExists(categoryId: string) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new AdminServiceError("Selected category does not exist.");
  }
}

export async function requireAdminUser() {
  return getAdminUserOrRedirect();
}

export async function getAdminCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });
}

export async function getAdminQuestionList() {
  return prisma.question.findMany({
    include: {
      category: {
        select: {
          name: true,
        },
      },
      _count: {
        select: {
          votes: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });
}

export async function getPendingReviewQuestions() {
  return prisma.question.findMany({
    where: {
      status: QuestionStatus.DRAFT,
      reviewStatus: ReviewStatus.PENDING,
    },
    include: {
      category: {
        select: {
          name: true,
        },
      },
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: [{ createdAt: "asc" }],
  });
}

export async function getAdminUsersOverview() {
  return prisma.user.findMany({
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      username: true,
      email: true,
      createdAt: true,
      _count: {
        select: {
          createdQuestions: true,
          votes: true,
        },
      },
    },
  });
}

export async function getAdminMarketsOverview() {
  return prisma.question.findMany({
    include: {
      category: {
        select: {
          name: true,
        },
      },
      _count: {
        select: {
          votes: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });
}

export async function getAdminQuestionById(id: string) {
  return prisma.question.findUnique({
    where: { id },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

async function createAuditLog(
  tx: Prisma.TransactionClient,
  questionId: string,
  actorUserId: string,
  action: QuestionAuditAction,
  metadata?: Prisma.InputJsonValue,
) {
  await tx.questionAuditLog.create({
    data: {
      questionId,
      actorUserId,
      action,
      metadata,
    },
  });
}

async function assertStatusEnumSupported(
  tx: Prisma.TransactionClient,
  targetStatus: QuestionStatus,
) {
  const supportedStatuses = await tx.$queryRaw<EnumRow[]>(
    Prisma.sql`
      SELECT enumlabel
      FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'QuestionStatus'
    `,
  );

  const databaseStatuses = new Set(
    supportedStatuses
      .map((row) => row.enumlabel)
      .filter(isQuestionStatusValue),
  );

  if (!databaseStatuses.has(targetStatus)) {
    throw new AdminServiceError(
      `QuestionStatus "${targetStatus}" is not available in the database. Run Prisma migrations to sync the schema and try again.`,
    );
  }
}

async function assertReviewStatusEnumSupported(
  tx: Prisma.TransactionClient,
  targetStatus: ReviewStatus,
) {
  const supportedStatuses = await tx.$queryRaw<EnumRow[]>(
    Prisma.sql`
      SELECT enumlabel
      FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'ReviewStatus'
    `,
  );

  const databaseStatuses = new Set(
    supportedStatuses
      .map((row) => row.enumlabel)
      .filter(isReviewStatusValue),
  );

  if (!databaseStatuses.has(targetStatus)) {
    throw new AdminServiceError(
      `ReviewStatus "${targetStatus}" is not available in the database. Run Prisma migrations to sync the schema and try again.`,
    );
  }
}

async function updateQuestionState(
  tx: Prisma.TransactionClient,
  id: string,
  params: {
    status?: QuestionStatus;
    reviewStatus?: ReviewStatus;
    data?: Omit<Prisma.QuestionUpdateInput, "status" | "reviewStatus">;
  },
) {
  if (params.status) {
    await assertStatusEnumSupported(tx, params.status);
  }

  if (params.reviewStatus) {
    await assertReviewStatusEnumSupported(tx, params.reviewStatus);
  }

  return tx.question.update({
    where: { id },
    data: {
      ...(params.data ?? {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.reviewStatus ? { reviewStatus: params.reviewStatus } : {}),
    },
  });
}

async function makeUniqueSlug(baseTitle: string, existingId?: string) {
  const baseSlug = slugify(baseTitle) || "market";
  let slug = baseSlug;
  let suffix = 1;

  while (true) {
    const existingQuestion = await prisma.question.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!existingQuestion || existingQuestion.id === existingId) {
      return slug;
    }

    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }
}

export async function createMarket(values: MarketFormValues) {
  const admin = await getAdminUserOrRedirect();
  const normalized = normalizeMarketInput(values);
  await ensureCategoryExists(normalized.categoryId);
  const slug = await makeUniqueSlug(normalized.title);

  return prisma.$transaction(async (tx) => {
    const question = await tx.question.create({
      data: {
        slug,
        title: normalized.title,
        description: normalized.description,
        categoryId: normalized.categoryId,
        closeAt: normalized.closeAt,
        optionALabel: normalized.optionALabel,
        optionBLabel: normalized.optionBLabel,
        marketType: MarketType.BINARY,
        status: QuestionStatus.DRAFT,
        reviewStatus: ReviewStatus.APPROVED,
        createdById: admin.id,
      },
    });

    await createAuditLog(tx, question.id, admin.id, QuestionAuditAction.CREATED, {
      source: "admin-panel",
      reviewStatus: ReviewStatus.APPROVED,
      status: QuestionStatus.DRAFT,
    });

    appLogger.info("admin_market_created", {
      actorUserId: admin.id,
      questionId: question.id,
      status: question.status,
      reviewStatus: question.reviewStatus,
    });

    return question;
  });
}

export async function submitMarketForReview(values: MarketFormValues) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/signin");
  }

  const normalized = normalizeMarketInput(values);
  await ensureCategoryExists(normalized.categoryId);
  const slug = await makeUniqueSlug(normalized.title);

  return prisma.$transaction(async (tx) => {
    const question = await tx.question.create({
      data: {
        slug,
        title: normalized.title,
        description: normalized.description,
        categoryId: normalized.categoryId,
        closeAt: normalized.closeAt,
        optionALabel: normalized.optionALabel,
        optionBLabel: normalized.optionBLabel,
        marketType: MarketType.BINARY,
        status: QuestionStatus.DRAFT,
        reviewStatus: ReviewStatus.PENDING,
        createdById: user.id,
      },
    });

    await createAuditLog(tx, question.id, user.id, QuestionAuditAction.CREATED, {
      source: "user-submit",
      reviewStatus: ReviewStatus.PENDING,
      status: QuestionStatus.DRAFT,
    });

    appLogger.info("user_market_submitted", {
      actorUserId: user.id,
      questionId: question.id,
      status: question.status,
      reviewStatus: question.reviewStatus,
    });

    return question;
  });
}

export async function updateMarket(id: string, values: MarketFormValues) {
  const admin = await getAdminUserOrRedirect();
  const normalized = normalizeMarketInput(values);
  await ensureCategoryExists(normalized.categoryId);

  const current = await prisma.question.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      status: true,
      resolvedOutcome: true,
    },
  });

  if (!current) {
    throw new AdminServiceError("Market not found.");
  }

  if (current.status === QuestionStatus.CLOSED && current.resolvedOutcome) {
    throw new AdminServiceError("Resolved markets cannot be edited.");
  }

  const slug =
    current.title === normalized.title
      ? await makeUniqueSlug(current.title, current.id)
      : await makeUniqueSlug(normalized.title, current.id);

  return prisma.$transaction(async (tx) => {
    const question = await tx.question.update({
      where: { id },
      data: {
        slug,
        title: normalized.title,
        description: normalized.description,
        categoryId: normalized.categoryId,
        closeAt: normalized.closeAt,
        optionALabel: normalized.optionALabel,
        optionBLabel: normalized.optionBLabel,
      },
    });

    await createAuditLog(tx, id, admin.id, QuestionAuditAction.UPDATED, {
      source: "admin-panel",
    });

    appLogger.info("admin_market_updated", {
      actorUserId: admin.id,
      questionId: id,
    });

    return question;
  });
}

export async function publishMarket(id: string) {
  const admin = await getAdminUserOrRedirect();
  const question = await prisma.question.findUnique({
    where: { id },
    select: { id: true, status: true, reviewStatus: true },
  });

  if (!question) {
    throw new AdminServiceError("Market not found.");
  }

  if (question.status !== QuestionStatus.DRAFT) {
    throw new AdminServiceError("Only draft markets can be published.");
  }

  if (question.reviewStatus !== ReviewStatus.APPROVED) {
    throw new AdminServiceError("Only approved submissions can be published.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await updateQuestionState(tx, id, {
      status: QuestionStatus.PUBLISHED,
      data: {
        publishedAt: new Date(),
      },
    });

    await createAuditLog(tx, id, admin.id, QuestionAuditAction.PUBLISHED, {
      source: "admin-panel",
      reviewStatus: question.reviewStatus,
      previousStatus: question.status,
      nextStatus: QuestionStatus.PUBLISHED,
    });

    appLogger.info("admin_market_published", {
      actorUserId: admin.id,
      questionId: id,
    });

    return updated;
  });
}

export async function approveSubmittedMarket(id: string) {
  const admin = await getAdminUserOrRedirect();
  const question = await prisma.question.findUnique({
    where: { id },
    select: { id: true, status: true, reviewStatus: true },
  });

  if (!question) {
    throw new AdminServiceError("Market not found.");
  }

  if (question.reviewStatus !== ReviewStatus.PENDING) {
    throw new AdminServiceError("Only pending submissions can be approved.");
  }

  if (question.status !== QuestionStatus.DRAFT) {
    throw new AdminServiceError("Only draft submissions can be approved.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await updateQuestionState(tx, id, {
      reviewStatus: ReviewStatus.APPROVED,
      status: QuestionStatus.PUBLISHED,
      data: {
        publishedAt: new Date(),
      },
    });

    await createAuditLog(tx, id, admin.id, QuestionAuditAction.PUBLISHED, {
      source: "admin-review",
      previousReviewStatus: ReviewStatus.PENDING,
      nextReviewStatus: ReviewStatus.APPROVED,
      previousStatus: QuestionStatus.DRAFT,
      nextStatus: QuestionStatus.PUBLISHED,
    });

    appLogger.info("admin_market_approved", {
      actorUserId: admin.id,
      questionId: id,
    });

    return updated;
  });
}

export async function rejectSubmittedMarket(id: string) {
  const admin = await getAdminUserOrRedirect();
  const question = await prisma.question.findUnique({
    where: { id },
    select: { id: true, status: true, reviewStatus: true },
  });

  if (!question) {
    throw new AdminServiceError("Market not found.");
  }

  if (question.reviewStatus !== ReviewStatus.PENDING) {
    throw new AdminServiceError("Only pending submissions can be rejected.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await updateQuestionState(tx, id, {
      reviewStatus: ReviewStatus.REJECTED,
    });

    await createAuditLog(tx, id, admin.id, QuestionAuditAction.UPDATED, {
      source: "admin-review",
      previousReviewStatus: ReviewStatus.PENDING,
      nextReviewStatus: ReviewStatus.REJECTED,
      status: question.status,
    });

    appLogger.info("admin_market_rejected", {
      actorUserId: admin.id,
      questionId: id,
    });

    return updated;
  });
}

export async function closeMarket(id: string) {
  const admin = await getAdminUserOrRedirect();
  const question = await prisma.question.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!question) {
    throw new AdminServiceError("Market not found.");
  }

  if (question.status !== QuestionStatus.PUBLISHED) {
    throw new AdminServiceError("Only published markets can be closed.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await updateQuestionState(tx, id, {
      status: QuestionStatus.CLOSED,
    });

    await createAuditLog(tx, id, admin.id, QuestionAuditAction.CLOSED, {
      source: "admin-panel",
      previousStatus: QuestionStatus.PUBLISHED,
      nextStatus: QuestionStatus.CLOSED,
    });

    appLogger.info("admin_market_closed", {
      actorUserId: admin.id,
      questionId: id,
    });

    return updated;
  });
}

export async function resolveMarket(id: string, resolvedOutcome: string) {
  const admin = await getAdminUserOrRedirect();
  const question = await prisma.question.findUnique({
    where: { id },
    select: { id: true, status: true, resolvedOutcome: true },
  });

  if (!question) {
    throw new AdminServiceError("Market not found.");
  }

  if (question.status !== QuestionStatus.CLOSED) {
    throw new AdminServiceError("Only closed markets can be resolved.");
  }

  if (question.resolvedOutcome) {
    throw new AdminServiceError("This market has already been resolved.");
  }

  if (resolvedOutcome !== OutcomeOption.A && resolvedOutcome !== OutcomeOption.B) {
    throw new AdminServiceError("Resolved outcome must be A or B.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await updateQuestionState(tx, id, {
      data: {
        resolvedOutcome,
        resolveAt: new Date(),
      },
    });

    await createAuditLog(tx, id, admin.id, QuestionAuditAction.RESOLVED, {
      source: "admin-panel",
      resolvedOutcome,
      status: QuestionStatus.CLOSED,
    });

    appLogger.info("admin_market_resolved", {
      actorUserId: admin.id,
      questionId: id,
      resolvedOutcome,
    });

    return updated;
  });
}
