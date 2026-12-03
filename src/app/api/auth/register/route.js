import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashPassword, createSession, setSessionCookie, PUBLIC_SIGNUP_ROLES } from '@/lib/auth';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const requestedRole = String(body.role || 'passenger').trim().toLowerCase();
    const studentId = body.studentId ? String(body.studentId).trim() : null;

    if (requestedRole === 'admin') {
      return NextResponse.json({ error: 'ADMIN_SIGNUP_FORBIDDEN' }, { status: 403 });
    }

    const role = PUBLIC_SIGNUP_ROLES.includes(requestedRole) ? requestedRole : 'passenger';

    if (!name || !email || password.length < 6) {
      return NextResponse.json({ error: 'INVALID_REGISTRATION_DATA' }, { status: 400 });
    }

    if (role === 'student' && !studentId) {
      return NextResponse.json({ error: 'STUDENT_ID_REQUIRED' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'EMAIL_ALREADY_EXISTS' }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role,
        studentId: role === 'student' ? studentId : null
      }
    });

    const { token, expiresAt } = await createSession(user.id);
    const { passwordHash, ...safeUser } = user;
    const res = NextResponse.json({ user: safeUser }, { status: 201 });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    return NextResponse.json({ error: 'REGISTER_FAILED' }, { status: 500 });
  }
}