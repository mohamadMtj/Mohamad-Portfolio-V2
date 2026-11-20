import test from 'node:test';
import assert from 'node:assert/strict';
import { authService } from '../src/modules/auth/auth.service.js';
import { authRepository } from '../src/modules/auth/auth.repository.js';
import { hashPassword } from '../src/modules/auth/auth.crypto.js';

test('auth.service - Rate-limiting blocks 6th attempt without creating new loginAttempt record', async () => {
  const origCount = authRepository.countFailedAttempts;
  const origRecord = authRepository.recordFailedAttempt;
  let recordCalled = false;

  try {
    authRepository.countFailedAttempts = async () => ({ userFailures: 5, ipFailures: 0 });
    authRepository.recordFailedAttempt = async () => {
      recordCalled = true;
    };

    const res = await authService.attemptLogin({
      normalizedUsername: 'testadmin',
      password: 'anyPassword',
      ip: '127.0.0.1',
      userAgent: 'test-agent',
    });

    assert.equal(res.ok, false);
    assert.equal(res.code, 'RATE_LIMITED');
    assert.equal(recordCalled, false, 'Rate-limited request must NOT record a new login attempt');
  } finally {
    authRepository.countFailedAttempts = origCount;
    authRepository.recordFailedAttempt = origRecord;
  }
});

test('auth.service - Unknown username triggers dummy Scrypt and records failure', async () => {
  const origCount = authRepository.countFailedAttempts;
  const origFind = authRepository.findAdminByUsername;
  const origRecord = authRepository.recordFailedAttempt;
  let recordedReason = null;

  try {
    authRepository.countFailedAttempts = async () => ({ userFailures: 0, ipFailures: 0 });
    authRepository.findAdminByUsername = async () => null;
    authRepository.recordFailedAttempt = async ({ reason }) => {
      recordedReason = reason;
    };

    const res = await authService.attemptLogin({
      normalizedUsername: 'nonexistent',
      password: 'password123',
      ip: '127.0.0.1',
    });

    assert.equal(res.ok, false);
    assert.equal(res.code, 'INVALID_CREDENTIALS');
    assert.equal(recordedReason, 'USER_NOT_FOUND');
  } finally {
    authRepository.countFailedAttempts = origCount;
    authRepository.findAdminByUsername = origFind;
    authRepository.recordFailedAttempt = origRecord;
  }
});

test('auth.service - Inactive admin is rejected and failure is recorded', async () => {
  const origCount = authRepository.countFailedAttempts;
  const origFind = authRepository.findAdminByUsername;
  const origRecord = authRepository.recordFailedAttempt;
  let recordedReason = null;

  try {
    authRepository.countFailedAttempts = async () => ({ userFailures: 0, ipFailures: 0 });
    authRepository.findAdminByUsername = async () => ({
      id: 'admin_inactive_1',
      username: 'inactiveadmin',
      isActive: false,
    });
    authRepository.recordFailedAttempt = async ({ reason }) => {
      recordedReason = reason;
    };

    const res = await authService.attemptLogin({
      normalizedUsername: 'inactiveadmin',
      password: 'password123',
      ip: '127.0.0.1',
    });

    assert.equal(res.ok, false);
    assert.equal(res.code, 'ACCOUNT_INACTIVE');
    assert.equal(recordedReason, 'ACCOUNT_INACTIVE');
  } finally {
    authRepository.countFailedAttempts = origCount;
    authRepository.findAdminByUsername = origFind;
    authRepository.recordFailedAttempt = origRecord;
  }
});

test('auth.service - Valid password creates session and records successful login atomically', async () => {
  const rawPassword = 'ValidSuperSecretPassword!2026';
  const validHash = await hashPassword(rawPassword);

  const origCount = authRepository.countFailedAttempts;
  const origFind = authRepository.findAdminByUsername;
  const origSuccess = authRepository.recordSuccessfulLogin;
  let successRecorded = false;

  try {
    authRepository.countFailedAttempts = async () => ({ userFailures: 0, ipFailures: 0 });
    authRepository.findAdminByUsername = async () => ({
      id: 'admin_active_1',
      username: 'mohamad',
      email: 'admin@example.com',
      passwordHash: validHash,
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    authRepository.recordSuccessfulLogin = async ({ hashedToken, expiresAt }) => {
      assert.ok(hashedToken, 'Hashed token must be provided to transaction');
      assert.ok(expiresAt > new Date(), 'Expiration must be in the future');
      successRecorded = true;
      return { attempt: {}, updatedAdmin: {}, session: {} };
    };

    const res = await authService.attemptLogin({
      normalizedUsername: 'mohamad',
      password: rawPassword,
      ip: '192.168.1.50',
      userAgent: 'Mozilla/5.0',
    });

    assert.equal(res.ok, true);
    assert.equal(typeof res.rawToken, 'string');
    assert.equal(res.rawToken.length, 64);
    assert.equal(res.admin.username, 'mohamad');
    assert.equal(res.admin.role, 'SUPER_ADMIN');
    assert.equal(successRecorded, true);
  } finally {
    authRepository.countFailedAttempts = origCount;
    authRepository.findAdminByUsername = origFind;
    authRepository.recordSuccessfulLogin = origSuccess;
  }
});

test('auth.service - Session validation and logout', async () => {
  const origFindSession = authRepository.findActiveSession;
  const origDeleteSession = authRepository.deleteSession;

  try {
    authRepository.findActiveSession = async () => ({
      id: 'sess_1',
      expiresAt: new Date(Date.now() + 10000),
      admin: { id: 'adm_1', username: 'mohamad', role: 'SUPER_ADMIN', isActive: true },
    });
    authRepository.deleteSession = async () => true;

    const validAuth = await authService.validateSession('someRawToken64charsLong12345678901234567890123456789012345678901234');
    assert.ok(validAuth);
    assert.equal(validAuth.admin.username, 'mohamad');

    const logoutRes = await authService.logout('someRawToken64charsLong12345678901234567890123456789012345678901234');
    assert.equal(logoutRes, true);
  } finally {
    authRepository.findActiveSession = origFindSession;
    authRepository.deleteSession = origDeleteSession;
  }
});
