import { z } from "zod";

export const voteRequestSchema = z.object({
  questionId: z.string().min(1, "questionId is required."),
  selectedOption: z
    .string()
    .refine((value) => value === "A" || value === "B", {
      message: "selectedOption must be A or B.",
    }),
});

export type VoteRequestInput = z.infer<typeof voteRequestSchema>;
