import { NextResponse } from 'next/server.js';
import { authService } from '../../../../../modules/auth/auth.service.js';
import {
  extractSessionToken,
  isSameOriginRequest,
} from '../../../../../modules/projects/admin.projects.guard.js';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export async function POST(request) {
  // ── 1. Origin Header Validation ──────────────────────────────────────────
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // ── 2. Invalidate Session in Database ────────────────────────────────────
  const rawToken = extractSessionToken(request);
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
