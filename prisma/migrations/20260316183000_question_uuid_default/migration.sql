-- AlterTable
ALTER TABLE "Question"
ALTER COLUMN "id" SET DEFAULT gen_random_uuid()::text;
