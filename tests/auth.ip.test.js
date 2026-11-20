import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalizeIP,
  resolveClientIp,
  IP_SENTINEL_UNKNOWN,
} from '../src/modules/auth/auth.ip.js';

test('auth.ip - IPv4 canonicalization and octal rejection', () => {
  assert.equal(canonicalizeIP('192.168.1.1'), '192.168.1.1');
  assert.equal(canonicalizeIP('10.0.0.1'), '10.0.0.1');
  assert.equal(canonicalizeIP('127.0.0.1'), '127.0.0.1');

  // Octal/leading zeros must be rejected
  assert.equal(canonicalizeIP('192.168.01.1'), null);
  assert.equal(canonicalizeIP('010.0.0.1'), null);

  // Out of range octets
  assert.equal(canonicalizeIP('256.0.0.1'), null);
  assert.equal(canonicalizeIP('192.168.1'), null);
  assert.equal(canonicalizeIP('192.168.1.1.1'), null);
  assert.equal(canonicalizeIP(''), null);
  assert.equal(canonicalizeIP(null), null);
});

test('auth.ip - RFC 5952 canonical IPv6 and lowercase compression', () => {
  assert.equal(canonicalizeIP('::1'), '::1');
  assert.equal(canonicalizeIP('0000:0000:0000:0000:0000:0000:0000:0001'), '::1');
  assert.equal(
    canonicalizeIP('2001:0DB8:0000:0000:0000:FF00:0042:8329'),
    '2001:db8::ff00:42:8329'
  );
  assert.equal(canonicalizeIP('fe80:0000:0000:0000:0202:b3ff:fe1e:8329'), 'fe80::202:b3ff:fe1e:8329');
});

test('auth.ip - IPv4-mapped IPv6 normalization to standard IPv4', () => {
  assert.equal(canonicalizeIP('::ffff:192.168.1.1'), '192.168.1.1');
  assert.equal(canonicalizeIP('::ffff:10.0.0.1'), '10.0.0.1');
  assert.equal(canonicalizeIP('0:0:0:0:0:ffff:172.16.0.1'), '172.16.0.1');
});

test('auth.ip - Trusted proxy resolution and comma-separated rejection', () => {
  // When TRUST_PROXY is false
  delete process.env.TRUST_PROXY;
  const mockReqNoTrust = {
    headers: new Headers({
      'x-forwarded-for': '203.0.113.195',
    }),
  };
  assert.equal(resolveClientIp(mockReqNoTrust), null, 'Forwarding headers must be ignored when TRUST_PROXY is false');

  // When TRUST_PROXY is true
  process.env.TRUST_PROXY = 'true';
  const mockReqSingle = {
    headers: new Headers({
      'x-forwarded-for': '203.0.113.195',
    }),
  };
  assert.equal(resolveClientIp(mockReqSingle), '203.0.113.195');

  // Comma-separated list must be rejected
  const mockReqMulti = {
    headers: new Headers({
      'x-forwarded-for': '203.0.113.195, 70.41.3.18, 150.172.238.178',
    }),
  };
  assert.equal(resolveClientIp(mockReqMulti), null, 'Comma-separated XFF must be rejected');

  // Fallback to request.ip when headers are absent
  const mockReqSocket = {
    ip: '198.51.100.5',
    headers: new Headers(),
  };
  assert.equal(resolveClientIp(mockReqSocket), '198.51.100.5');

  assert.equal(IP_SENTINEL_UNKNOWN, 'unknown');
  delete process.env.TRUST_PROXY;
});
