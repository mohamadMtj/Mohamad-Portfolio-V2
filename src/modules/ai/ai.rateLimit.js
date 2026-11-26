/**
 * Conservative single-instance sliding-window rate limiter & concurrency guard
 * for the public AI chat endpoint.
 *
 * DEPLOYMENT LIMITATION NOTE:
 * In-memory Maps are scoped to a single Node.js process and reset on restart.
 * In a multi-instance cluster or serverless deployment without shared Redis,
 * limits are enforced per instance rather than globally across instances.
 * Paid external rate-limit infrastructure (e.g., paid Redis) is intentionally
 * omitted to keep this deployment strictly zero-cost / Free-Tier only.
 */

const SHORT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const LONG_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const MAX_IP_REQUESTS_SHORT = 12;
const MAX_IP_REQUESTS_LONG = 40;
const MAX_SESSION_REQUESTS_SHORT = 10;

const MAX_CONCURRENT_PER_IP = 2;
const MAX_CONCURRENT_PER_SESSION = 1;
const MAX_STORE_ENTRIES = 2000;

const ipWindowStore = new Map();
const sessionWindowStore = new Map();
const activeIpStreams = new Map();
const activeSessionStreams = new Map();

function pruneWindowStore(store, windowMs, now) {
  if (store.size <= MAX_STORE_ENTRIES) return;
  for (const [key, timestamps] of store.entries()) {
    const valid = timestamps.filter((t) => now - t < windowMs);
    if (valid.length === 0) {
      store.delete(key);
    } else {
      store.set(key, valid);
    }
  }
}

function checkWindow(store, key, windowMs, maxAllowed, now) {
  const timestamps = store.get(key) || [];
  const recent = timestamps.filter((t) => now - t < windowMs);
  if (recent.length >= maxAllowed) {
    const oldest = recent[0];
    const retryAfter = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return { limited: true, retryAfter, recent };
  }
  return { limited: false, retryAfter: 0, recent };
}

function recordTimestamp(store, key, recent, now) {
  store.set(key, [...recent, now]);
}

/**
 * Checks rate limits and acquires a concurrency slot for an AI request.
 * Returns a release function to call when the stream/request finishes.
 *
 * @param {{ ipKey: string, sessionKey?: string|null }} params
 * @returns {{ allowed: boolean, reason?: "RATE_LIMITED"|"CONCURRENT_LIMIT", retryAfter?: number, release: () => void }}
 */
export function acquireAiRateLimitSlot({ ipKey, sessionKey = null }) {
  const now = Date.now();
  const safeIp = ipKey || "unknown";
  const safeSession = sessionKey ? `sess:${sessionKey}` : null;

  pruneWindowStore(ipWindowStore, LONG_WINDOW_MS, now);
  pruneWindowStore(sessionWindowStore, SHORT_WINDOW_MS, now);

  // 1. Concurrency guard
  const currentIpActive = activeIpStreams.get(safeIp) || 0;
  if (currentIpActive >= MAX_CONCURRENT_PER_IP) {
    return { allowed: false, reason: "CONCURRENT_LIMIT", retryAfter: 3, release: () => {} };
  }
  if (safeSession) {
    const currentSessActive = activeSessionStreams.get(safeSession) || 0;
    if (currentSessActive >= MAX_CONCURRENT_PER_SESSION) {
      return { allowed: false, reason: "CONCURRENT_LIMIT", retryAfter: 3, release: () => {} };
    }
  }

  // 2. Sliding-window rate limit checks
  const ipLong = checkWindow(ipWindowStore, safeIp, LONG_WINDOW_MS, MAX_IP_REQUESTS_LONG, now);
  if (ipLong.limited) {
    return { allowed: false, reason: "RATE_LIMITED", retryAfter: ipLong.retryAfter, release: () => {} };
  }

  const ipShort = checkWindow(ipWindowStore, safeIp, SHORT_WINDOW_MS, MAX_IP_REQUESTS_SHORT, now);
  if (ipShort.limited) {
    return { allowed: false, reason: "RATE_LIMITED", retryAfter: ipShort.retryAfter, release: () => {} };
  }

  let sessShortRecent = [];
  if (safeSession) {
    const sessShort = checkWindow(sessionWindowStore, safeSession, SHORT_WINDOW_MS, MAX_SESSION_REQUESTS_SHORT, now);
    if (sessShort.limited) {
      return { allowed: false, reason: "RATE_LIMITED", retryAfter: sessShort.retryAfter, release: () => {} };
    }
    sessShortRecent = sessShort.recent;
  }

  // 3. Record usage and increment active counters
  recordTimestamp(ipWindowStore, safeIp, ipLong.recent, now);
  if (safeSession) {
    recordTimestamp(sessionWindowStore, safeSession, sessShortRecent, now);
  }

  activeIpStreams.set(safeIp, currentIpActive + 1);
  if (safeSession) {
    activeSessionStreams.set(safeSession, (activeSessionStreams.get(safeSession) || 0) + 1);
  }

  let released = false;
  const release = () => {
    if (released) return;
    released = true;

    const ipCount = activeIpStreams.get(safeIp) || 0;
    if (ipCount <= 1) activeIpStreams.delete(safeIp);
    else activeIpStreams.set(safeIp, ipCount - 1);

    if (safeSession) {
      const sessCount = activeSessionStreams.get(safeSession) || 0;
      if (sessCount <= 1) activeSessionStreams.delete(safeSession);
      else activeSessionStreams.set(safeSession, sessCount - 1);
    }
  };

  return { allowed: true, release };
}

/**
 * Resets in-memory rate-limit state (for unit tests only).
 */
export function __resetAiRateLimitsForTests() {
  ipWindowStore.clear();
  sessionWindowStore.clear();
  activeIpStreams.clear();
  activeSessionStreams.clear();
}
