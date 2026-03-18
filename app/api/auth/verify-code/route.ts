import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthAuditEvent } from "@/generated/prisma/client";
import { getRequestIpAddress, getRequestUserAgent } from "@/lib/auth/request-metadata";
import { createAuthAuditLog } from "@/lib/services/auth-audit";
import { appLogger } from "@/lib/services/logger";
import {
  createPhoneLoginToken,
  verifyPhoneOtp,
} from "@/lib/services/phone-auth";
import { checkOtpVerifyRateLimit } from "@/lib/services/rate-limit";
import { verifyCodeSchema } from "@/lib/validation/phone-auth";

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
    const parsed = verifyCodeSchema.parse(body);
    const ipAddress = getRequestIpAddress(request);
    const userAgent = getRequestUserAgent(request);
    const rateLimit = checkOtpVerifyRateLimit(parsed.phoneNumber);

    if (!rateLimit.allowed) {
      await createAuthAuditLog({
        event: AuthAuditEvent.OTP_VERIFICATION_FAILED,
        provider: "phone",
        identifier: parsed.phoneNumber,
        success: false,
        ipAddress,
        userAgent,
        metadata: {
          reason: "otp_verify_rate_limited",
          resetAt: new Date(rateLimit.resetAt).toISOString(),
        },
      });

      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many verification attempts. Please try again soon.",
          },
        },
        { status: 429 },
      );
    }

    const verified = await verifyPhoneOtp(parsed.phoneNumber, parsed.code);

    if (!verified) {
      await createAuthAuditLog({
        event: AuthAuditEvent.OTP_VERIFICATION_FAILED,
        provider: "phone",
        identifier: parsed.phoneNumber,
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
            message: "Verification code is invalid or expired.",
          },
        },
        { status: 401 },
      );
    }

    const verificationToken = createPhoneLoginToken(parsed.phoneNumber);
    await createAuthAuditLog({
      event: AuthAuditEvent.LOGIN_ATTEMPT,
      provider: "phone",
      identifier: parsed.phoneNumber,
      success: true,
      ipAddress,
      userAgent,
      metadata: {
        stage: "otp_verified",
      },
    });

    return NextResponse.json({
      success: true,
      verificationToken,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      await createAuthAuditLog({
        event: AuthAuditEvent.OTP_VERIFICATION_FAILED,
        provider: "phone",
        success: false,
        ipAddress: getRequestIpAddress(request),
        userAgent: getRequestUserAgent(request),
        metadata: {
          reason: "invalid_verify_code_request",
          issues: error.issues.map((issue) => issue.message),
        },
      });

      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message: error.issues[0]?.message ?? "Invalid verification request.",
          },
        },
        { status: 400 },
      );
    }

    appLogger.error("verify_code_failed", {
      message: error instanceof Error ? error.message : "Unknown SMS verify error",
    });

    await createAuthAuditLog({
      event: AuthAuditEvent.OTP_VERIFICATION_FAILED,
      provider: "phone",
      success: false,
      ipAddress: getRequestIpAddress(request),
      userAgent: getRequestUserAgent(request),
      metadata: {
        reason: "verify_code_failed",
        message:
          error instanceof Error ? error.message : "Unknown SMS verify error",
      },
    });

    return NextResponse.json(
      {
        error: {
          code: "VERIFY_CODE_FAILED",
          message: "Unable to verify the SMS code.",
        },
      },
      { status: 500 },
    );
  }
}
