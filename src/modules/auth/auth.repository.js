import { prisma } from '../../lib/prisma.js';
import { IP_SENTINEL_UNKNOWN } from './auth.ip.js';

export const authRepository = {
  /**
   * Find admin record by normalized lowercase username.
   */
  async findAdminByUsername(normalizedUsername, tx = prisma) {
    return tx.admin.findUnique({
      where: { username: normalizedUsername },
    });
  },

  /**
   * Count failed login attempts within the sliding window.
   * - Development: username-only counter.
   * - Production with known IP: username + IP counter, and global IP counter.
   * - Production with unknown IP: username-only counter (never counts sentinel 'unknown' globally).
   */
  async countFailedAttempts(
    { attemptedUsername, ipAddress, windowMinutes = 15, isProduction = false },
    tx = prisma
  ) {
    const since = new Date(Date.now() - windowMinutes * 60 * 1000);

    if (!isProduction) {
      const userFailures = await tx.loginAttempt.count({
        where: {
          attemptedUsername,
          isSuccess: false,
          createdAt: { gte: since },
        },
      });
      return { userFailures, ipFailures: 0 };
    }

    if (ipAddress && ipAddress !== IP_SENTINEL_UNKNOWN) {
      const [userIpFailures, globalIpFailures] = await Promise.all([
        tx.loginAttempt.count({
          where: {
            attemptedUsername,
            ipAddress,
            isSuccess: false,
            createdAt: { gte: since },
          },
        }),
        tx.loginAttempt.count({
          where: {
            ipAddress,
            isSuccess: false,
            createdAt: { gte: since },
          },
        }),
      ]);
      return { userFailures: userIpFailures, ipFailures: globalIpFailures };
    }

    // Production with unknown IP: username-only counter
    const userFailures = await tx.loginAttempt.count({
      where: {
        attemptedUsername,
        isSuccess: false,
        createdAt: { gte: since },
      },
    });
    return { userFailures, ipFailures: 0 };
  },

  /**
   * Record a failed login attempt in login_attempts.
   */
  async recordFailedAttempt(
    { adminId = null, attemptedUsername, ipAddress, userAgent = null, reason },
    tx = prisma
  ) {
    return tx.loginAttempt.create({
      data: {
        adminId,
        attemptedUsername,
        ipAddress: ipAddress || IP_SENTINEL_UNKNOWN,
        userAgent: userAgent || null,
        isSuccess: false,
        reason: reason || null,
      },
    });
  },

  /**
   * Atomically create successful login attempt, update admin.lastLoginAt,
   * and create session with hashed token inside a single transaction.
   */
  async recordSuccessfulLogin({
    adminId,
    attemptedUsername,
    ipAddress,
    userAgent = null,
    hashedToken,
    expiresAt,
  }) {
    return prisma.$transaction(async (tx) => {
      // 1. Create successful login attempt record
      const attempt = await tx.loginAttempt.create({
        data: {
          adminId,
          attemptedUsername,
          ipAddress: ipAddress || IP_SENTINEL_UNKNOWN,
          userAgent: userAgent || null,
          isSuccess: true,
        },
      });

      // 2. Update Admin lastLoginAt
      const updatedAdmin = await tx.admin.update({
        where: { id: adminId },
        data: { lastLoginAt: new Date() },
      });

      // 3. Create Session with hashed token
      const session = await tx.session.create({
        data: {
          token: hashedToken,
          adminId,
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
          expiresAt,
        },
      });

      return { attempt, updatedAdmin, session };
    });
  },

  /**
   * Find an active session by its hashed token.
   * Ensures session exists, is unexpired, and associated admin is active.
   */
  async findActiveSession(hashedToken, tx = prisma) {
    const session = await tx.session.findUnique({
      where: { token: hashedToken },
      include: {
        admin: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });

    if (!session) return null;
    if (session.expiresAt <= new Date()) return null;
    if (!session.admin || !session.admin.isActive) return null;

    return session;
  },

  /**
   * Delete session by hashed token.
   */
  async deleteSession(hashedToken, tx = prisma) {
    try {
      await tx.session.delete({
        where: { token: hashedToken },
      });
      return true;
    } catch (e) {
      if (e.code === 'P2025') {
        return false;
      }
      throw e;
    }
  },
};
