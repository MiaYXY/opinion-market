import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import {
  AdminServiceError,
  submitMarketForReview,
} from "@/lib/services/admin-service";
import { appLogger } from "@/lib/services/logger";
import { marketFormSchema } from "@/lib/validation/admin";

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "You must be signed in to submit a question.",
        },
      },
      { status: 401 },
    );
  }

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
    const parsed = marketFormSchema.parse(body);
    const question = await submitMarketForReview(parsed);

    return NextResponse.json({
      success: true,
      message: "Your question has been submitted for review.",
      questionId: question.id,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_REQUEST",
            message:
              error.issues[0]?.message ?? "Invalid submission form.",
          },
        },
        { status: 400 },
      );
    }

    if (error instanceof AdminServiceError) {
      return NextResponse.json(
        {
          error: {
            code: "SUBMISSION_REJECTED",
            message: error.message,
          },
        },
        { status: 400 },
      );
    }

    appLogger.error("question_submit_api_failed", {
      userId: user.id,
      message:
        error instanceof Error ? error.message : "Unknown submission error",
    });

    return NextResponse.json(
      {
        error: {
          code: "SUBMISSION_FAILED",
          message: "Unable to submit your question.",
        },
      },
      { status: 500 },
    );
  }
}
