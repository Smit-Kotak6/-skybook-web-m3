import crypto from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from './db';
import { config } from './config';

export const VALID_ROLES = ['passenger', 'student', 'admin'];
export const PUBLIC_SIGNUP_ROLES = ['passenger', 'student'];

export function normalizeRole(role) {
  const r = String(role || '').trim().toLowerCase();
  return VALID_ROLES.includes(r) ? r : null;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + config.sessionTtlHours * 60 * 60 * 1000);
  await prisma.session.create({
    data: { token, userId, expiresAt }
  });
  return { token, expiresAt };
}

export function setSessionCookie(res, token, expiresAt) {
  res.cookies.set(config.sessionCookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
    secure: process.env.NODE_ENV === 'production'
  });
}

export function clearSessionCookie(res) {
  res.cookies.set(config.sessionCookieName, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(config.sessionCookieName)?.value;
    if (!token) return null;

    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true }
    });

    if (!session || session.expiresAt <= new Date()) {
      return null;
    }

    const { passwordHash, ...safeUser } = session.user;
    return { ...safeUser, role: String(safeUser.role).toLowerCase() };
  } catch (err) {
    return null;
  }
}

export async function requireRole(allowedRoles) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: Response.json({ error: 'UNAUTHENTICATED' }, { status: 401 }) };
  }
  const list = Array.isArray(allowedRoles)
    ? allowedRoles.map((r) => String(r).toLowerCase())
    : [String(allowedRoles).toLowerCase()];

  if (allowedRoles && !list.includes(String(user.role).toLowerCase())) {
    return { error: Response.json({ error: 'FORBIDDEN_ROLE' }, { status: 403 }) };
  }
  return { user };
}