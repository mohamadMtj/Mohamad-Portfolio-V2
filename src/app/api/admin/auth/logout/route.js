import { NextResponse } from 'next/server';
import { authService } from '@/modules/auth/auth.service';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getCanonicalAppOrigin() {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  try {
    return new URL(appUrl).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export async function POST(request) {
  // ── 1. Origin Header Validation ──────────────────────────────────────────
  const origin = request.headers.get('origin');
  const expectedOrigin = getCanonicalAppOrigin();

  if (!origin || origin !== expectedOrigin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // ── 2. Invalidate Session in Database ────────────────────────────────────
  const rawToken = request.cookies.get('session_id')?.value;
  if (rawToken) {
    await authService.logout(rawToken);
  }

  // ── 3. Clear Session Cookie & Return ─────────────────────────────────────
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set('session_id', '', {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}

export async function GET() {
  return NextResponse.json({ error: 'Method Not Allowed' }, { status: 405 });
}

export async function PUT() {
  return NextResponse.json({ error: 'Method Not Allowed' }, { status: 405 });
}

export async function DELETE() {
  return NextResponse.json({ error: 'Method Not Allowed' }, { status: 405 });
}
