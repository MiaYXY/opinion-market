import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { ZodError } from "zod";
import { AuthAuditEvent, OAuthProvider, Role } from "@/generated/prisma/client";
import { getAuthSecret, hasAuthSecret } from "@/lib/auth/secret";
import WeChatProvider, {
  formatWeChatOAuthError,
  getWeChatClientId,
  getWeChatClientSecret,
  isWeChatAuthConfigured,
} from "@/lib/auth/providers/wechat";
import { prisma } from "@/lib/db/prisma";
import { isEmailServerConfigured } from "@/lib/email/sendVerificationEmail";
import { createAuthAuditLog } from "@/lib/services/auth-audit";
import {
  findOrCreateEmailUser,
  verifyEmailLoginToken,
} from "@/lib/services/email-auth";
import { appLogger, isRecoverableAuthError } from "@/lib/services/logger";
import {
  findOrCreatePhoneUser,
  verifyPhoneLoginToken,
} from "@/lib/services/phone-auth";
import {
  getConfiguredSmsProviderName,
  isPhoneAuthConfigured,
} from "@/lib/services/sms";
import { emailSchema } from "@/lib/validation/email-auth";
import { phoneNumberSchema } from "@/lib/validation/phone-auth";

type ProviderAvailability = {
  email: boolean;
  google: boolean;
  wechat: boolean;
  phone: boolean;
};

function hasConfiguredEnv(value: string | undefined) {
  if (!value) {
    return false;
  }

  const normalized = value.trim();

  if (!normalized) {
    return false;
  }

  const placeholderMarkers = [
    "replace-with",
    "example.com",
    "username:password",
  ];

  return !placeholderMarkers.some((marker) => normalized.includes(marker));
}

function getProviderAvailability(): ProviderAvailability {
  const authSecretAvailable = hasAuthSecret();

  return {
    email: isEmailServerConfigured() && authSecretAvailable,
    google:
      authSecretAvailable &&
      hasConfiguredEnv(process.env.GOOGLE_CLIENT_ID) &&
      hasConfiguredEnv(process.env.GOOGLE_CLIENT_SECRET),
    wechat: isWeChatAuthConfigured(),
    phone: isPhoneAuthConfigured() && authSecretAvailable,
  };
}

function buildProviders() {
  const availability = getProviderAvailability();
  const providers = [];

  if (availability.email) {
    providers.push(
      CredentialsProvider({
        id: "email-otp",
        name: "Email",
        credentials: {
          email: { label: "Email", type: "email" },
          verificationToken: { label: "Verification token", type: "text" },
        },
        async authorize(credentials) {
          try {
            const email = emailSchema.parse(credentials?.email ?? "");
            const verificationToken = String(
              credentials?.verificationToken ?? "",
            );

            if (!verifyEmailLoginToken(email, verificationToken)) {
              await createAuthAuditLog({
                event: AuthAuditEvent.LOGIN_FAILURE,
                provider: "email",
                identifier: email,
                success: false,
                metadata: {
                  reason: "invalid_email_login_token",
                },
              });
              return null;
            }

            const user = await findOrCreateEmailUser(email);

            return {
              id: user.id,
              email: user.email,
              name: user.name,
              image: user.image,
              role: user.role,
              phoneNumber: user.phoneNumber,
              username: user.username,
              oauthProvider: user.oauthProvider,
              oauthId: user.oauthId,
            };
          } catch (error) {
            if (error instanceof ZodError) {
              await createAuthAuditLog({
                event: AuthAuditEvent.LOGIN_FAILURE,
                provider: "email",
                identifier:
                  typeof credentials?.email === "string"
                    ? credentials.email
                    : null,
                success: false,
                metadata: {
                  reason: "invalid_email_credentials",
                },
              });
              return null;
            }

            throw error;
          }
        },
      }),
    );
  }

  if (availability.google) {
    providers.push(
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        allowDangerousEmailAccountLinking: true,
      }),
    );
  }

  if (availability.wechat) {
    providers.push(
      WeChatProvider({
        clientId: getWeChatClientId() as string,
        clientSecret: getWeChatClientSecret() as string,
        platformType: "WebsiteApp",
      }),
    );
  }

  if (availability.phone) {
    providers.push(
      CredentialsProvider({
        id: "phone-otp",
        name: "Phone number",
        credentials: {
          phoneNumber: { label: "Phone number", type: "text" },
          verificationToken: { label: "Verification token", type: "text" },
        },
        async authorize(credentials) {
          try {
            const phoneNumber = phoneNumberSchema.parse(
              credentials?.phoneNumber ?? "",
            );
            const verificationToken = String(
              credentials?.verificationToken ?? "",
            );

            if (!verifyPhoneLoginToken(phoneNumber, verificationToken)) {
              await createAuthAuditLog({
                event: AuthAuditEvent.LOGIN_FAILURE,
                provider: "phone",
                identifier: phoneNumber,
                success: false,
                metadata: {
                  reason: "invalid_phone_login_token",
                },
              });
              return null;
            }

            const user = await findOrCreatePhoneUser(phoneNumber);

            return {
              id: user.id,
              email: user.email,
              name: user.name,
              image: user.image,
              role: user.role,
              phoneNumber: user.phoneNumber,
              username: user.username,
              oauthProvider: user.oauthProvider,
              oauthId: user.oauthId,
            };
          } catch (error) {
            if (error instanceof ZodError) {
              await createAuthAuditLog({
                event: AuthAuditEvent.LOGIN_FAILURE,
                provider: "phone",
                identifier:
                  typeof credentials?.phoneNumber === "string"
                    ? credentials.phoneNumber
                    : null,
                success: false,
                metadata: {
                  reason: "invalid_phone_credentials",
                },
              });
              return null;
            }

            throw error;
          }
        },
      }),
    );
  }

  return providers;
}

function mapOAuthProvider(provider?: string | null) {
  switch (provider) {
    case "google":
      return OAuthProvider.GOOGLE;
    case "wechat":
      return OAuthProvider.WECHAT;
    default:
      return null;
  }
}

async function syncUserIdentityFields(params: {
  userId: string;
  email?: string | null;
  phoneNumber?: string | null;
  username?: string | null;
  name?: string | null;
  image?: string | null;
  oauthProvider?: OAuthProvider | null;
  oauthId?: string | null;
}) {
  await prisma.user.update({
    where: { id: params.userId },
    data: {
      email: params.email ?? undefined,
      phoneNumber: params.phoneNumber ?? undefined,
      username: params.username ?? undefined,
      name: params.name ?? undefined,
      image: params.image ?? undefined,
      oauthProvider: params.oauthProvider ?? undefined,
      oauthId: params.oauthId ?? undefined,
    },
  });
}

async function linkOAuthIdentityIfNeeded({
  user,
  account,
}: {
  user: {
    id: string;
    email?: string | null;
    name?: string | null;
    image?: string | null;
  };
  account?: {
    provider?: string | null;
    providerAccountId?: string | null;
  } | null;
}) {
  if (!account?.provider || !account.providerAccountId) {
    return;
  }

  const oauthProvider = mapOAuthProvider(account.provider);

  if (!oauthProvider) {
    return;
  }

  await syncUserIdentityFields({
    userId: user.id,
    email: user.email ?? null,
    name: user.name ?? null,
    image: user.image ?? null,
    oauthProvider,
    oauthId: account.providerAccountId,
  });
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: buildProviders(),
  secret: getAuthSecret(),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  callbacks: {
    async signIn({ user, account }) {
      await createAuthAuditLog({
        userId: user.id ?? null,
        event: AuthAuditEvent.LOGIN_ATTEMPT,
        provider: account?.provider ?? "unknown",
        identifier: user.email ?? user.phoneNumber ?? null,
        success: true,
      });

      if (account?.provider === "google" && !user.email) {
        appLogger.warn("auth_sign_in_rejected", {
          provider: account.provider,
          reason: "missing_email",
        });
        await createAuthAuditLog({
          userId: user.id ?? null,
          event: AuthAuditEvent.LOGIN_FAILURE,
          provider: account.provider,
          identifier: user.email ?? null,
          success: false,
          metadata: {
            reason: "missing_email",
          },
        });
        return false;
      }

      if (user.id) {
        await linkOAuthIdentityIfNeeded({
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
          },
          account,
        });
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.name = user.name;
        token.email = user.email;
        token.picture = user.image;
        token.phoneNumber = user.phoneNumber;
        token.username = user.username;
      }

      if (token.id) {
        const currentUser = await prisma.user.findUnique({
          where: { id: String(token.id) },
          select: {
            email: true,
            phoneNumber: true,
            username: true,
            name: true,
            image: true,
            role: true,
          },
        });

        if (currentUser) {
          token.email = currentUser.email;
          token.phoneNumber = currentUser.phoneNumber;
          token.username = currentUser.username;
          token.name = currentUser.name;
          token.picture = currentUser.image;
          token.role = currentUser.role;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        session.user.email =
          typeof token.email === "string"
            ? token.email
            : session.user.email ?? null;
        session.user.name = token.name ?? session.user.name;
        session.user.image =
          typeof token.picture === "string" ? token.picture : session.user.image;
        session.user.role = token.role ?? Role.USER;
        session.user.phoneNumber =
          typeof token.phoneNumber === "string"
            ? token.phoneNumber
            : session.user.phoneNumber ?? null;
        session.user.username =
          typeof token.username === "string"
            ? token.username
            : session.user.username ?? null;
      }

      return session;
    },
  },
  events: {
    async signIn({ user, account, isNewUser }) {
      appLogger.info("auth_sign_in", {
        userId: user.id,
        email: user.email,
        phoneNumber: user.phoneNumber ?? null,
        provider: account?.provider ?? null,
        isNewUser,
      });

      await createAuthAuditLog({
        userId: user.id ?? null,
        event: AuthAuditEvent.LOGIN_SUCCESS,
        provider: account?.provider ?? "unknown",
        identifier: user.email ?? user.phoneNumber ?? null,
        success: true,
        metadata: {
          isNewUser,
        },
      });
    },
  },
  logger: {
    error(code, metadata) {
      const serializedMetadata =
        metadata == null
          ? null
          : JSON.parse(
              JSON.stringify(metadata, (_key, value) =>
                value instanceof Error
                  ? {
                      name: value.name,
                      message: value.message,
                    }
                  : value,
              ),
            );

      const logEventPayload = {
        code,
        metadata: serializedMetadata,
      };

      if (isRecoverableAuthError({ code, metadata: serializedMetadata })) {
        appLogger.warn("auth_failure", logEventPayload);
        return;
      }

      appLogger.error("auth_failure", logEventPayload);

      void createAuthAuditLog({
        event: AuthAuditEvent.LOGIN_FAILURE,
        provider: "nextauth",
        success: false,
        metadata: {
          code,
          details: serializedMetadata,
          message:
            code === "OAUTH_CALLBACK_ERROR" || code === "OAUTH_GET_ACCESS_TOKEN_ERROR"
              ? formatWeChatOAuthError(
                  metadata instanceof Error ? metadata : serializedMetadata,
                )
              : null,
        },
      });
    },
    warn(code) {
      appLogger.warn("auth_warning", { code });
    },
    debug(code, metadata) {
      if (process.env.NODE_ENV !== "production") {
        appLogger.info("auth_debug", {
          code,
          metadata: metadata ?? null,
        });
      }
    },
  },
};

const providerAvailability = getProviderAvailability();

export const authProviderConfig = {
  hasEmailProvider: providerAvailability.email,
  hasGoogleProvider: providerAvailability.google,
  hasWeChatProvider: providerAvailability.wechat,
  hasPhoneProvider: providerAvailability.phone,
  smsProvider: getConfiguredSmsProviderName(),
};
