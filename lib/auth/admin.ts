import { Role } from "@/generated/prisma/client";

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function parseAdminEmails(value: string | undefined) {
  if (!value) {
    return new Set<string>();
  }

  return new Set(
    value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map(normalizeEmail),
  );
}

export function getAdminEmailAllowlist() {
  return parseAdminEmails(process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL);
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) {
    return false;
  }

  return getAdminEmailAllowlist().has(normalizeEmail(email));
}

export function resolveRoleForEmail(
  email: string | null | undefined,
  currentRole: Role = Role.USER,
) {
  return isAdminEmail(email) ? Role.ADMIN : currentRole;
}
