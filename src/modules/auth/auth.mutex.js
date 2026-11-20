/**
 * Bounded Keyed Mutex with FIFO Queuing, Generation-Based Ownership,
 * and Deterministic Multi-Key Lexicographical Ordering.
 */
export class BoundedKeyedMutex {
  constructor(maxWaiters = 2) {
    this.maxWaiters = maxWaiters;
    this.locks = new Map();
  }

  /**
   * Acquire lock for a single key.
   * - If lock is free, acquires immediately.
   * - If lock is held and waiters < maxWaiters, queues in FIFO order.
   * - If waiters >= maxWaiters, rejects immediately with CONCURRENCY_LIMIT_EXCEEDED.
   * Returns an idempotent release function.
   */
  acquire(key) {
    if (typeof key !== 'string' || key.length === 0) {
      return Promise.reject(new TypeError('Mutex key must be a non-empty string'));
    }

    let entry = this.locks.get(key);
    if (!entry) {
      entry = { active: false, generation: 0, waiters: [] };
      this.locks.set(key, entry);
    }

    if (!entry.active) {
      entry.active = true;
      entry.generation++;
      return Promise.resolve(this._createRelease(key, entry.generation));
    }

    if (entry.waiters.length >= this.maxWaiters) {
      return Promise.reject(new Error('CONCURRENCY_LIMIT_EXCEEDED'));
    }

    return new Promise((resolve, reject) => {
      entry.waiters.push({ resolve, reject });
    });
  }

  _createRelease(key, generation) {
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this._release(key, generation);
    };
  }

  _release(key, expectedGen) {
    const entry = this.locks.get(key);
    if (!entry) return;

    // Stale generation protection: ignore release if generation doesn't match current owner
    if (entry.generation !== expectedGen) {
      return;
    }

    if (entry.waiters.length > 0) {
      const next = entry.waiters.shift();
      entry.generation++;
      const nextGen = entry.generation;
      next.resolve(this._createRelease(key, nextGen));
    } else {
      entry.active = false;
      this.locks.delete(key);
    }
  }

  /**
   * Acquire multiple keys in strict lexicographical order, run the task,
   * and release all acquired locks in reverse order in a finally block.
   */
  async runExclusive(keys, task) {
    if (!Array.isArray(keys) || keys.length === 0) {
      throw new TypeError('Keys must be a non-empty array of strings');
    }
    if (typeof task !== 'function') {
      throw new TypeError('Task must be a function');
    }

    // Deduplicate and sort keys lexicographically to prevent deadlocks
    const sortedKeys = Array.from(new Set(keys)).sort();
    const releases = [];

    try {
      for (const k of sortedKeys) {
        const releaseFn = await this.acquire(k);
        releases.push(releaseFn);
      }
      return await task();
    } finally {
      // Release acquired locks in reverse order of acquisition
      for (let i = releases.length - 1; i >= 0; i--) {
        try {
          releases[i]();
        } catch {
          // Guard against any unexpected error in release
        }
      }
    }
  }

  /**
   * Helper to inspect internal lock state for tests.
   */
  _getLockInfo(key) {
    const entry = this.locks.get(key);
    if (!entry) return null;
    return {
      active: entry.active,
      generation: entry.generation,
      waitersCount: entry.waiters.length,
    };
  }
}

// Global keyed mutex for authentication rate-limiting and user serialization
export const loginMutex = new BoundedKeyedMutex(2);
