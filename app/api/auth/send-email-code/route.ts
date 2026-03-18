import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthAuditEvent } from "@/generated/prisma/client";
import { isAuthSecretConfigurationError } from "@/lib/auth/secret";
import { sendVerificationEmail } from "@/lib/email/sendVerificationEmail";
import {
  getRequestIpAddress,
  getRequestUserAgent,
} from "@/lib/auth/request-metadata";
import { createAuthAuditLog } from "@/lib/services/auth-audit";
import { issueEmailOtp } from "@/lib/services/email-auth";
import { appLogger } from "@/lib/services/logger";
import { sendEmailCodeSchema } from "@/lib/validation/email-auth";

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
    const parsed = sendEmailCodeSchema.parse(body);
    const ipAddress = getRequestIpAddress(request);
    const userAgent = getRequestUserAgent(request);
    const otp = await issueEmailOtp(parsed.email);

    await sendVerificationEmail(parsed.email, otp.code);
    await createAuthAuditLog({
      event: AuthAuditEvent.OTP_SENT,
      provider: "email",
      identifier: parsed.email,
      success: true,
      ipAddress,
      userAgent,
      metadata: {
        expiresAt: otp.expiresAt.toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Verification code sent.",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message: error.issues[0]?.message ?? "Invalid email address.",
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

    appLogger.error("send_email_code_failed", {
      message:
        error instanceof Error ? error.message : "Unknown email send error",
    });

    return NextResponse.json(
      {
        error: {
          code: "SEND_CODE_FAILED",
          message: "Unable to send verification code.",
        },
      },
      { status: 500 },
    );
  }
}
