"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

type PhoneLoginProps = {
  enabled: boolean;
  callbackUrl: string;
};

export function PhoneLogin({ enabled, callbackUrl }: PhoneLoginProps) {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  async function handleSendPhoneCode() {
    if (!phoneNumber) {
      setErrorMessage("Enter a phone number in E.164 format, for example +8613812345678.");
      setSuccessMessage(null);
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSendingCode(true);

    try {
      const response = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phoneNumber }),
      });

      const data = (await response.json()) as
        | { success: true }
        | { error: { message: string } };

      if (!response.ok || "error" in data) {
        setErrorMessage(
          "error" in data ? data.error.message : "Unable to send code.",
        );
        setSuccessMessage(null);
        return;
      }

      setSuccessMessage("Verification code sent.");
    } catch {
      setErrorMessage("Unable to send code.");
      setSuccessMessage(null);
    } finally {
      setIsSendingCode(false);
    }
  }

  async function handlePhoneSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!phoneNumber || !verificationCode) {
      setErrorMessage("Enter both phone number and verification code.");
      setSuccessMessage(null);
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsVerifyingCode(true);

    try {
      const verifyResponse = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phoneNumber,
          code: verificationCode,
        }),
      });

      const verifyData = (await verifyResponse.json()) as
        | { success: true; verificationToken: string }
        | { error: { message: string } };

      if (!verifyResponse.ok || "error" in verifyData) {
        setErrorMessage(
          "error" in verifyData
            ? verifyData.error.message
            : "Unable to verify code.",
        );
        if ("error" in verifyData && verifyData.error.message) {
          setErrorMessage(verifyData.error.message);
        } else {
          setErrorMessage("Invalid code.");
        }
        return;
      }

      const result = await signIn("phone-otp", {
        phoneNumber,
        verificationToken: verifyData.verificationToken,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setErrorMessage(result.error);
        return;
      }

      setSuccessMessage("Login successful.");
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setErrorMessage("Unable to verify code.");
    } finally {
      setIsVerifyingCode(false);
    }
  }

  return (
    <form
      onSubmit={handlePhoneSignIn}
      className={`rounded-3xl border p-6 shadow-sm ${
        enabled
          ? "border-black/10 bg-white"
          : "border-dashed border-black/15 bg-white/70"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-950">Phone login</h2>
          <p className="mt-2 text-sm text-gray-600">
            {enabled
              ? "Use a one-time SMS code to sign in without a password."
              : "Phone verification is not configured yet."}
          </p>
        </div>

        <button
          type="button"
          disabled={!enabled}
          className={`rounded-full px-4 py-2 text-sm font-medium ${
            enabled
              ? "bg-gray-950 text-white"
              : "bg-stone-200 text-stone-500"
          }`}
        >
          {enabled ? "Continue with Phone" : "Unavailable"}
        </button>
      </div>

      <p className="mt-2 text-sm text-gray-600">
        {enabled
          ? "Enter your phone number, receive an SMS code, and verify to sign in."
          : "Configure a supported SMS provider to enable phone login."}
      </p>

      <label className="mt-5 block">
        <span className="text-sm font-medium text-gray-700">Phone number</span>
        <input
          type="tel"
          value={phoneNumber}
          onChange={(event) => setPhoneNumber(event.target.value)}
          disabled={!enabled}
          className="mt-2 w-full rounded-2xl border border-black/10 px-4 py-3 text-base outline-none ring-0 disabled:cursor-not-allowed disabled:bg-stone-100"
          placeholder="+8613812345678"
          autoComplete="tel"
        />
      </label>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSendPhoneCode}
          disabled={!enabled || isSendingCode}
          className="rounded-full border border-black/10 px-5 py-3 text-sm font-medium text-gray-900 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 disabled:opacity-100"
        >
          {!enabled ? "Unavailable" : isSendingCode ? "Sending..." : "Send code"}
        </button>
      </div>

      <label className="mt-5 block">
        <span className="text-sm font-medium text-gray-700">Verification code</span>
        <input
          type="text"
          value={verificationCode}
          onChange={(event) => setVerificationCode(event.target.value)}
          disabled={!enabled}
          className="mt-2 w-full rounded-2xl border border-black/10 px-4 py-3 text-base outline-none ring-0 disabled:cursor-not-allowed disabled:bg-stone-100"
          placeholder="123456"
        />
      </label>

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

      <button
        type="submit"
        disabled={!enabled || isVerifyingCode}
        className="mt-5 rounded-full bg-gray-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 disabled:opacity-100"
      >
        {!enabled
          ? "Unavailable"
          : isVerifyingCode
            ? "Verifying..."
            : "Login"}
      </button>
    </form>
  );
}
