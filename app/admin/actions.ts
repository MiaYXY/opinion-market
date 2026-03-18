"use server";

import { revalidatePath } from "next/cache";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { QuestionStatus, ReviewStatus } from "@/generated/prisma/client";
import {
  approveSubmittedMarket,
  AdminServiceError,
  closeMarket,
  createMarket,
  publishMarket,
  rejectSubmittedMarket,
  resolveMarket,
  updateMarket,
} from "@/lib/services/admin-service";
import { appLogger } from "@/lib/services/logger";
import {
  marketFormSchema,
  resolveMarketSchema,
} from "@/lib/validation/admin";

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

function getAdminActionErrorMessage(
  error: unknown,
  fallbackMessage: string,
) {
  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? fallbackMessage;
  }

  if (error instanceof AdminServiceError) {
    return error.message;
  }

  return fallbackMessage;
}

type SubmissionModerationResult =
  | {
      ok: true;
      submissionId: string;
      status: QuestionStatus;
      reviewStatus: ReviewStatus;
    }
  | {
      ok: false;
      error: string;
    };

export async function createMarketAction(formData: FormData) {
  try {
    const parsed = marketFormSchema.parse({
      title: getString(formData, "title"),
      description: getString(formData, "description"),
      categoryId: getString(formData, "categoryId"),
      closeAt: getString(formData, "closeAt"),
      optionALabel: getString(formData, "optionALabel"),
      optionBLabel: getString(formData, "optionBLabel"),
    });
    const question = await createMarket(parsed);

    revalidatePath("/admin");
    revalidatePath("/admin/questions");
    redirect(`/admin/questions/${question.id}`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (error instanceof ZodError) {
      redirect(
        `/admin/questions/new?error=${encodeURIComponent(
          error.issues[0]?.message ?? "Invalid market form.",
        )}`,
      );
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("admin_action_rejected", {
        action: "create_market",
        message: error.message,
      });
      redirect(`/admin/questions/new?error=${encodeURIComponent(error.message)}`);
    }

    appLogger.error("admin_action_failed", {
      action: "create_market",
      message: error instanceof Error ? error.message : "Unknown admin action error",
    });

    throw error;
  }
}

export async function updateMarketAction(id: string, formData: FormData) {
  try {
    const parsed = marketFormSchema.parse({
      title: getString(formData, "title"),
      description: getString(formData, "description"),
      categoryId: getString(formData, "categoryId"),
      closeAt: getString(formData, "closeAt"),
      optionALabel: getString(formData, "optionALabel"),
      optionBLabel: getString(formData, "optionBLabel"),
    });
    await updateMarket(id, parsed);

    revalidatePath("/admin");
    revalidatePath("/admin/questions");
    revalidatePath(`/admin/questions/${id}`);
    redirect(`/admin/questions/${id}?success=updated`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (error instanceof ZodError) {
      redirect(
        `/admin/questions/${id}?error=${encodeURIComponent(
          error.issues[0]?.message ?? "Invalid market form.",
        )}`,
      );
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("admin_action_rejected", {
        action: "update_market",
        questionId: id,
        message: error.message,
      });
      redirect(
        `/admin/questions/${id}?error=${encodeURIComponent(error.message)}`,
      );
    }

    appLogger.error("admin_action_failed", {
      action: "update_market",
      questionId: id,
      message: error instanceof Error ? error.message : "Unknown admin action error",
    });

    throw error;
  }
}

export async function publishMarketAction(formData: FormData) {
  const id = getString(formData, "id");

  try {
    await publishMarket(id);
    revalidatePath("/admin");
    revalidatePath("/admin/questions");
    revalidatePath(`/admin/questions/${id}`);
    revalidatePath("/");
    revalidatePath("/markets");
    redirect(`/admin/questions/${id}?success=published`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (error instanceof ZodError) {
      redirect(
        `/admin/questions/${id}/resolve?error=${encodeURIComponent(
          error.issues[0]?.message ?? "Invalid resolution form.",
        )}`,
      );
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("admin_action_rejected", {
        action: "publish_market",
        questionId: id,
        message: error.message,
      });
      redirect(
        `/admin/questions/${id}?error=${encodeURIComponent(error.message)}`,
      );
    }

    appLogger.error("admin_action_failed", {
      action: "publish_market",
      questionId: id,
      message: error instanceof Error ? error.message : "Unknown admin action error",
    });

    throw error;
  }
}

export async function closeMarketAction(formData: FormData) {
  const id = getString(formData, "id");

  try {
    await closeMarket(id);
    revalidatePath("/admin");
    revalidatePath("/admin/questions");
    revalidatePath(`/admin/questions/${id}`);
    revalidatePath("/");
    revalidatePath("/markets");
    redirect(`/admin/questions/${id}?success=closed`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("admin_action_rejected", {
        action: "close_market",
        questionId: id,
        message: error.message,
      });
      redirect(
        `/admin/questions/${id}?error=${encodeURIComponent(error.message)}`,
      );
    }

    appLogger.error("admin_action_failed", {
      action: "close_market",
      questionId: id,
      message: error instanceof Error ? error.message : "Unknown admin action error",
    });

    throw error;
  }
}

export async function resolveMarketAction(id: string, formData: FormData) {
  try {
    const parsed = resolveMarketSchema.parse({
      resolvedOutcome: getString(formData, "resolvedOutcome"),
    });
    await resolveMarket(id, parsed.resolvedOutcome);
    revalidatePath("/admin");
    revalidatePath("/admin/questions");
    revalidatePath(`/admin/questions/${id}`);
    revalidatePath(`/admin/questions/${id}/resolve`);
    revalidatePath("/");
    revalidatePath("/markets");
    redirect(`/admin/questions/${id}?success=resolved`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("admin_action_rejected", {
        action: "resolve_market",
        questionId: id,
        message: error.message,
      });
      redirect(
        `/admin/questions/${id}/resolve?error=${encodeURIComponent(error.message)}`,
      );
    }

    appLogger.error("admin_action_failed", {
      action: "resolve_market",
      questionId: id,
      message: error instanceof Error ? error.message : "Unknown admin action error",
    });

    throw error;
  }
}

export async function approveSubmittedMarketAction(formData: FormData) {
  const id = getString(formData, "id");
  const fallbackMessage =
    "Unable to approve the submission right now. Please try again.";
  let result: SubmissionModerationResult;

  try {
    const updated = await approveSubmittedMarket(id);
    result = {
      ok: true,
      submissionId: updated.id,
      status: updated.status,
      reviewStatus: updated.reviewStatus,
    };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("admin_action_rejected", {
        action: "approve_submitted_market",
        questionId: id,
        message: error.message,
      });
    } else {
      appLogger.error("admin_action_failed", {
        action: "approve_submitted_market",
        questionId: id,
        message:
          error instanceof Error ? error.message : "Unknown admin action error",
      });
    }

    result = {
      ok: false,
      error: getAdminActionErrorMessage(error, fallbackMessage),
    };
  }

  if (!result.ok) {
    redirect(`/admin/review?error=${encodeURIComponent(result.error)}`);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/questions");
  revalidatePath("/admin/review");
  revalidatePath("/");
  revalidatePath("/markets");
  redirect(`/admin/review?success=approved`);
}

export async function rejectSubmittedMarketAction(formData: FormData) {
  const id = getString(formData, "id");
  const fallbackMessage =
    "Unable to reject the submission right now. Please try again.";
  let result: SubmissionModerationResult;

  try {
    const updated = await rejectSubmittedMarket(id);
    result = {
      ok: true,
      submissionId: updated.id,
      status: updated.status,
      reviewStatus: updated.reviewStatus,
    };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("admin_action_rejected", {
        action: "reject_submitted_market",
        questionId: id,
        message: error.message,
      });
    } else {
      appLogger.error("admin_action_failed", {
        action: "reject_submitted_market",
        questionId: id,
        message:
          error instanceof Error ? error.message : "Unknown admin action error",
      });
    }

    result = {
      ok: false,
      error: getAdminActionErrorMessage(error, fallbackMessage),
    };
  }

  if (!result.ok) {
    redirect(`/admin/review?error=${encodeURIComponent(result.error)}`);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/questions");
  revalidatePath("/admin/review");
  redirect(`/admin/review?success=rejected`);
}
