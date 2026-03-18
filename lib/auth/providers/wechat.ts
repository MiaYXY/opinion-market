import type { OAuthConfig, OAuthUserConfig } from "next-auth/providers/oauth";
import { Role } from "@/generated/prisma/client";
import { hasAuthSecret } from "@/lib/auth/secret";

export type WeChatPlatformType = "WebsiteApp";

export interface WeChatProfile extends Record<string, unknown> {
  openid: string;
  unionid?: string;
  nickname?: string;
  headimgurl?: string;
  errcode?: number;
  errmsg?: string;
}

type WeChatTokenResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  openid?: string;
  scope?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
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
    "your-app-id",
    "your-app-secret",
  ];

  return !placeholderMarkers.some((marker) => normalized.includes(marker));
}

export function getWeChatClientId() {
  return (
    process.env.AUTH_WECHAT_ID ??
    process.env.WECHAT_APP_ID ??
    process.env.WECHAT_CLIENT_ID ??
    null
  );
}

export function getWeChatClientSecret() {
  return (
    process.env.AUTH_WECHAT_SECRET ??
    process.env.WECHAT_APP_SECRET ??
    process.env.WECHAT_CLIENT_SECRET ??
    null
  );
}

export function isWeChatAuthConfigured() {
  return (
    hasConfiguredEnv(getWeChatClientId() ?? undefined) &&
    hasConfiguredEnv(getWeChatClientSecret() ?? undefined) &&
    hasAuthSecret()
  );
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export default function WeChatProvider(
  options: OAuthUserConfig<WeChatProfile> & {
    platformType?: WeChatPlatformType;
  },
): OAuthConfig<WeChatProfile> {
  const platformType = options.platformType ?? "WebsiteApp";

  if (platformType !== "WebsiteApp") {
    throw new Error("WeChat provider only supports WebsiteApp mode.");
  }

  return {
    id: "wechat",
    name: "WeChat",
    type: "oauth",
    authorization: {
      url: "https://open.weixin.qq.com/connect/qrconnect",
      params: {
        appid: options.clientId,
        scope: "snsapi_login",
        response_type: "code",
      },
    },
    token: {
      async request({ params }) {
        const code =
          typeof params.code === "string"
            ? params.code
            : Array.isArray(params.code)
              ? params.code[0]
              : null;

        if (!code) {
          throw new Error("Missing code in WeChat OAuth callback.");
        }

        const url = new URL(
          "https://api.weixin.qq.com/sns/oauth2/access_token",
        );
        url.search = new URLSearchParams({
          appid: options.clientId,
          secret: options.clientSecret,
          code,
          grant_type: "authorization_code",
        }).toString();

        const response = await fetch(url.toString(), {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        });
        const tokens = (await response.json()) as WeChatTokenResponse;

        if (
          !response.ok ||
          tokens.errcode ||
          !tokens.access_token ||
          !tokens.openid
        ) {
          throw new Error(
            tokens.errmsg ??
              `WeChat token exchange failed with status ${response.status}.`,
          );
        }

        return {
          tokens: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expires_at: tokens.expires_in
              ? Math.floor(Date.now() / 1000) + tokens.expires_in
              : undefined,
            openid: tokens.openid,
            unionid: tokens.unionid,
            scope: tokens.scope,
            token_type: "Bearer",
          },
        };
      },
    },
    userinfo: {
      async request({ tokens }) {
        const accessToken =
          typeof tokens.access_token === "string" ? tokens.access_token : null;
        const openid =
          typeof tokens.openid === "string"
            ? tokens.openid
            : typeof tokens.sub === "string"
              ? tokens.sub
              : null;

        if (!accessToken || !openid) {
          throw new Error("WeChat user info request is missing access token.");
        }

        const url = new URL("https://api.weixin.qq.com/sns/userinfo");
        url.search = new URLSearchParams({
          access_token: accessToken,
          openid,
          lang: "zh_CN",
        }).toString();

        const response = await fetch(url.toString(), {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        });
        const profile = (await response.json()) as WeChatProfile;

        if (!response.ok || profile.errcode || !profile.openid) {
          throw new Error(
            profile.errmsg ??
              `WeChat user info request failed with status ${response.status}.`,
          );
        }

        return {
          ...profile,
          unionid:
            profile.unionid ??
            (typeof tokens.unionid === "string" ? tokens.unionid : undefined),
        } as Record<string, unknown>;
      },
    },
    checks: ["state"],
    clientId: options.clientId,
    clientSecret: options.clientSecret,
    profile(profile) {
      return {
        id: String(profile.unionid ?? profile.openid),
        name:
          typeof profile.nickname === "string" && profile.nickname.trim()
            ? profile.nickname
            : "WeChat User",
        email: null,
        image:
          typeof profile.headimgurl === "string" ? profile.headimgurl : null,
        role: Role.USER,
      };
    },
    style: {
      logo: "/wechat.svg",
      bg: "#07C160",
      text: "#fff",
    },
    options,
  };
}

export function getWeChatConfigurationError() {
  if (!hasAuthSecret()) {
    return "AUTH_SECRET is required to enable WeChat login.";
  }

  if (!hasConfiguredEnv(getWeChatClientId() ?? undefined)) {
    return "Missing AUTH_WECHAT_ID or WECHAT_APP_ID.";
  }

  if (!hasConfiguredEnv(getWeChatClientSecret() ?? undefined)) {
    return "Missing AUTH_WECHAT_SECRET or WECHAT_APP_SECRET.";
  }

  return null;
}

export function formatWeChatOAuthError(error: unknown) {
  return getErrorMessage(error, "WeChat login could not be completed.");
}
