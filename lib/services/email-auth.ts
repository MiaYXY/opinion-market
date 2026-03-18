import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { Role } from "@/generated/prisma/client";
import { resolveRoleForEmail } from "@/lib/auth/admin";
import { getAuthSecret } from "@/lib/auth/secret";
import { prisma } from "@/lib/db/prisma";
import { appLogger } from "@/lib/services/logger";

const EMAIL_OTP_TTL_MS = 10 * 60 * 1000;
const EMAIL_LOGIN_TOKEN_TTL_MS = 10 * 60 * 1000;

function getEmailAuthSecret() {
  return getAuthSecret();
}

function generateSixDigitCode() {
  return Math.floor(100_000 + Math.random() * 900_000).toString();
}

function hashEmailCode(email: string, code: string) {
  return createHash("sha256")
    .update(`${email}:${code}:${getEmailAuthSecret()}`)
    .digest("hex");
}

function signPayload(payload: string) {
  return createHmac("sha256", getEmailAuthSecret()).update(payload).digest("hex");
}

export async function issueEmailOtp(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const code = generateSixDigitCode();
  const expiresAt = new Date(Date.now() + EMAIL_OTP_TTL_MS);

  await prisma.emailVerificationCode.deleteMany({
    where: {
      email: normalizedEmail,
    },
  });

  await prisma.emailVerificationCode.create({
    data: {
      email: normalizedEmail,
      code: hashEmailCode(normalizedEmail, code),
      expiresAt,
    },
  });

  appLogger.info("email_otp_issued", {
    email: normalizedEmail,
    expiresAt: expiresAt.toISOString(),
  });

  return {
    code,
    expiresAt,
  };
}

export async function verifyEmailOtp(email: string, code: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const record = await prisma.emailVerificationCode.findFirst({
    where: {
      email: normalizedEmail,
      expiresAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!record) {
    appLogger.warn("email_otp_rejected", {
      email: normalizedEmail,
      reason: "missing_or_expired",
    });
    return false;
  }

  const providedHash = hashEmailCode(normalizedEmail, code);
  const isValid = timingSafeEqual(
    Buffer.from(record.code, "utf8"),
    Buffer.from(providedHash, "utf8"),
  );

  if (!isValid) {
    appLogger.warn("email_otp_rejected", {
      email: normalizedEmail,
      reason: "invalid_code",
    });
    return false;
  }

  await prisma.emailVerificationCode.deleteMany({
    where: {
      email: normalizedEmail,
    },
  });

  appLogger.info("email_otp_verified", {
    email: normalizedEmail,
  });

  return true;
}

export function createEmailLoginToken(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const expiresAt = Date.now() + EMAIL_LOGIN_TOKEN_TTL_MS;
  const payload = `${normalizedEmail}:${expiresAt}`;
  const signature = signPayload(payload);

  return Buffer.from(`${payload}:${signature}`).toString("base64url");
}

export function verifyEmailLoginToken(email: string, token: string) {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [tokenEmail, expiresAtValue, signature] = decoded.split(":");

    if (!tokenEmail || !expiresAtValue || !signature) {
      return false;
    }

    if (tokenEmail !== normalizedEmail) {
      return false;
    }

    const expiresAt = Number(expiresAtValue);

    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      return false;
    }

    const expectedSignature = signPayload(`${tokenEmail}:${expiresAt}`);

    return timingSafeEqual(
      Buffer.from(signature, "utf8"),
      Buffer.from(expectedSignature, "utf8"),
    );
  } catch {
    return false;
  }
}

export async function findOrCreateEmailUser(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: {
      email: normalizedEmail,
    },
  });

  if (existingUser) {
    const user = await prisma.user.update({
      where: {
        id: existingUser.id,
      },
      data: {
        emailVerified: existingUser.emailVerified ?? new Date(),
        role: resolveRoleForEmail(normalizedEmail, existingUser.role),
      },
    });

    return user;
  }

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      emailVerified: new Date(),
      role: resolveRoleForEmail(normalizedEmail, Role.USER),
      name: null,
      image: null,
    },
  });

  appLogger.info("email_auth_user_authenticated", {
    userId: user.id,
    email: normalizedEmail,
  });

  return user;
}
