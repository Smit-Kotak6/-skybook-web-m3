import { prisma } from '@/lib/db';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const from = (searchParams.get('from') || 'DEL').toUpperCase();
    const to = (searchParams.get('to') || 'BOM').toUpperCase();
    const cabin = searchParams.get('cabin') || 'Economy';
    const month = searchParams.get('month') || '2026-12';

    const rows = await prisma.fareCalendar.findMany({
      where: {
        originCode: from,
        destCode: to,
        cabin,
        date: { startsWith: month }
      },
      orderBy: { date: 'asc' }
    });

    const days = rows.slice(0, 30).map((r) => ({
      date: r.date,
      fare: r.fare,
      isLow: r.isLow
    }));

    return Response.json({ days });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'CALENDAR_FAILED' }, { status: 500 });
  }
}