import { z } from "zod";

export const marketFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required."),
  description: z.string().trim().optional().default(""),
  categoryId: z.string().trim().min(1, "Category is required."),
  closeAt: z
    .string()
    .trim()
    .min(1, "Close date is required.")
    .refine((value) => !Number.isNaN(new Date(value).getTime()), {
      message: "Close date must be valid.",
    })
    .refine((value) => new Date(value).getTime() > Date.now(), {
      message: "Close date must be in the future.",
    }),
  optionALabel: z.string().trim().min(1, "Option A label is required."),
  optionBLabel: z.string().trim().min(1, "Option B label is required."),
});

export const resolveMarketSchema = z.object({
  resolvedOutcome: z
    .string()
    .refine((value) => value === "A" || value === "B", {
      message: "Resolved outcome must be A or B.",
    }),
});
