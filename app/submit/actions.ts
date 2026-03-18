"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { submitMarketForReview, AdminServiceError } from "@/lib/services/admin-service";
import { appLogger } from "@/lib/services/logger";
import { marketFormSchema } from "@/lib/validation/admin";

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

export async function submitQuestionAction(formData: FormData) {
  try {
    const parsed = marketFormSchema.parse({
      title: getString(formData, "title"),
      description: getString(formData, "description"),
      categoryId: getString(formData, "categoryId"),
      closeAt: getString(formData, "closeAt"),
      optionALabel: getString(formData, "optionALabel"),
      optionBLabel: getString(formData, "optionBLabel"),
    });

    await submitMarketForReview(parsed);
    revalidatePath("/submit");
    revalidatePath("/admin/review");
    redirect("/submit?success=submitted");
  } catch (error) {
    if (error instanceof ZodError) {
      redirect(
        `/submit?error=${encodeURIComponent(
          error.issues[0]?.message ?? "Invalid submission form.",
        )}`,
      );
    }

    if (error instanceof AdminServiceError) {
      appLogger.warn("submit_question_rejected", {
        message: error.message,
      });
      redirect(`/submit?error=${encodeURIComponent(error.message)}`);
    }

    appLogger.error("submit_question_failed", {
      message: error instanceof Error ? error.message : "Unknown submission error",
    });

    throw error;
  }
}

