import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import path from "node:path";
import {
  MarketType,
  PrismaClient,
  QuestionAuditAction,
  QuestionStatus,
  ReviewStatus,
  Role,
} from "../generated/prisma/client";
import { CATEGORY_CONFIG } from "../lib/config/categories";

loadEnv({ path: path.resolve(process.cwd(), ".env.local"), override: false });
loadEnv({ path: path.resolve(process.cwd(), ".env"), override: false });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the seed script.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Starting seed...");

  const admin = await prisma.user.upsert({
    where: { email: "admin@opinionmarket.local" },
    update: {
      name: "Opinion Market Admin",
      role: Role.ADMIN,
      emailVerified: new Date("2026-03-16T00:00:00.000Z"),
    },
    create: {
      email: "admin@opinionmarket.local",
      name: "Opinion Market Admin",
      role: Role.ADMIN,
      emailVerified: new Date("2026-03-16T00:00:00.000Z"),
      image: null,
    },
  });

  console.log(`Admin user ready: ${admin.email}`);

  const categoriesBySlug = new Map<string, { id: string; slug: string }>();

  for (const category of CATEGORY_CONFIG) {
    const savedCategory = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: category.isActive,
      },
      create: {
        slug: category.slug,
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: category.isActive,
      },
      select: {
        id: true,
        slug: true,
      },
    });

    categoriesBySlug.set(savedCategory.slug, savedCategory);
  }

  console.log(`Seeded ${categoriesBySlug.size} categories`);

  const questions = [
    {
      slug: "openai-gpt6-release",
      title: "Will OpenAI release GPT-6 before 2027?",
      description:
        "Resolution is based on a public OpenAI release or announcement of a model explicitly named GPT-6 before January 1, 2027.",
      categorySlug: "tech",
      closeAt: new Date("2026-12-31T23:59:59.000Z"),
      publishedAt: new Date("2026-03-16T00:00:00.000Z"),
      optionALabel: "Yes",
      optionBLabel: "No",
    },
    {
      slug: "bitcoin-150k",
      title: "Will Bitcoin exceed $150k before 2026?",
      description:
        "Resolution is based on Bitcoin trading above 150,000 USD on a widely referenced public market price feed before January 1, 2026.",
      categorySlug: "finance",
      closeAt: new Date("2025-12-31T23:59:59.000Z"),
      publishedAt: new Date("2026-03-16T00:00:00.000Z"),
      optionALabel: "Yes",
      optionBLabel: "No",
    },
  ];

  for (const question of questions) {
    const category = categoriesBySlug.get(question.categorySlug);

    if (!category) {
      throw new Error(`Missing category for slug: ${question.categorySlug}`);
    }

    const savedQuestion = await prisma.question.upsert({
      where: { slug: question.slug },
      update: {
        title: question.title,
        description: question.description,
        categoryId: category.id,
        status: QuestionStatus.PUBLISHED,
        reviewStatus: ReviewStatus.APPROVED,
        marketType: MarketType.BINARY,
        optionALabel: question.optionALabel,
        optionBLabel: question.optionBLabel,
        closeAt: question.closeAt,
        publishedAt: question.publishedAt,
        createdById: admin.id,
      },
      create: {
        slug: question.slug,
        title: question.title,
        description: question.description,
        categoryId: category.id,
        status: QuestionStatus.PUBLISHED,
        reviewStatus: ReviewStatus.APPROVED,
        marketType: MarketType.BINARY,
        optionALabel: question.optionALabel,
        optionBLabel: question.optionBLabel,
        closeAt: question.closeAt,
        publishedAt: question.publishedAt,
        createdById: admin.id,
      },
    });

    const existingAuditLogs = await prisma.questionAuditLog.count({
      where: {
        questionId: savedQuestion.id,
        actorUserId: admin.id,
      },
    });

    if (existingAuditLogs === 0) {
      await prisma.questionAuditLog.createMany({
        data: [
          {
            questionId: savedQuestion.id,
            actorUserId: admin.id,
            action: QuestionAuditAction.CREATED,
            metadata: { source: "seed" },
          },
          {
            questionId: savedQuestion.id,
            actorUserId: admin.id,
            action: QuestionAuditAction.PUBLISHED,
            metadata: { source: "seed" },
          },
        ],
      });
    }

    console.log(`Seeded market: ${savedQuestion.slug}`);
  }

  console.log("Seed completed");
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
