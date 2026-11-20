import test from 'node:test';
import assert from 'node:assert/strict';
import { BoundedKeyedMutex } from '../src/modules/auth/auth.mutex.js';
import {
  ImmediateSemaphore,
  parseSemaphoreCapacity,
} from '../src/modules/auth/auth.semaphore.js';

test('auth.concurrency - Mutex FIFO behavior and queue bounding', async () => {
  const mutex = new BoundedKeyedMutex(2); // 1 active + 2 waiters = max 3
  const key = 'test-key';
  const order = [];

  const rel1 = await mutex.acquire(key);
  order.push('req1-acquired');

  const p2 = mutex.acquire(key).then((rel) => {
    order.push('req2-acquired');
    return rel;
  });

  const p3 = mutex.acquire(key).then((rel) => {
    order.push('req3-acquired');
    return rel;
  });

  // 4th request must immediately reject with CONCURRENCY_LIMIT_EXCEEDED
  await assert.rejects(
    () => mutex.acquire(key),
    /CONCURRENCY_LIMIT_EXCEEDED/
  );

  // Release 1st: 2nd should acquire
  rel1();
  const rel2 = await p2;
  assert.equal(order[1], 'req2-acquired');

  // Release 2nd: 3rd should acquire
  rel2();
  const rel3 = await p3;
  assert.equal(order[2], 'req3-acquired');

  // Release 3rd: lock clean
  rel3();
  assert.equal(mutex._getLockInfo(key), null);
});

test('auth.concurrency - Mutex double release and stale release protection', async () => {
  const mutex = new BoundedKeyedMutex(2);
  const key = 'stale-test-key';

  const rel1 = await mutex.acquire(key);

  // Queue second request
  const p2 = mutex.acquire(key);

  // First release: advances lock to req2
  rel1();
  const rel2 = await p2;

  // Stale call on rel1 must be a no-op and NOT release rel2's lock
  rel1();
  assert.equal(mutex._getLockInfo(key)?.active, true, 'rel2 must still hold the lock');

  // Double release on rel2 must also be safe
  rel2();
  rel2();
  assert.equal(mutex._getLockInfo(key), null, 'Lock should be released cleanly');
});

test('auth.concurrency - Mutex multi-key lexicographical acquisition and partial failure cleanup', async () => {
  const mutex = new BoundedKeyedMutex(2);

  // Saturate key B to its limit
  const relB1 = await mutex.acquire('keyB');
  const pB2 = mutex.acquire('keyB');
  const pB3 = mutex.acquire('keyB');

  // Now attempt runExclusive on ['keyB', 'keyA'] (lexicographical order: keyA, then keyB)
  // keyA should be acquired first, then keyB acquisition will throw CONCURRENCY_LIMIT_EXCEEDED.
  // The finally block must release keyA!
  await assert.rejects(
    () => mutex.runExclusive(['keyB', 'keyA'], async () => {}),
    /CONCURRENCY_LIMIT_EXCEEDED/
  );

  // Verify keyA was released cleanly and is not locked!
  assert.equal(mutex._getLockInfo('keyA'), null, 'keyA must be released on partial acquisition failure');

  // Cleanup keyB waiters
  relB1();
  const relB2 = await pB2;
  relB2();
  const relB3 = await pB3;
  relB3();
});

test('auth.concurrency - Semaphore capacity and immediate rejection', async () => {
  const sem = new ImmediateSemaphore('TEST', 2);

  const rel1 = await sem.acquire();
  assert.equal(sem.active, 1);

  const rel2 = await sem.acquire();
  assert.equal(sem.active, 2);

  // 3rd request rejected immediately with capacity exceeded
  await assert.rejects(
    () => sem.acquire(),
    /TEST_CAPACITY_EXCEEDED/
  );

  // Double release guard
  rel1();
  assert.equal(sem.active, 1);
  rel1(); // calling again is no-op
  assert.equal(sem.active, 1);

  rel2();
  assert.equal(sem.active, 0);
  rel2();
  assert.equal(sem.active, 0);
});

test('auth.concurrency - Strict environment capacity parsing', () => {
  // Default fallback when undefined or empty
  delete process.env.TEST_CAP_ENV;
  assert.equal(parseSemaphoreCapacity('TEST_CAP_ENV', 16, 1, 16), 16);
  process.env.TEST_CAP_ENV = '';
  assert.equal(parseSemaphoreCapacity('TEST_CAP_ENV', 8, 1, 8), 8);

  // Valid numbers
  process.env.TEST_CAP_ENV = '5';
  assert.equal(parseSemaphoreCapacity('TEST_CAP_ENV', 8, 1, 8), 5);

  // Invalid strings (must throw at startup)
  process.env.TEST_CAP_ENV = 'abc';
  assert.throws(() => parseSemaphoreCapacity('TEST_CAP_ENV', 8, 1, 8), /Invalid TEST_CAP_ENV/);

  process.env.TEST_CAP_ENV = '3.14';
  assert.throws(() => parseSemaphoreCapacity('TEST_CAP_ENV', 8, 1, 8), /Invalid TEST_CAP_ENV/);

  process.env.TEST_CAP_ENV = '-5';
  assert.throws(() => parseSemaphoreCapacity('TEST_CAP_ENV', 8, 1, 8), /Invalid TEST_CAP_ENV/);

  process.env.TEST_CAP_ENV = '0';
  assert.throws(() => parseSemaphoreCapacity('TEST_CAP_ENV', 8, 1, 8), /Allowed range is/);

  process.env.TEST_CAP_ENV = '32'; // Exceeds max 8 for login or 16 for ingress
  assert.throws(() => parseSemaphoreCapacity('TEST_CAP_ENV', 8, 1, 8), /Allowed range is/);

  delete process.env.TEST_CAP_ENV;
});
