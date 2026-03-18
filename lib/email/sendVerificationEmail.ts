import { promises as dns } from "node:dns";
import net from "node:net";
import nodemailer from "nodemailer";
import { appLogger } from "@/lib/services/logger";

const SMTP_CONNECTION_TIMEOUT_MS = 5_000;
const SMTP_GREETING_TIMEOUT_MS = 10_000;
const SMTP_SOCKET_TIMEOUT_MS = 15_000;
const DEFAULT_HOST_ATTEMPTS = 2;

const retryableSmtpErrorCodes = new Set([
  "ECONNECTION",
  "ECONNREFUSED",
  "EDNS",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "ESOCKET",
  "ETIMEDOUT",
]);

const preferredTransportHosts = new Map<string, string>();

type EmailServerConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
};

function hasConfiguredEnv(value: string | undefined) {
  if (!value) {
    return false;
  }

  const normalized = value.trim();

  if (!normalized) {
    return false;
  }

  const placeholderMarkers = ["replace-with", "example.com", "smtp-user"];

  return !placeholderMarkers.some((marker) => normalized.includes(marker));
}

function getEmailServerConfig(): EmailServerConfig | null {
  const host = process.env.EMAIL_SERVER_HOST;
  const port = process.env.EMAIL_SERVER_PORT;
  const user = process.env.EMAIL_SERVER_USER;
  const password = process.env.EMAIL_SERVER_PASSWORD;
  const from = process.env.EMAIL_FROM;

  if (
    !hasConfiguredEnv(host) ||
    !hasConfiguredEnv(port) ||
    !hasConfiguredEnv(user) ||
    !hasConfiguredEnv(password) ||
    !hasConfiguredEnv(from)
  ) {
    return null;
  }

  const parsedPort = Number(port);

  if (!Number.isFinite(parsedPort)) {
    return null;
  }

  return {
    host: host as string,
    port: parsedPort,
    user: user as string,
    password: password as string,
    from: from as string,
  };
}

export function isEmailServerConfigured() {
  return Boolean(getEmailServerConfig());
}

function createTransportConfig(
  config: EmailServerConfig,
  hostOverride?: string,
) {
  const host = hostOverride ?? config.host;

  return {
    host,
    port: config.port,
    secure: config.port === 465,
    connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
    greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
    socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
    auth: {
      user: config.user,
      pass: config.password,
    },
    ...(hostOverride && net.isIP(host) !== 0
      ? {
          tls: {
            servername: config.host,
          },
        }
      : {}),
  };
}

function shouldRetryWithAnotherHost(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const code =
    "code" in error ? String((error as NodeJS.ErrnoException).code ?? "") : "";

  return (
    retryableSmtpErrorCodes.has(code) ||
    error.message.includes("Connection timeout")
  );
}

function addUniqueHost(candidates: string[], host: string | null | undefined) {
  if (!host || candidates.includes(host)) {
    return;
  }

  candidates.push(host);
}

async function resolveSystemReachableHosts(host: string) {
  if (net.isIP(host) !== 0) {
    return [host];
  }

  const candidates: string[] = [];

  try {
    const ipv6Preferred = await dns.lookup(host, {
      all: true,
      family: 6,
    });

    for (const entry of ipv6Preferred) {
      addUniqueHost(candidates, entry.address);
    }
  } catch {
    // Ignore and continue to the generic lookup fallback.
  }

  try {
    const genericLookup = await dns.lookup(host, {
      all: true,
    });

    for (const entry of genericLookup) {
      addUniqueHost(candidates, entry.address);
    }
  } catch {
    // Ignore and fall back to the hostname itself.
  }

  return candidates;
}

async function resolveDnsRecordHosts(host: string) {
  if (net.isIP(host) !== 0) {
    return [host];
  }

  const candidates: string[] = [];

  try {
    const ipv4Hosts = await dns.resolve4(host);

    for (const ipv4Host of ipv4Hosts) {
      addUniqueHost(candidates, ipv4Host);
    }
  } catch {
    // Ignore IPv4 DNS record lookup failures.
  }

  try {
    const ipv6Hosts = await dns.resolve6(host);

    for (const ipv6Host of ipv6Hosts) {
      addUniqueHost(candidates, ipv6Host);
    }
  } catch {
    // Ignore IPv6 DNS record lookup failures.
  }

  return candidates;
}

async function getTransportHostCandidates(host: string) {
  const candidates: string[] = [];

  addUniqueHost(candidates, preferredTransportHosts.get(host));

  const reachableHosts = await resolveSystemReachableHosts(host);

  for (const reachableHost of reachableHosts) {
    addUniqueHost(candidates, reachableHost);
  }

  const dnsRecordHosts = await resolveDnsRecordHosts(host);

  for (const dnsRecordHost of dnsRecordHosts) {
    addUniqueHost(candidates, dnsRecordHost);
  }

  addUniqueHost(candidates, host);

  return candidates;
}

function buildTransportAttempts(host: string, candidates: string[]) {
  const attempts = candidates.map((candidate) => ({
    host: candidate,
    isDefaultHost: candidate === host,
  }));

  for (let attempt = 1; attempt < DEFAULT_HOST_ATTEMPTS; attempt += 1) {
    attempts.push({
      host,
      isDefaultHost: true,
    });
  }

  return attempts;
}

async function deliverVerificationEmail(
  config: EmailServerConfig,
  email: string,
  code: string,
  hostOverride?: string,
) {
  const transporter = nodemailer.createTransport(
    createTransportConfig(config, hostOverride),
  );

  return transporter.sendMail({
    from: config.from,
    to: email,
    subject: "Opinion Market Verification Code",
    text: `Your verification code is:\n\n${code}\n\nIt expires in 10 minutes.`,
    html: `<p>Your verification code is:</p><p><strong>${code}</strong></p><p>It expires in 10 minutes.</p>`,
  });
}

export async function sendVerificationEmail(email: string, code: string) {
  const config = getEmailServerConfig();

  if (!config) {
    appLogger.error("email_verification_config_missing", {
      email,
    });
    throw new Error("SMTP email is not configured.");
  }

  const transportHosts = await getTransportHostCandidates(config.host);
  const transportAttempts = buildTransportAttempts(config.host, transportHosts);
  let lastError: unknown = null;

  for (
    let attemptIndex = 0;
    attemptIndex < transportAttempts.length;
    attemptIndex += 1
  ) {
    const transportAttempt = transportAttempts[attemptIndex];
    const transportHost = transportAttempt.host;
    const isOverrideHost = !transportAttempt.isDefaultHost;

    try {
      const info = await deliverVerificationEmail(
        config,
        email,
        code,
        isOverrideHost ? transportHost : undefined,
      );

      if (isOverrideHost) {
        preferredTransportHosts.set(config.host, transportHost);
      } else {
        preferredTransportHosts.delete(config.host);
      }

      appLogger.info("email_verification_sent", {
        email,
        messageId: info.messageId,
        transportHost,
        fallback: isOverrideHost ? "preferred_host" : "default",
        attempt: attemptIndex + 1,
      });

      return info;
    } catch (error) {
      lastError = error;

      if (
        preferredTransportHosts.get(config.host) === transportHost &&
        shouldRetryWithAnotherHost(error)
      ) {
        preferredTransportHosts.delete(config.host);
      }

      const hasAnotherCandidate = attemptIndex < transportAttempts.length - 1;

      if (hasAnotherCandidate && shouldRetryWithAnotherHost(error)) {
        appLogger.warn("email_verification_retrying_transport", {
          email,
          host: config.host,
          transportHost,
          attempt: attemptIndex + 1,
          message: error instanceof Error ? error.message : "Unknown error",
        });
        continue;
      }

      break;
    }
  }

  appLogger.error("email_verification_send_failed", {
    email,
    message:
      lastError instanceof Error
        ? lastError.message
        : "Unknown email transport error",
    transportHost:
      transportAttempts[transportAttempts.length - 1]?.host ?? config.host,
  });
  throw lastError;
}
