import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { config } from '@/lib/config';
import { clearSessionCookie } from '@/lib/auth';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(config.sessionCookieName)?.value;
    if (token) {
      await prisma.session.deleteMany({ where: { token } });
    }
    const res = NextResponse.json({ ok: true });
    clearSessionCookie(res);
    return res;
  } catch (err) {
    const res = NextResponse.json({ ok: true });
    clearSessionCookie(res);
    return res;
  }
}