import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { appLogger, isRecoverableAuthError } from "@/lib/services/logger";

const AUTH_COOKIE_NAMES = [
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
  "authjs.session-token",
  "__Secure-authjs.session-token",
  "next-auth.callback-url",
  "authjs.callback-url",
];

function buildSignInRedirect(request: NextRequest) {
  const signInUrl = new URL("/auth/signin", request.url);
  signInUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
  return signInUrl;
}

function clearAuthCookies(response: NextResponse) {
  for (const cookieName of AUTH_COOKIE_NAMES) {
    response.cookies.set({
      name: cookieName,
      value: "",
      expires: new Date(0),
      path: "/",
    });
  }
}

function requestHasAuthCookies(request: NextRequest) {
  return AUTH_COOKIE_NAMES.some((cookieName) => request.cookies.has(cookieName));
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/auth")) {
    return NextResponse.next();
  }

  let token = null;

  try {
    token = await getToken({
      req: request,
      secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
    });
  } catch (error) {
    if (isRecoverableAuthError(error)) {
      appLogger.warn("auth_middleware_session_recovered", {
        context: "middleware",
        pathname,
        message: error instanceof Error ? error.message : String(error),
      });

      const response = NextResponse.redirect(buildSignInRedirect(request));
      clearAuthCookies(response);
      return response;
    }

    throw error;
  }

  if (!token) {
    const response = NextResponse.redirect(buildSignInRedirect(request));

    if (requestHasAuthCookies(request)) {
      clearAuthCookies(response);
    }

    return response;
  }

  if (pathname.startsWith("/admin") && token.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/markets", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*", "/submit"],
};
