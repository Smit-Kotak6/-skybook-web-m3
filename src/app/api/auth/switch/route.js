import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { config } from '@/lib/config';
import { createSession, setSessionCookie } from '@/lib/auth';

export async function POST(req) {
  try {
    if (!config.demoMode) {
      return NextResponse.json({ error: 'DEMO_MODE_DISABLED' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    let user = null;

    if (body.email) {
      user = await prisma.user.findUnique({
        where: { email: String(body.email).trim().toLowerCase() }
      });
    } else if (body.role) {
      const targetRole = String(body.role).trim().toLowerCase();
      user = await prisma.user.findFirst({
        where: { role: targetRole }
      });
    }

    if (!user) {
      return NextResponse.json({ error: 'USER_NOT_FOUND' }, { status: 404 });
    }

    const { token, expiresAt } = await createSession(user.id);
    const { passwordHash, ...safeUser } = user;
    const res = NextResponse.json({ user: safeUser });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    return NextResponse.json({ error: 'SWITCH_FAILED' }, { status: 500 });
  }
}