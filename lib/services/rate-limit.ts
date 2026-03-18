type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const rateLimitStore = new Map<string, RateLimitEntry>();

function checkRateLimit(key: string, windowMs: number, maxRequests: number) {
  const now = Date.now();
  const current = rateLimitStore.get(key);

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });

    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetAt: now + windowMs,
    };
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: current.resetAt,
    };
  }

  current.count += 1;
  rateLimitStore.set(key, current);

  return {
    allowed: true,
    remaining: maxRequests - current.count,
    resetAt: current.resetAt,
  };
}

export function checkVoteRateLimit(key: string) {
  return checkRateLimit(`vote:${key}`, 60_000, 10);
}

export function checkOtpSendRateLimit(key: string) {
  return checkRateLimit(`otp-send:${key}`, 60_000, 3);
}

export function checkOtpVerifyRateLimit(key: string) {
  return checkRateLimit(`otp-verify:${key}`, 5 * 60_000, 5);
}
