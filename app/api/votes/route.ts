import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { appLogger } from "@/lib/services/logger";
import { checkVoteRateLimit } from "@/lib/services/rate-limit";
import { createVote, VoteServiceError } from "@/lib/services/vote-service";
import { voteRequestSchema } from "@/lib/validation/vote";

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

  const parsed = voteRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: parsed.error.issues[0]?.message ?? "Invalid vote payload.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const user = await getCurrentUser();
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor?.split(",")[0]?.trim() ?? "unknown";
    const rateLimitKey = `vote:${user?.id ?? ipAddress}`;
    const rateLimit = checkVoteRateLimit(rateLimitKey);

    if (!rateLimit.allowed) {
      appLogger.warn("vote_rate_limited", {
        userId: user?.id ?? null,
        ipAddress,
        resetAt: new Date(rateLimit.resetAt).toISOString(),
      });

      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many vote requests. Please try again shortly.",
          },
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000)),
            ),
          },
        },
      );
    }

    const counts = await createVote({
      userId: user?.id ?? null,
      questionId: parsed.data.questionId,
      selectedOption: parsed.data.selectedOption,
    });

    return NextResponse.json({
      success: true,
      counts,
    });
  } catch (error) {
    if (error instanceof VoteServiceError) {
      appLogger.warn("vote_rejected", {
        code: error.code,
        message: error.message,
      });
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message: error.message,
          },
        },
        { status: error.status },
      );
    }

    appLogger.error("vote_failed", {
      message: error instanceof Error ? error.message : "Unknown vote error",
    });

    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Unable to submit vote.",
        },
      },
      { status: 500 },
    );
  }
}
