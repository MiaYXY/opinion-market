import { z } from "zod";

const phoneRegex = /^\+[1-9]\d{7,14}$/;

export function normalizePhoneNumber(value: string) {
  return value.replace(/[\s()-]/g, "").trim();
}

export const phoneNumberSchema = z
  .string()
  .transform(normalizePhoneNumber)
  .refine((value) => phoneRegex.test(value), {
    message:
      "Phone number must be in E.164 format, for example +8613812345678.",
  });

export const sendCodeSchema = z.object({
  phoneNumber: phoneNumberSchema,
});

export const verifyCodeSchema = z.object({
  phoneNumber: phoneNumberSchema,
  code: z
    .string()
    .trim()
    .min(4, "Verification code is required.")
    .max(10, "Verification code is invalid."),
});
