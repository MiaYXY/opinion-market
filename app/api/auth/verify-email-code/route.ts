import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthAuditEvent } from "@/generated/prisma/client";
import { isAuthSecretConfigurationError } from "@/lib/auth/secret";
import {
  getRequestIpAddress,
  getRequestUserAgent,
} from "@/lib/auth/request-metadata";
import { createAuthAuditLog } from "@/lib/services/auth-audit";
import {
  createEmailLoginToken,
  verifyEmailOtp,
} from "@/lib/services/email-auth";
import { appLogger } from "@/lib/services/logger";
import { verifyEmailCodeSchema } from "@/lib/validation/email-auth";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const parsed = verifyEmailCodeSchema.parse(body);
    const ipAddress = getRequestIpAddress(request);
    const userAgent = getRequestUserAgent(request);
    const verified = await verifyEmailOtp(parsed.email, parsed.code);

    if (!verified) {
      await createAuthAuditLog({
        event: AuthAuditEvent.OTP_VERIFICATION_FAILED,
        provider: "email",
        identifier: parsed.email,
        success: false,
        ipAddress,
        userAgent,
        metadata: {
          reason: "invalid_or_expired_code",
        },
      });

      return NextResponse.json(
        {
          error: {
            code: "INVALID_CODE",
            message: "Invalid code.",
          },
        },
        { status: 401 },
      );
    }

    const verificationToken = createEmailLoginToken(parsed.email);

    return NextResponse.json({
      success: true,
      verificationToken,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message:
              error.issues[0]?.message ?? "Invalid verification request.",
          },
        },
        { status: 400 },
      );
    }

    if (isAuthSecretConfigurationError(error)) {
      return NextResponse.json(
        {
          error: {
            code: "AUTH_NOT_CONFIGURED",
            message:
              "Email login is not configured. Add AUTH_SECRET or NEXTAUTH_SECRET to enable verification codes.",
          },
        },
        { status: 503 },
      );
    }

    appLogger.error("verify_email_code_failed", {
      message:
        error instanceof Error ? error.message : "Unknown email verify error",
    });

    return NextResponse.json(
      {
        error: {
          code: "VERIFY_CODE_FAILED",
          message: "Unable to verify the email code.",
        },
      },
      { status: 500 },
    );
  }
}
