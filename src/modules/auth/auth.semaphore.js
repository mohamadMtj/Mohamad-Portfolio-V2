/**
 * Strict Immediate-Rejection Semaphore with Idempotent Release Guard.
 */
export class ImmediateSemaphore {
  constructor(name, maxCapacity) {
    this.name = name;
    this.maxCapacity = maxCapacity;
    this.current = 0;
  }

  get active() {
    return this.current;
  }

  /**
   * Acquire a permit. If at or above capacity, immediately rejects with an error.
   * Returns an idempotent release function.
   */
  acquire() {
    if (this.current >= this.maxCapacity) {
      return Promise.reject(new Error(`${this.name}_CAPACITY_EXCEEDED`));
    }

    this.current++;
    let released = false;

    const release = () => {
      if (released) return;
      released = true;
      if (this.current > 0) {
        this.current--;
      }
    };

    return Promise.resolve(release);
  }
}

/**
 * Strict integer parser for semaphore environment variables.
 * Fails fast at startup if configuration is non-integer or outside allowable range.
 */
export function parseSemaphoreCapacity(envName, defaultValue, minVal, maxVal) {
  const raw = process.env[envName];
  if (raw === undefined || raw === null || raw.trim() === '') {
    return defaultValue;
  }

  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new Error(
      `[config] Invalid ${envName}: "${raw}". Value must be a positive decimal integer between ${minVal} and ${maxVal}.`
    );
  }

  const parsed = parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < minVal || parsed > maxVal) {
    throw new Error(
      `[config] Invalid ${envName}: "${raw}". Allowed range is [${minVal}, ${maxVal}] (local-first v1 policy).`
    );
  }

  return parsed;
}

// ── Ingress Semaphore: bounds concurrent request bodies being streamed ────────
// Default: 16, Maximum: 16, Range: [1, 16]
const ingressCapacity = parseSemaphoreCapacity('MAX_ACTIVE_INGRESS_REQUESTS', 16, 1, 16);
export const bodyIngressSemaphore = new ImmediateSemaphore('INGRESS', ingressCapacity);

// ── Login Semaphore: bounds concurrent Scrypt and DB authentication flows ─────
// Default: 8, Maximum: 8, Range: [1, 8]
const loginCapacity = parseSemaphoreCapacity('MAX_ACTIVE_LOGINS', 8, 1, 8);
export const globalLoginSemaphore = new ImmediateSemaphore('LOGIN', loginCapacity);
