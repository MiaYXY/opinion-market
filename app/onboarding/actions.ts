"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireAuthenticatedUser } from "@/lib/services/user-queries";
import { usernameSchema } from "@/lib/validation/username";

export async function saveUsernameAction(formData: FormData) {
  const user = await requireAuthenticatedUser();
  const parsed = usernameSchema.safeParse(formData.get("username"));

  if (!parsed.success) {
    redirect(
      `/onboarding?error=${encodeURIComponent(
        parsed.error.issues[0]?.message ?? "Invalid username.",
      )}`,
    );
  }

  const username = parsed.data;
  const existingUser = await prisma.user.findUnique({
    where: {
      username,
    },
    select: {
      id: true,
    },
  });

  if (existingUser && existingUser.id !== user.id) {
    redirect(
      `/onboarding?error=${encodeURIComponent("That username is already taken.")}`,
    );
  }

  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      username,
    },
  });

  redirect("/markets");
}
