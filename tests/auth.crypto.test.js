import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  verifyDummyPassword,
  generateSessionToken,
  hashSessionToken,
  SCRYPT_PARAMS,
} from '../src/modules/auth/auth.crypto.js';

test('auth.crypto - Scrypt hash and verify success', async () => {
  const password = 'CorrectHorseBatteryStaple!123';
  const hashed = await hashPassword(password);

  assert.ok(hashed.startsWith('scrypt$'), 'Hash should start with scrypt$');
  assert.ok(hashed.includes(`N=${SCRYPT_PARAMS.N}`), 'Hash should contain approved N');
  assert.ok(hashed.includes(`r=${SCRYPT_PARAMS.r}`), 'Hash should contain approved r');
  assert.ok(hashed.includes(`p=${SCRYPT_PARAMS.p}`), 'Hash should contain approved p');
  assert.ok(hashed.includes(`k=${SCRYPT_PARAMS.keylen}`), 'Hash should contain approved k');

  const isValid = await verifyPassword(password, hashed);
  assert.equal(isValid, true, 'Correct password should verify successfully');

  const isInvalid = await verifyPassword('WrongPassword', hashed);
  assert.equal(isInvalid, false, 'Wrong password should fail verification');
});

test('auth.crypto - Malformed hash rejection produces internal error', async () => {
  // Corrupted prefix
  await assert.rejects(
    () => verifyPassword('test', 'bcrypt$somehash'),
    /MALFORMED_STORED_HASH/
  );

  // Missing parts
  await assert.rejects(
    () => verifyPassword('test', 'scrypt$invalid'),
    /MALFORMED_STORED_HASH/
  );

  // Non-approved Scrypt parameters
  await assert.rejects(
    () => verifyPassword('test', 'scrypt$N=1024,r=8,p=1,k=64$c2FsdA==$a2V5'),
    /MALFORMED_STORED_HASH/
  );

  // Non-canonical Base64
  await assert.rejects(
    () => verifyPassword('test', 'scrypt$N=16384,r=8,p=1,k=64$not-valid-base64!$also-not-valid!'),
    /MALFORMED_STORED_HASH/
  );

  // Invalid salt / key length
  const invalidSaltB64 = Buffer.alloc(16).toString('base64'); // Expected 32
  const invalidKeyB64 = Buffer.alloc(32).toString('base64');  // Expected 64
  await assert.rejects(
    () => verifyPassword('test', `scrypt$N=16384,r=8,p=1,k=64$${invalidSaltB64}$${invalidKeyB64}`),
    /MALFORMED_STORED_HASH/
  );
});

test('auth.crypto - Dummy password verification executes safely', async () => {
  const result = await verifyDummyPassword('somePassword');
  assert.equal(result, false, 'Dummy password verification must always return false');
});

test('auth.crypto - Session token generation and SHA-256 hashing', () => {
  const token1 = generateSessionToken();
  const token2 = generateSessionToken();

  assert.equal(typeof token1, 'string');
  assert.equal(token1.length, 64, '32 bytes hex encoded should be 64 characters');
  assert.notEqual(token1, token2, 'Consecutive tokens must be distinct');

  const hash1 = hashSessionToken(token1);
  const hash2 = hashSessionToken(token1);
  assert.equal(hash1, hash2, 'SHA-256 hash must be deterministic');
  assert.equal(hash1.length, 64, 'SHA-256 hex digest should be 64 characters');

  assert.throws(() => hashSessionToken(''), TypeError);
  assert.throws(() => hashSessionToken(null), TypeError);
});
