import { createHash } from "node:crypto";

const AUTH_SECRET_ERROR_MESSAGE =
  "AUTH_SECRET or NEXTAUTH_SECRET is required for authentication.";

function hasConfiguredEnv(value: string | undefined) {
  if (!value) {
    return false;
  }

  const normalized = value.trim();

  if (!normalized) {
    return false;
  }

  return !normalized.includes("replace-with");
}

function getConfiguredAuthSecret() {
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;

  if (!hasConfiguredEnv(secret)) {
    return null;
  }

  return secret?.trim() ?? null;
}

function getDevelopmentFallbackSecret() {
  return createHash("sha256")
    .update(`opinion-market:${process.cwd()}`)
    .digest("hex");
}

export function getAuthSecret() {
  const secret = getConfiguredAuthSecret();

  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV !== "production") {
    return getDevelopmentFallbackSecret();
  }

  throw new Error(AUTH_SECRET_ERROR_MESSAGE);
}

export function hasAuthSecret() {
  return Boolean(getConfiguredAuthSecret()) || process.env.NODE_ENV !== "production";
}

export function isAuthSecretConfigurationError(error: unknown) {
  return error instanceof Error && error.message === AUTH_SECRET_ERROR_MESSAGE;
}
