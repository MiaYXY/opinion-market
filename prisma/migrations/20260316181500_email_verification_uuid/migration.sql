-- AlterTable
ALTER TABLE "EmailVerificationCode"
ALTER COLUMN "id" SET DEFAULT gen_random_uuid()::text;
