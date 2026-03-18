import { AuthAuditEvent, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { appLogger } from "@/lib/services/logger";

type AuthAuditInput = {
  userId?: string | null;
  event: AuthAuditEvent;
  provider: string;
  identifier?: string | null;
  success: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Prisma.InputJsonValue | null;
};

export async function createAuthAuditLog(input: AuthAuditInput) {
  try {
    await prisma.authAuditLog.create({
      data: {
        userId: input.userId ?? null,
        event: input.event,
        provider: input.provider,
        identifier: input.identifier ?? null,
        success: input.success,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        metadata: input.metadata ?? undefined,
      },
    });
  } catch (error) {
    appLogger.error("auth_audit_log_failed", {
      event: input.event,
      provider: input.provider,
      message:
        error instanceof Error ? error.message : "Unknown auth audit error",
    });
  }
}
