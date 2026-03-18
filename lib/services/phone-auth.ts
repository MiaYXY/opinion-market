import { createHmac, timingSafeEqual } from "node:crypto";
import { Role } from "@/generated/prisma/client";
import { getAuthSecret } from "@/lib/auth/secret";
import { prisma } from "@/lib/db/prisma";
import { appLogger } from "@/lib/services/logger";

const PHONE_LOGIN_TOKEN_TTL_MS = 5 * 60 * 1000;
const PHONE_OTP_TTL_MS = 5 * 60 * 1000;
const PHONE_OTP_IDENTIFIER_PREFIX = "phone-otp:";

function createOtpIdentifier(phoneNumber: string) {
  return `${PHONE_OTP_IDENTIFIER_PREFIX}${phoneNumber}`;
}

function createOtpToken(phoneNumber: string, code: string) {
  return `${createOtpIdentifier(phoneNumber)}:${code}`;
}

function generateSixDigitCode() {
  return Math.floor(100_000 + Math.random() * 900_000).toString();
}

function getPhoneAuthSecret() {
  return getAuthSecret();
}

function signPayload(payload: string) {
  return createHmac("sha256", getPhoneAuthSecret()).update(payload).digest("hex");
}

export function createPhoneLoginToken(phoneNumber: string) {
  const expiresAt = Date.now() + PHONE_LOGIN_TOKEN_TTL_MS;
  const payload = `${phoneNumber}:${expiresAt}`;
  const signature = signPayload(payload);
  const token = Buffer.from(`${payload}:${signature}`).toString("base64url");

  appLogger.info("phone_login_token_created", {
    phoneNumber,
    expiresAt: new Date(expiresAt).toISOString(),
  });

  return token;
}

export function verifyPhoneLoginToken(phoneNumber: string, token: string) {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [tokenPhoneNumber, expiresAtValue, signature] = decoded.split(":");

    if (!tokenPhoneNumber || !expiresAtValue || !signature) {
      return false;
    }

    if (tokenPhoneNumber !== phoneNumber) {
      return false;
    }

    const expiresAt = Number(expiresAtValue);

    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      return false;
    }

    const expectedSignature = signPayload(`${tokenPhoneNumber}:${expiresAt}`);

    return timingSafeEqual(
      Buffer.from(signature, "utf8"),
      Buffer.from(expectedSignature, "utf8"),
    );
  } catch {
    return false;
  }
}

export async function issuePhoneOtp(phoneNumber: string) {
  const code = generateSixDigitCode();
  const identifier = createOtpIdentifier(phoneNumber);
  const token = createOtpToken(phoneNumber, code);
  const expires = new Date(Date.now() + PHONE_OTP_TTL_MS);

  await prisma.verificationToken.deleteMany({
    where: {
      identifier,
    },
  });

  await prisma.verificationToken.create({
    data: {
      identifier,
      token,
      expires,
    },
  });

  appLogger.info("phone_otp_issued", {
    phoneNumber,
    expiresAt: expires.toISOString(),
  });

  return {
    code,
    expires,
  };
}

export async function verifyPhoneOtp(phoneNumber: string, code: string) {
  const identifier = createOtpIdentifier(phoneNumber);
  const token = createOtpToken(phoneNumber, code);

  const otpRecord = await prisma.verificationToken.findFirst({
    where: {
      identifier,
      token,
      expires: {
        gt: new Date(),
      },
    },
  });

  if (!otpRecord) {
    appLogger.warn("phone_otp_rejected", {
      phoneNumber,
      reason: "invalid_or_expired",
    });
    return false;
  }

  await prisma.verificationToken.deleteMany({
    where: {
      identifier,
    },
  });

  appLogger.info("phone_otp_verified", {
    phoneNumber,
  });

  return true;
}

export async function findOrCreatePhoneUser(phoneNumber: string) {
  const user = await prisma.user.upsert({
    where: {
      phoneNumber,
    },
    update: {},
    create: {
      phoneNumber,
      role: Role.USER,
      email: null,
      name: null,
      image: null,
    },
  });

  appLogger.info("phone_auth_user_authenticated", {
    userId: user.id,
    phoneNumber,
  });

  return user;
}
