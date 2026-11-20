import test from 'node:test';
import assert from 'node:assert/strict';

test('seed - Credentials validation and conflict detection', () => {
  // Test simulated credential validation
  function validateSeedCredentials(username, email, password) {
    if (!username || !email || !password) {
      throw new Error('Missing required environment variables');
    }
    const u = username.trim().toLowerCase();
    const e = email.trim().toLowerCase();
    if (u.length === 0 || e.length === 0 || password.length === 0) {
      throw new Error('Admin credentials cannot be empty strings');
    }
    return { username: u, email: e };
  }

  assert.throws(() => validateSeedCredentials('', 'admin@example.com', 'pass'), /Missing required/);
  assert.throws(() => validateSeedCredentials('admin', '', 'pass'), /Missing required/);
  assert.throws(() => validateSeedCredentials('admin', 'admin@example.com', ''), /Missing required/);

  const valid = validateSeedCredentials('  AdminUser ', ' Admin@Example.com ', 'secret');
  assert.equal(valid.username, 'adminuser');
  assert.equal(valid.email, 'admin@example.com');
});

test('seed - Conflict detection when username and email match different accounts', () => {
  function checkSeedConflict(existingByUsername, existingByEmail) {
    if (existingByUsername && existingByEmail) {
      if (existingByUsername.id !== existingByEmail.id) {
        throw new Error('Conflict: ADMIN_USERNAME and ADMIN_EMAIL belong to different accounts');
      }
      return 'ALREADY_EXISTS_SAME_ACCOUNT';
    }
    if (existingByUsername || existingByEmail) {
      throw new Error('Conflict: One of ADMIN_USERNAME or ADMIN_EMAIL matches an existing account, but the other does not');
    }
    return 'CAN_CREATE';
  }

  // Same account (idempotent)
  assert.equal(
    checkSeedConflict({ id: '1', username: 'admin' }, { id: '1', email: 'admin@example.com' }),
    'ALREADY_EXISTS_SAME_ACCOUNT'
  );

  // Divergent accounts (conflict)
  assert.throws(
    () => checkSeedConflict({ id: '1', username: 'admin' }, { id: '2', email: 'other@example.com' }),
    /Conflict: ADMIN_USERNAME and ADMIN_EMAIL belong to different accounts/
  );

  // Partial match (conflict)
  assert.throws(
    () => checkSeedConflict({ id: '1', username: 'admin' }, null),
    /Conflict: One of ADMIN_USERNAME or ADMIN_EMAIL matches an existing account/
  );

  // Clean state (can create)
  assert.equal(checkSeedConflict(null, null), 'CAN_CREATE');
});
