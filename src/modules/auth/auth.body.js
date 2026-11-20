export const MAX_BODY_BYTES = 4096;
export const BODY_READ_TIMEOUT_MS = 5000;

/**
 * Strict bounded JSON body ingestion using Web Streams (Approach B).
 *
 * - Maximum body limit: 4096 bytes.
 * - Total read deadline: 5000 ms.
 * - Single fixed-size 4096-byte Uint8Array buffer (avoids intermediate chunk-array allocations).
 * - On overflow (> 4096 bytes): stops reading immediately, does NOT call reader.cancel(),
 *   releases reader lock in finally, and returns 413 with Connection: close.
 * - On timeout: pending readPromise.catch(() => {}) absorbs ERR_INVALID_STATE on releaseLock,
 *   releases reader lock, and returns 408 with Connection: close.
 * - On disconnect/abort: caught cleanly, lock released in finally.
 * - Strict fatal UTF-8 decoding and JSON object validation.
 */
export async function readAndValidateJsonBody(request, maxBytes = MAX_BODY_BYTES, timeoutMs = BODY_READ_TIMEOUT_MS) {
  if (!request || !request.body) {
    return {
      ok: false,
      status: 400,
      error: 'Missing request body',
    };
  }

  // Pre-allocate fixed 4096-byte application buffer to avoid chunk copies
  const buffer = new Uint8Array(maxBytes);
  let totalBytes = 0;
  let overflow = false;

  const reader = request.body.getReader();

  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('BODY_TIMEOUT'));
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();
  });

  try {
    while (true) {
      const readPromise = reader.read();
      // Attach silent rejection handler to absorb ERR_INVALID_STATE if reader is released on timeout
      readPromise.catch(() => {});

      const result = await Promise.race([readPromise, timeoutPromise]);
      const { done, value } = result;

      if (done) {
        break;
      }

      if (value && value.length > 0) {
        if (totalBytes + value.length > maxBytes) {
          overflow = true;
          // Approach B: Break immediately upon exceeding boundary.
          // Do NOT call reader.cancel() - avoid tearing down socket before response can flush.
          break;
        }
        buffer.set(value, totalBytes);
        totalBytes += value.length;
      }
    }
  } catch (err) {
    if (err.message === 'BODY_TIMEOUT') {
      return {
        ok: false,
        status: 408,
        error: 'Request Timeout',
        headers: { 'Connection': 'close' },
      };
    }
    // Stream aborted or client disconnected
    return {
      ok: false,
      status: 400,
      error: 'Stream error or client disconnect',
    };
  } finally {
    clearTimeout(timer);
    try {
      reader.releaseLock();
    } catch {
      // Safe absorption if reader was already released
    }
  }

  if (overflow) {
    return {
      ok: false,
      status: 413,
      error: 'Payload Too Large',
      headers: { 'Connection': 'close' },
    };
  }

  if (totalBytes === 0) {
    return {
      ok: false,
      status: 400,
      error: 'Request body cannot be empty',
    };
  }

  // View only the bytes actually received
  const receivedView = buffer.subarray(0, totalBytes);

  let rawString;
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    rawString = decoder.decode(receivedView);
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Invalid UTF-8 encoding',
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawString);
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON payload',
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON object',
    };
  }

  return {
    ok: true,
    data: parsed,
  };
}
