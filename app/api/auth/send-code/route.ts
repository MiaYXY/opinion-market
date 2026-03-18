import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthAuditEvent } from "@/generated/prisma/client";
import { getRequestIpAddress, getRequestUserAgent } from "@/lib/auth/request-metadata";
import { createAuthAuditLog } from "@/lib/services/auth-audit";
import { appLogger } from "@/lib/services/logger";
import { issuePhoneOtp } from "@/lib/services/phone-auth";
import { checkOtpSendRateLimit } from "@/lib/services/rate-limit";
import { sendSmsVerificationCode } from "@/lib/services/sms";
import { sendCodeSchema } from "@/lib/validation/phone-auth";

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
    const parsed = sendCodeSchema.parse(body);
    const ipAddress = getRequestIpAddress(request);
    const userAgent = getRequestUserAgent(request);
    const rateLimit = checkOtpSendRateLimit(parsed.phoneNumber);

    if (!rateLimit.allowed) {
      await createAuthAuditLog({
        event: AuthAuditEvent.LOGIN_FAILURE,
        provider: "phone",
        identifier: parsed.phoneNumber,
        success: false,
        ipAddress,
        userAgent,
        metadata: {
          reason: "otp_send_rate_limited",
          resetAt: new Date(rateLimit.resetAt).toISOString(),
        },
      });

      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many verification code requests. Please try again soon.",
          },
        },
        { status: 429 },
      );
    }

    const otp = await issuePhoneOtp(parsed.phoneNumber);
    await sendSmsVerificationCode(parsed.phoneNumber, otp.code);
    await createAuthAuditLog({
      event: AuthAuditEvent.OTP_SENT,
      provider: "phone",
      identifier: parsed.phoneNumber,
      success: true,
      ipAddress,
      userAgent,
      metadata: {
        expiresAt: otp.expires.toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Verification code sent.",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      await createAuthAuditLog({
        event: AuthAuditEvent.LOGIN_FAILURE,
        provider: "phone",
        success: false,
        ipAddress: getRequestIpAddress(request),
        userAgent: getRequestUserAgent(request),
        metadata: {
          reason: "invalid_send_code_request",
          issues: error.issues.map((issue) => issue.message),
        },
      });

      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message: error.issues[0]?.message ?? "Invalid phone number.",
          },
        },
        { status: 400 },
      );
    }

    appLogger.error("send_code_failed", {
      message: error instanceof Error ? error.message : "Unknown SMS send error",
    });

    await createAuthAuditLog({
      event: AuthAuditEvent.LOGIN_FAILURE,
      provider: "phone",
      success: false,
      ipAddress: getRequestIpAddress(request),
      userAgent: getRequestUserAgent(request),
      metadata: {
        reason: "send_code_failed",
        message:
          error instanceof Error ? error.message : "Unknown SMS send error",
      },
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
