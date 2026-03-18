type LogLevel = "info" | "warn" | "error";

type LogPayload = Record<string, unknown>;

const RECOVERABLE_AUTH_MARKERS = [
  "JWT_SESSION_ERROR",
  "JWEDecryptionFailed",
  "decryption operation failed",
];

function collectLogStrings(value: unknown, seen = new WeakSet<object>()): string[] {
  if (value == null) {
    return [];
  }

  if (typeof value === "string") {
    return [value];
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return [String(value)];
  }

  if (value instanceof Error) {
    return [
      value.name,
      value.message,
      ...collectLogStrings(value.cause, seen),
    ];
  }

  if (Array.isArray(value)) {
    return value.flatMap((entry) => collectLogStrings(entry, seen));
  }

  if (typeof value === "object") {
    if (seen.has(value)) {
      return [];
    }

    seen.add(value);

    return Object.values(value as Record<string, unknown>).flatMap((entry) =>
      collectLogStrings(entry, seen),
    );
  }

  return [];
}

export function isRecoverableAuthError(value: unknown) {
  const haystack = collectLogStrings(value)
    .join(" ")
    .toLowerCase();

  return RECOVERABLE_AUTH_MARKERS.some((marker) =>
    haystack.includes(marker.toLowerCase()),
  );
}

function write(level: LogLevel, event: string, payload: LogPayload) {
  const effectiveLevel =
    level === "error" && isRecoverableAuthError({ event, payload })
      ? "warn"
      : level;
  const entry = {
    timestamp: new Date().toISOString(),
    level: effectiveLevel,
    event,
    ...payload,
  };

  const message = JSON.stringify(entry);

  if (effectiveLevel === "error") {
    console.error(message);
    return;
  }

  if (effectiveLevel === "warn") {
    console.warn(message);
    return;
  }

  console.log(message);
}

export const appLogger = {
  info(event: string, payload: LogPayload = {}) {
    write("info", event, payload);
  },
  warn(event: string, payload: LogPayload = {}) {
    write("warn", event, payload);
  },
  error(event: string, payload: LogPayload = {}) {
    write("error", event, payload);
  },
};
