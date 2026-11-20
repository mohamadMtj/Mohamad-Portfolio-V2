import crypto from 'node:crypto';

// Fixed cryptographic parameters for Scrypt (as approved in Phase 2.12 architecture)
export const SCRYPT_PARAMS = {
  N: 16384,
  r: 8,
  p: 1,
  keylen: 64,
  maxmem: 32 * 1024 * 1024, // 32 MB safety limit for Scrypt working RAM (128*N*r = 16 MB required)
  saltBytes: 32,
};

// Canonical Base64 check: must round-trip cleanly without non-canonical padding or garbage
function isCanonicalBase64(str) {
  if (typeof str !== 'string' || str.length === 0) return false;
  // Standard Base64 characters and valid padding
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(str)) return false;
  // Length must be a multiple of 4
  if (str.length % 4 !== 0) return false;
  try {
    const buf = Buffer.from(str, 'base64');
    return buf.toString('base64') === str;
  } catch {
    return false;
  }
}

/**
 * Hash a password using Node.js crypto.scrypt
 * Output format: scrypt$N=16384,r=8,p=1,k=64$<salt_b64>$<derivedKey_b64>
 */
export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string');
  }

  const salt = crypto.randomBytes(SCRYPT_PARAMS.saltBytes);
  const derivedKey = await new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      SCRYPT_PARAMS.keylen,
      {
        N: SCRYPT_PARAMS.N,
        r: SCRYPT_PARAMS.r,
        p: SCRYPT_PARAMS.p,
        maxmem: SCRYPT_PARAMS.maxmem,
      },
      (err, derived) => {
        if (err) reject(err);
        else resolve(derived);
      }
    );
  });

  const saltB64 = salt.toString('base64');
  const derivedB64 = derivedKey.toString('base64');

  return `scrypt$N=${SCRYPT_PARAMS.N},r=${SCRYPT_PARAMS.r},p=${SCRYPT_PARAMS.p},k=${SCRYPT_PARAMS.keylen}$${saltB64}$${derivedB64}`;
}

/**
 * Verify a password against a stored formatted hash.
 * Malformed stored hash throws an error (classified as internal 500, never invalid credentials).
 */
export async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string') {
    return false;
  }
  if (typeof storedHash !== 'string' || storedHash.length === 0) {
    throw new Error('MALFORMED_STORED_HASH');
  }

  const parts = storedHash.split('$');
  // Format: "scrypt" $ "N=16384,r=8,p=1,k=64" $ "<salt_b64>" $ "<derivedKey_b64>"
  if (parts.length !== 4 || parts[0] !== 'scrypt') {
    throw new Error('MALFORMED_STORED_HASH');
  }

  const paramSegments = parts[1].split(',');
  const params = {};
  for (const seg of paramSegments) {
    const [k, v] = seg.split('=');
    if (!k || !v || !/^\d+$/.test(v)) {
      throw new Error('MALFORMED_STORED_HASH');
    }
    params[k] = parseInt(v, 10);
  }

  // Strict parameter validation matching canonical approved params
  if (
    params.N !== SCRYPT_PARAMS.N ||
    params.r !== SCRYPT_PARAMS.r ||
    params.p !== SCRYPT_PARAMS.p ||
    params.k !== SCRYPT_PARAMS.keylen
  ) {
    throw new Error('MALFORMED_STORED_HASH');
  }

  const saltB64 = parts[2];
  const derivedB64 = parts[3];

  if (!isCanonicalBase64(saltB64) || !isCanonicalBase64(derivedB64)) {
    throw new Error('MALFORMED_STORED_HASH');
  }

  const salt = Buffer.from(saltB64, 'base64');
  const expectedKey = Buffer.from(derivedB64, 'base64');

  if (salt.length !== SCRYPT_PARAMS.saltBytes || expectedKey.length !== SCRYPT_PARAMS.keylen) {
    throw new Error('MALFORMED_STORED_HASH');
  }

  const actualKey = await new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      params.k,
      {
        N: params.N,
        r: params.r,
        p: params.p,
        maxmem: SCRYPT_PARAMS.maxmem,
      },
      (err, derived) => {
        if (err) reject(err);
        else resolve(derived);
      }
    );
  });

  return crypto.timingSafeEqual(actualKey, expectedKey);
}

// Pre-generated static dummy hash used for unknown username timing equalization
// Salt: 32 bytes of zeros, Key: 64 bytes of zeros, valid canonical Scrypt string
const DUMMY_SALT_B64 = Buffer.alloc(32).toString('base64');
const DUMMY_KEY_B64 = Buffer.alloc(64).toString('base64');
const STATIC_DUMMY_HASH = `scrypt$N=${SCRYPT_PARAMS.N},r=${SCRYPT_PARAMS.r},p=${SCRYPT_PARAMS.p},k=${SCRYPT_PARAMS.keylen}$${DUMMY_SALT_B64}$${DUMMY_KEY_B64}`;

/**
 * Execute dummy Scrypt verification for unknown usernames to mitigate timing side channels.
 */
export async function verifyDummyPassword(password) {
  try {
    await verifyPassword(typeof password === 'string' ? password : '', STATIC_DUMMY_HASH);
  } catch {
    // Expected to return false without throwing
  }
  return false;
}

/**
 * Generate 32 cryptographically secure random bytes for raw session token (hex encoded, 64 chars).
 */
export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash raw session token using SHA-256 for database storage.
 */
export function hashSessionToken(rawToken) {
  if (typeof rawToken !== 'string' || rawToken.length === 0) {
    throw new TypeError('Session token must be a non-empty string');
  }
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}
