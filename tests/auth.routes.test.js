import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

function makeRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () =>
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data,
        })
      );
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

test('auth.routes - Logout origin validation and cookie clearing', async () => {
  // 1. Missing origin -> 403 Forbidden
  const resForbidden = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/admin/auth/logout',
    method: 'POST',
  });
  assert.equal(resForbidden.statusCode, 403);

  // 2. Mismatched origin -> 403 Forbidden
  const resMismatched = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/admin/auth/logout',
    method: 'POST',
    headers: { Origin: 'http://malicious-site.com' },
  });
  assert.equal(resMismatched.statusCode, 403);

  // 3. GET method -> 405 Method Not Allowed
  const resGet = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/admin/auth/logout',
    method: 'GET',
  });
  assert.equal(resGet.statusCode, 405);

  // 4. Valid origin -> 200 OK and cleared cookie
  const resSuccess = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/admin/auth/logout',
    method: 'POST',
    headers: { Origin: 'http://localhost:3000' },
  });
  assert.equal(resSuccess.statusCode, 200);
  assert.ok(resSuccess.headers['set-cookie']?.some((c) => c.includes('Max-Age=0')));
});

test('auth.routes - Login input validation and oversized payload boundary', async () => {
  // 1. Oversized Content-Length (>4096)
  const res413 = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/admin/auth/login',
    method: 'POST',
    headers: {
      'Content-Length': '5000',
      'Content-Type': 'application/json',
    },
  });
  assert.equal(res413.statusCode, 413);
  assert.equal(res413.headers['connection'], 'close');

  // 2. Invalid JSON payload -> 400
  const resInvalidJson = await makeRequest(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/admin/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    '{ invalid json payload'
  );
  assert.equal(resInvalidJson.statusCode, 400);

  // 3. Missing/empty credentials -> 401
  const resEmptyCreds = await makeRequest(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/admin/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    JSON.stringify({ username: '', password: '' })
  );
  assert.equal(resEmptyCreds.statusCode, 401);

  // 4. Oversized username (>64 characters) -> 401
  const resOversizedUser = await makeRequest(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/admin/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    JSON.stringify({ username: 'u'.repeat(65), password: 'p' })
  );
  assert.equal(resOversizedUser.statusCode, 401);
});

test('auth.routes - Protected dashboard redirect and login page accessibility', async () => {
  // 1. Unauthenticated /admin -> 307 redirect to /admin/login
  const resAdmin = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/admin',
    method: 'GET',
  });
  assert.equal(resAdmin.statusCode, 307);
  assert.equal(resAdmin.headers['location'], '/admin/login');

  // 2. /admin/login -> 200 OK with login form
  const resLogin = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/admin/login',
    method: 'GET',
  });
  assert.equal(resLogin.statusCode, 200);
  assert.ok(resLogin.body.includes('ورود به پنل مدیریت'));
});
