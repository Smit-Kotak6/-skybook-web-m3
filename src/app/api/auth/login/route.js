import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyPassword, createSession, setSessionCookie } from '@/lib/auth';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 });
    }

    const { token, expiresAt } = await createSession(user.id);
    const { passwordHash, ...safeUser } = user;
    const res = NextResponse.json({ user: safeUser });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    return NextResponse.json({ error: 'AUTH_ERROR' }, { status: 500 });
  }
}