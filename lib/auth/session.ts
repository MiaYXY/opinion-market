import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { appLogger, isRecoverableAuthError } from "@/lib/services/logger";

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

export async function getAuthSession() {
  try {
    return await getServerSession(authOptions);
  } catch (error) {
    if (isRecoverableAuthError(error)) {
      appLogger.warn("auth_session_recovered", {
        context: "auth_session",
        message: getErrorMessage(error),
      });
      return null;
    }

    throw error;
  }
}

export async function getCurrentUserFromSession(
  session: Awaited<ReturnType<typeof getAuthSession>>,
) {
  const userId = session?.user?.id;

  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      phoneNumber: true,
      username: true,
      name: true,
      role: true,
    },
  });
}

export async function getCurrentUser() {
  const session = await getAuthSession();
  return getCurrentUserFromSession(session);
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return user;
}
