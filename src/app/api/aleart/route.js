import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const body = await req.json();
    const originCode = String(body.from || body.origin || body.originCode || 'DEL').toUpperCase();
    const destCode = String(body.to || body.dest || body.destCode || 'BOM').toUpperCase();
    const targetDate = String(body.date || body.targetDate || '2026-12-14');

    const alert = await prisma.fareAlert.create({
      data: {
        userId: user.id,
        originCode,
        destCode,
        targetDate
      }
    });

    return Response.json({ ok: true, alert });
  } catch (err) {
    console.error('ALERT_CREATE_ERROR:', err);
    return Response.json({ error: 'ALERT_FAILED' }, { status: 500 });
  }
}