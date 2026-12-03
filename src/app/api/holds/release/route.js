import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const holdId = String(body.holdId || '').trim();
    if (!holdId) {
      return NextResponse.json({ error: 'HOLD_ID_REQUIRED' }, { status: 400 });
    }

    const existing = await prisma.seatHold.findUnique({ where: { id: holdId } });
    if (!existing) {
      return NextResponse.json({ ok: true });
    }

    if (existing.userId && existing.userId !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    await prisma.seatHold.update({
      where: { id: holdId },
      data: { status: 'RELEASED' }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: 'HOLD_RELEASE_FAILED' }, { status: 500 });
  }
}