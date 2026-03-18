"use client";

import { FormEvent, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { PhoneLogin } from "@/components/auth/phone-login";

const EMAIL_REQUEST_TIMEOUT_MS = 30_000;
const LOGIN_REDIRECT_DELAY_MS = 400;

async function postJsonWithTimeout<TResponse>(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number,
) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(input, {
      ...init,
      signal: controller.signal,
    });

    const data = (await response.json()) as TResponse;

    return { response, data };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

type SignInFormProps = {
  hasEmailProvider: boolean;
  hasGoogleProvider: boolean;
  hasWeChatProvider: boolean;
  hasPhoneProvider: boolean;
  callbackUrl?: string;
};

export function SignInForm({
  hasEmailProvider,
  hasGoogleProvider,
  hasWeChatProvider,
  hasPhoneProvider,
  callbackUrl: requestedCallbackUrl,
}: SignInFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSendingEmailCode, setIsSendingEmailCode] = useState(false);
  const [isVerifyingEmailCode, setIsVerifyingEmailCode] = useState(false);
  const [activeOAuthProvider, setActiveOAuthProvider] = useState<
    "google" | "wechat" | null
  >(null);
  const loginSuccessful = successMessage === "Login successful.";
  const hasAnyOAuthProvider = hasGoogleProvider || hasWeChatProvider;
  const callbackUrl =
    requestedCallbackUrl && requestedCallbackUrl.startsWith("/")
      ? requestedCallbackUrl
      : "/markets";

  useEffect(() => {
    if (!loginSuccessful) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      try {
        router.push(callbackUrl);
        router.refresh();
      } catch {
        window.location.href = callbackUrl;
      }
    }, LOGIN_REDIRECT_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [callbackUrl, loginSuccessful, router]);

  async function handleSendEmailCode() {
    if (!email) {
      setErrorMessage("Enter an email address to receive a verification code.");
      setSuccessMessage(null);
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSendingEmailCode(true);

    try {
      const { response, data } = await postJsonWithTimeout<
        | { success: true; message: string }
        | { error: { message: string } }
      >(
        "/api/auth/send-email-code",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        },
        EMAIL_REQUEST_TIMEOUT_MS,
      );

      if (!response.ok || "error" in data) {
        setErrorMessage(
          "error" in data ? data.error.message : "Unable to send code.",
        );
        setSuccessMessage(null);
        setEmailCodeSent(false);
        return;
      }

      setEmailCodeSent(true);
      setSuccessMessage("Verification code sent.");
    } catch (error) {
      setErrorMessage(
        error instanceof DOMException && error.name === "AbortError"
          ? "Sending timed out. Please try again."
          : "Unable to send code.",
      );
      setSuccessMessage(null);
      setEmailCodeSent(false);
    } finally {
      setIsSendingEmailCode(false);
    }
  }

  async function handleEmailSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email || !emailCode) {
      setErrorMessage("Enter both your email and verification code.");
      setSuccessMessage(null);
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsVerifyingEmailCode(true);

    try {
      const { response: verifyResponse, data: verifyData } =
        await postJsonWithTimeout<
          | { success: true; verificationToken: string }
          | { error: { message: string } }
        >(
          "/api/auth/verify-email-code",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email,
              code: emailCode,
            }),
          },
          EMAIL_REQUEST_TIMEOUT_MS,
        );

      if (!verifyResponse.ok || "error" in verifyData) {
        setErrorMessage(
          "error" in verifyData
            ? verifyData.error.message
            : "Unable to verify code.",
        );
        return;
      }

      const result = await signIn("email-otp", {
        email,
        verificationToken: verifyData.verificationToken,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setErrorMessage(result.error);
        return;
      }

      setSuccessMessage("Login successful.");
    } catch (error) {
      setErrorMessage(
        error instanceof DOMException && error.name === "AbortError"
          ? "Verification timed out. Please try again."
          : "Unable to verify code.",
      );
    } finally {
      setIsVerifyingEmailCode(false);
    }
  }

  async function handleOAuthSignIn(provider: "google" | "wechat") {
    setErrorMessage(null);
    setSuccessMessage(null);
    setActiveOAuthProvider(provider);

    try {
      await signIn(provider, {
        callbackUrl,
      });
    } catch {
      setErrorMessage("Unable to start sign-in. Please try again.");
      setActiveOAuthProvider(null);
      router.refresh();
    }
  }

  return (
    <div className="grid gap-6">
      {hasAnyOAuthProvider ? (
        <section className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-950">OAuth</h2>
            <p className="mt-1 text-sm text-gray-600">
              Use a connected provider for the fastest sign-in flow.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {hasGoogleProvider ? (
              <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-gray-950">Google</h3>
                <p className="mt-2 text-sm text-gray-600">
                  Passwordless sign-in with your Google account.
                </p>
                <button
                  type="button"
                  onClick={() => handleOAuthSignIn("google")}
                  className="mt-5 w-full rounded-full bg-white px-5 py-3 text-sm font-medium text-gray-950 ring-1 ring-black/10 transition hover:bg-stone-50"
                >
                  {activeOAuthProvider === "google"
                    ? "Loading..."
                    : "Continue with Google"}
                </button>
              </div>
            ) : null}

            {hasWeChatProvider ? (
              <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-gray-950">WeChat</h3>
                <p className="mt-2 text-sm text-gray-600">
                  Scan with WeChat to sign in instantly.
                </p>
                <button
                  type="button"
                  onClick={() => handleOAuthSignIn("wechat")}
                  className="mt-5 w-full rounded-full bg-[#07C160] px-5 py-3 text-sm font-medium text-white transition hover:brightness-95"
                >
                  {activeOAuthProvider === "wechat"
                    ? "Loading..."
                    : "Continue with WeChat / 微信扫码登录"}
                </button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {hasPhoneProvider ? (
        <PhoneLogin enabled={hasPhoneProvider} callbackUrl={callbackUrl} />
      ) : null}

      <form
        onSubmit={handleEmailSignIn}
        className={`rounded-3xl border p-6 shadow-sm ${
          hasEmailProvider
            ? "border-black/10 bg-white"
            : "border-dashed border-black/15 bg-white/70"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-950">Email login</h2>
            <p className="mt-2 text-sm text-gray-600">
              {hasEmailProvider
                ? "Get a 6-digit code in your inbox and use it to sign in."
                : "Email verification is not configured yet."}
            </p>
          </div>
        </div>

        <label className="mt-5 block">
          <span className="text-sm font-medium text-gray-700">Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!hasEmailProvider}
            className="mt-2 w-full rounded-2xl border border-black/10 px-4 py-3 text-base outline-none ring-0 disabled:cursor-not-allowed disabled:bg-stone-100"
            placeholder="you@example.com"
          />
        </label>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSendEmailCode}
            disabled={!hasEmailProvider || isSendingEmailCode}
            className="rounded-full border border-black/10 px-5 py-3 text-sm font-medium text-gray-900 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 disabled:opacity-100"
          >
            {!hasEmailProvider
              ? "Unavailable"
              : isSendingEmailCode
                ? "Sending..."
                : "Send code"}
          </button>
        </div>

        {!hasEmailProvider ? (
          <p className="mt-4 text-sm text-gray-600">
            Configure SMTP and an auth secret to enable email login.
          </p>
        ) : null}

        {emailCodeSent ? (
          <label className="mt-5 block">
            <span className="text-sm font-medium text-gray-700">
              Verification code
            </span>
            <input
              type="text"
              value={emailCode}
              onChange={(event) => setEmailCode(event.target.value)}
              disabled={!hasEmailProvider}
              className="mt-2 w-full rounded-2xl border border-black/10 px-4 py-3 text-base outline-none ring-0 disabled:cursor-not-allowed disabled:bg-stone-100"
              placeholder="123456"
            />
          </label>
        ) : null}

        {successMessage ? (
          <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMessage}
          </p>
        ) : null}

        {errorMessage ? (
          <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMessage}
          </p>
        ) : null}

        {emailCodeSent ? (
          <button
            type="submit"
            disabled={!hasEmailProvider || isVerifyingEmailCode}
            className="mt-5 rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 disabled:opacity-100"
          >
            {!hasEmailProvider
              ? "Unavailable"
              : isVerifyingEmailCode
                ? "Verifying..."
                : "Verify and Login"}
          </button>
        ) : null}
      </form>
    </div>
  );
}
