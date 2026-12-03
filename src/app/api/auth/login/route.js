import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyPassword, createSession, setSessionCookie, normalizeRole } from '@/lib/auth';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const expectedRole = body.role ? normalizeRole(body.role) : null;

    if (!email || !password) {
      return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 });
    }

    const actualRole = String(user.role).toLowerCase();
    if (expectedRole && actualRole !== expectedRole) {
      return NextResponse.json(
        { error: 'ROLE_MISMATCH', message: `Account is registered as ${actualRole}, not ${expectedRole}` },
        { status: 403 }
      );
    }

    const { token, expiresAt } = await createSession(user.id);
    const { passwordHash, ...safeUser } = user;
    const res = NextResponse.json({ user: { ...safeUser, role: actualRole } });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    return NextResponse.json({ error: 'AUTH_ERROR' }, { status: 500 });
  }
}