import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const holdId = body.holdId ? String(body.holdId).trim() : null;

    if (holdId) {
      await prisma.seatHold.updateMany({
        where: { id: holdId, status: 'ACTIVE' },
        data: { status: 'RELEASED' }
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: 'PAYMENT_FAIL_HANDLER_ERROR' }, { status: 500 });
  }
}