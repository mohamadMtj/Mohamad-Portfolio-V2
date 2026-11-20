import { NextResponse } from 'next/server';
import { bodyIngressSemaphore, globalLoginSemaphore } from '@/modules/auth/auth.semaphore';
import { loginMutex } from '@/modules/auth/auth.mutex';
import { authService } from '@/modules/auth/auth.service';
import { resolveClientIp } from '@/modules/auth/auth.ip';
import { readAndValidateJsonBody, MAX_BODY_BYTES } from '@/modules/auth/auth.body';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_USERNAME_LENGTH = 64;
const MAX_PASSWORD_LENGTH = 1024;

export async function POST(request) {
  // ── 1. Content-Length Fast Pre-Check (0 permits consumed) ──────────────────
  const clHeader = request.headers.get('content-length');
  if (clHeader !== null) {
    if (!/^\d+$/.test(clHeader)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }
    const declaredLen = parseInt(clHeader, 10);
    if (!Number.isSafeInteger(declaredLen)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }
    if (declaredLen > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Payload Too Large' },
        { status: 413, headers: { 'Connection': 'close' } }
      );
    }
  }

  // ── 2. Body Ingress Admission ────────────────────────────────────────────
  let releaseIngress;
  try {
    releaseIngress = await bodyIngressSemaphore.acquire();
  } catch {
    console.warn('[auth] Body ingress capacity saturated (503)');
    return NextResponse.json(
      { error: 'Service temporarily unavailable' },
      { status: 503, headers: { 'Connection': 'close' } }
    );
  }

  // ── 3. Streaming Body Ingestion & Field Validation (Ingress try/finally) ──
  let bodyData;
  try {
    const bodyResult = await readAndValidateJsonBody(request, MAX_BODY_BYTES);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.error },
        { status: bodyResult.status, headers: bodyResult.headers }
      );
    }

    const rawBody = bodyResult.data;
    if (typeof rawBody?.username !== 'string' || typeof rawBody?.password !== 'string') {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const username = rawBody.username.trim();
    const password = rawBody.password; // Preserve password whitespace verbatim (no trim)

    if (username.length === 0 || password.length === 0) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (username.length > MAX_USERNAME_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    bodyData = {
      normalizedUsername: username.toLowerCase(),
      password,
    };
  } finally {
    // ── 4. Release Body Ingress Permit Immediately ─────────────────────────
    // Permit is released before entering the authentication stage!
    releaseIngress();
  }

  // ── 5. Client IP Resolution & Mutex Key Construction ─────────────────────
  const ip = resolveClientIp(request);
  const userAgent = request.headers.get('user-agent') || null;

  let mutexKeys;
  if (!IS_PRODUCTION) {
    mutexKeys = [`user:${bodyData.normalizedUsername}`];
  } else if (ip !== null) {
    mutexKeys = [`globalIp:${ip}`, `user:${bodyData.normalizedUsername}:${ip}`];
  } else {
    mutexKeys = [`user:${bodyData.normalizedUsername}`];
  }

  // ── 6. Authentication Admission (Global Login Semaphore) ─────────────────
  let releaseLogin;
  try {
    releaseLogin = await globalLoginSemaphore.acquire();
  } catch {
    console.warn('[auth] Login semaphore capacity saturated (503)');
    return NextResponse.json(
      { error: 'Service temporarily unavailable' },
      { status: 503, headers: { 'Connection': 'close' } }
    );
  }

  // ── 7. Per-Key Mutex & Cryptographic Auth (Login try/finally) ────────────
  let loginResult;
  try {
    loginResult = await loginMutex.runExclusive(
      mutexKeys,
      () => authService.attemptLogin({
        normalizedUsername: bodyData.normalizedUsername,
        password: bodyData.password,
        ip,
        userAgent,
      })
    );
  } catch (e) {
    if (e.message === 'CONCURRENCY_LIMIT_EXCEEDED') {
      return NextResponse.json(
        { error: 'Service temporarily unavailable' },
        { status: 503, headers: { 'Connection': 'close' } }
      );
    }
    console.error('[auth] Unexpected error during login execution:', { code: e.code || 'UNKNOWN' });
    return NextResponse.json(
      { error: 'Service temporarily unavailable' },
      { status: 500 }
    );
  } finally {
    // ── 8. Release Login Permit ───────────────────────────────────────────
    releaseLogin();
  }

  // ── 9. Map Login Result & Set Session Cookie ─────────────────────────────
  if (
    loginResult.code === 'INVALID_CREDENTIALS' ||
    loginResult.code === 'RATE_LIMITED' ||
    loginResult.code === 'ACCOUNT_INACTIVE'
  ) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  if (loginResult.code === 'INTERNAL_ERROR') {
    return NextResponse.json({ error: 'Service temporarily unavailable' }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set('session_id', loginResult.rawToken, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: 'lax',
    path: '/',
    maxAge: 86400, // 24 hours fixed lifetime
  });

  return response;
}
