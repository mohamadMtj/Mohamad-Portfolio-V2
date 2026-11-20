import { authRepository } from './auth.repository.js';
import {
  verifyPassword,
  verifyDummyPassword,
  generateSessionToken,
  hashSessionToken,
} from './auth.crypto.js';

const RATE_LIMIT_USER_MAX = 5;      // 5 failed attempts permitted; 6th blocked
const RATE_LIMIT_GLOBAL_IP_MAX = 10; // 10 failed attempts permitted; 11th blocked
const RATE_LIMIT_WINDOW_MINUTES = 15;

export const authService = {
  /**
   * Coordinate authentication workflow:
   * 1. Check sliding-window rate limit counters.
   * 2. Lookup Admin account.
   * 3. Equalize timing for unknown users with verifyDummyPassword.
   * 4. Verify password with Scrypt.
   * 5. Atomically create session and record login attempt.
   */
  async attemptLogin({ normalizedUsername, password, ip, userAgent }) {
    const isProduction = process.env.NODE_ENV === 'production';

    // ── Step 1: Rate Limiting Pre-Check ──────────────────────────────────────
    const { userFailures, ipFailures } = await authRepository.countFailedAttempts({
      attemptedUsername: normalizedUsername,
      ipAddress: ip,
      windowMinutes: RATE_LIMIT_WINDOW_MINUTES,
      isProduction,
    });

    if (userFailures >= RATE_LIMIT_USER_MAX || ipFailures >= RATE_LIMIT_GLOBAL_IP_MAX) {
      // Blocked requests do NOT insert new LoginAttempt records
      return { ok: false, code: 'RATE_LIMITED' };
    }

    // ── Step 2: Lookup Admin Account ─────────────────────────────────────────
    let admin;
    try {
      admin = await authRepository.findAdminByUsername(normalizedUsername);
    } catch (e) {
      console.error('[auth] Database error during admin lookup:', { code: e.code || 'DB_ERROR' });
      return { ok: false, code: 'INTERNAL_ERROR' };
    }

    // ── Step 3: Handle Unknown User ──────────────────────────────────────────
    if (!admin) {
      // Execute dummy Scrypt operation to equalize timing
      await verifyDummyPassword(password);
      await authRepository.recordFailedAttempt({
        adminId: null,
        attemptedUsername: normalizedUsername,
        ipAddress: ip,
        userAgent,
        reason: 'USER_NOT_FOUND',
      });
      return { ok: false, code: 'INVALID_CREDENTIALS' };
    }

    // ── Step 4: Handle Inactive Account ──────────────────────────────────────
    if (!admin.isActive) {
      await authRepository.recordFailedAttempt({
        adminId: admin.id,
        attemptedUsername: normalizedUsername,
        ipAddress: ip,
        userAgent,
        reason: 'ACCOUNT_INACTIVE',
      });
      return { ok: false, code: 'ACCOUNT_INACTIVE' };
    }

    // ── Step 5: Cryptographic Password Verification ──────────────────────────
    let isMatch = false;
    try {
      isMatch = await verifyPassword(password, admin.passwordHash);
    } catch (e) {
      // Malformed stored hash or cryptographic error: report as INTERNAL_ERROR (500), never INVALID_CREDENTIALS
      console.error('[auth] Stored password hash verification failure:', { error: e.message });
      return { ok: false, code: 'INTERNAL_ERROR' };
    }

    if (!isMatch) {
      await authRepository.recordFailedAttempt({
        adminId: admin.id,
        attemptedUsername: normalizedUsername,
        ipAddress: ip,
        userAgent,
        reason: 'PASSWORD_MISMATCH',
      });
      return { ok: false, code: 'INVALID_CREDENTIALS' };
    }

    // ── Step 6: Atomic Session Creation & Successful Attempt Record ──────────
    const rawToken = generateSessionToken();
    const hashedToken = hashSessionToken(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // Fixed 24h lifetime

    try {
      await authRepository.recordSuccessfulLogin({
        adminId: admin.id,
        attemptedUsername: normalizedUsername,
        ipAddress: ip,
        userAgent,
        hashedToken,
        expiresAt,
      });
    } catch (e) {
      console.error('[auth] Failed to record successful session in transaction:', {
        code: e.code || 'DB_ERROR',
      });
      return { ok: false, code: 'INTERNAL_ERROR' };
    }

    return {
      ok: true,
      rawToken,
      admin: {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      },
    };
  },

  /**
   * Validate a raw session token received from the session_id cookie.
   */
  async validateSession(rawToken) {
    if (typeof rawToken !== 'string' || rawToken.length === 0) {
      return null;
    }

    try {
      const hashedToken = hashSessionToken(rawToken);
      const session = await authRepository.findActiveSession(hashedToken);
      if (!session) return null;

      return {
        session,
        admin: session.admin,
      };
    } catch (e) {
      console.error('[auth] Session validation error:', { code: e.code || 'DB_ERROR' });
      return null;
    }
  },

  /**
   * Invalidate / delete an active session by raw session token.
   */
  async logout(rawToken) {
    if (typeof rawToken !== 'string' || rawToken.length === 0) {
      return true;
    }

    try {
      const hashedToken = hashSessionToken(rawToken);
      await authRepository.deleteSession(hashedToken);
      return true;
    } catch (e) {
      console.error('[auth] Session deletion error during logout:', { code: e.code || 'DB_ERROR' });
      return false;
    }
  },
};
