CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "Question"
ADD COLUMN "reviewStatus" "ReviewStatus";

UPDATE "Question"
SET "reviewStatus" = CASE
  WHEN "status"::text = 'PENDING_REVIEW' THEN 'PENDING'::"ReviewStatus"
  WHEN "status"::text = 'REJECTED' THEN 'REJECTED'::"ReviewStatus"
  WHEN "status"::text = 'ARCHIVED' THEN 'REJECTED'::"ReviewStatus"
  ELSE 'APPROVED'::"ReviewStatus"
END;

UPDATE "Question"
SET "publishedAt" = COALESCE("publishedAt", NOW())
WHERE "status"::text = 'APPROVED';

ALTER TABLE "Question"
ALTER COLUMN "reviewStatus" SET NOT NULL,
ALTER COLUMN "reviewStatus" SET DEFAULT 'PENDING';

ALTER TABLE "Question"
ALTER COLUMN "status" DROP DEFAULT;

ALTER TYPE "QuestionStatus" RENAME TO "QuestionStatus_old";

CREATE TYPE "QuestionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');

ALTER TABLE "Question"
ALTER COLUMN "status" TYPE "QuestionStatus"
USING (
  CASE
    WHEN "status"::text = 'PUBLISHED' THEN 'PUBLISHED'::"QuestionStatus"
    WHEN "status"::text = 'APPROVED' THEN 'PUBLISHED'::"QuestionStatus"
    WHEN "status"::text = 'CLOSED' THEN 'CLOSED'::"QuestionStatus"
    WHEN "status"::text = 'RESOLVED' THEN 'CLOSED'::"QuestionStatus"
    ELSE 'DRAFT'::"QuestionStatus"
  END
);

DROP TYPE "QuestionStatus_old";

ALTER TABLE "Question"
ALTER COLUMN "status" SET DEFAULT 'DRAFT';

CREATE INDEX "Question_reviewStatus_idx" ON "Question"("reviewStatus");
