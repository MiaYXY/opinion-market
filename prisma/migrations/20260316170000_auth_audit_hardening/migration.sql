-- CreateEnum
CREATE TYPE "AuthAuditEvent" AS ENUM (
  'LOGIN_ATTEMPT',
  'LOGIN_SUCCESS',
  'LOGIN_FAILURE',
  'OTP_SENT',
  'OTP_VERIFICATION_FAILED'
);

-- CreateTable
CREATE TABLE "AuthAuditLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "event" "AuthAuditEvent" NOT NULL,
  "provider" TEXT NOT NULL,
  "identifier" TEXT,
  "success" BOOLEAN NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AuthAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuthAuditLog_userId_idx" ON "AuthAuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuthAuditLog_provider_idx" ON "AuthAuditLog"("provider");

-- CreateIndex
CREATE INDEX "AuthAuditLog_event_idx" ON "AuthAuditLog"("event");

-- CreateIndex
CREATE INDEX "AuthAuditLog_createdAt_idx" ON "AuthAuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "AuthAuditLog"
ADD CONSTRAINT "AuthAuditLog_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
