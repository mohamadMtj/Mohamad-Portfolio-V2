import test from 'node:test';
import assert from 'node:assert/strict';
import { ReadableStream } from 'node:stream/web';
import {
  readAndValidateJsonBody,
  MAX_BODY_BYTES,
} from '../src/modules/auth/auth.body.js';

function createMockRequest(chunks, delayMs = 0) {
  let index = 0;
  const stream = new ReadableStream({
    async pull(controller) {
      if (index >= chunks.length) {
        controller.close();
        return;
      }
      if (delayMs > 0) {
        await new Promise((r) => setTimeout(r, delayMs));
      }
      controller.enqueue(chunks[index++]);
    },
  });

  return {
    body: stream,
  };
}

test('auth.body - Valid JSON within 4096 bytes parses cleanly', async () => {
  const payload = JSON.stringify({ username: 'admin', password: 'secretpassword123' });
  const encoded = new TextEncoder().encode(payload);
  const req = createMockRequest([encoded]);

  const res = await readAndValidateJsonBody(req);
  assert.equal(res.ok, true);
  assert.equal(res.data.username, 'admin');
  assert.equal(res.data.password, 'secretpassword123');
});

test('auth.body - Exact 4096-byte boundary succeeds', async () => {
  // Construct a valid JSON object padded to exactly 4096 bytes
  const base = '{"username":"admin","pad":"';
  const suffix = '"}';
  const padLength = 4096 - base.length - suffix.length;
  const fullJson = base + 'x'.repeat(padLength) + suffix;

  const encoded = new TextEncoder().encode(fullJson);
  assert.equal(encoded.length, 4096);

  const req = createMockRequest([encoded]);
  const res = await readAndValidateJsonBody(req);
  assert.equal(res.ok, true);
  assert.equal(res.data.username, 'admin');
});

test('auth.body - Oversized body (4097 bytes) returns 413 and Connection: close (Approach B)', async () => {
  // Construct a payload of 4097 bytes
  const chunk1 = new Uint8Array(4000);
  const chunk2 = new Uint8Array(97);
  const req = createMockRequest([chunk1, chunk2]);

  const res = await readAndValidateJsonBody(req);
  assert.equal(res.ok, false);
  assert.equal(res.status, 413);
  assert.equal(res.headers?.['Connection'], 'close');
});

test('auth.body - Malformed JSON returns 400', async () => {
  const invalidJson = '{"username": "admin", invalid';
  const req = createMockRequest([new TextEncoder().encode(invalidJson)]);

  const res = await readAndValidateJsonBody(req);
  assert.equal(res.ok, false);
  assert.equal(res.status, 400);
  assert.equal(res.error, 'Invalid JSON payload');
});

test('auth.body - Invalid UTF-8 bytes returns 400', async () => {
  // 0xFF 0xFF is invalid UTF-8
  const invalidUtf8 = new Uint8Array([0xff, 0xff, 0xff]);
  const req = createMockRequest([invalidUtf8]);

  const res = await readAndValidateJsonBody(req);
  assert.equal(res.ok, false);
  assert.equal(res.status, 400);
  assert.equal(res.error, 'Invalid UTF-8 encoding');
});

test('auth.body - Total body read deadline timeout returns 408 and Connection: close', async () => {
  // Stream that stalls forever
  const chunk1 = new TextEncoder().encode('{"username":');
  const req = createMockRequest([chunk1], 500); // 500ms delay per chunk

  // Set timeoutMs to 50ms for test speed
  const res = await readAndValidateJsonBody(req, MAX_BODY_BYTES, 50);
  assert.equal(res.ok, false);
  assert.equal(res.status, 408);
  assert.equal(res.headers?.['Connection'], 'close');
});

test('auth.body - Missing body returns 400', async () => {
  const res = await readAndValidateJsonBody(null);
  assert.equal(res.ok, false);
  assert.equal(res.status, 400);
});
