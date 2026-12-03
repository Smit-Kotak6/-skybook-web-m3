import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseSeatList, getActiveHeldSeats } from '@/lib/seats';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const from = (searchParams.get('from') || '').trim().toUpperCase();
    const to = (searchParams.get('to') || '').trim().toUpperCase();
    const dateStr = (searchParams.get('date') || '').trim();

    const where = { status: 'Scheduled' };
    if (from) where.originCode = from;
    if (to) where.destCode = to;

    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const start = new Date(`${dateStr}T00:00:00.000Z`);
      const end = new Date(`${dateStr}T23:59:59.999Z`);
      where.departureAt = { gte: start, lte: end };
    }

    let flights = await prisma.flight.findMany({
      where,
      include: {
        origin: true,
        dest: true,
        seatHolds: { where: { status: 'ACTIVE' } }
      },
      orderBy: { departureAt: 'asc' }
    });

    // If no flights match the exact date filter on a route, fall back to route flights so search always shows schedules
    if (flights.length === 0 && (from || to)) {
      const fallbackWhere = { status: 'Scheduled' };
      if (from) fallbackWhere.originCode = from;
      if (to) fallbackWhere.destCode = to;
      flights = await prisma.flight.findMany({
        where: fallbackWhere,
        include: {
          origin: true,
          dest: true,
          seatHolds: { where: { status: 'ACTIVE' } }
        },
        orderBy: { departureAt: 'asc' }
      });
    }

    const now = new Date();
    const formatted = flights.map((f) => {
      const bookedSeats = parseSeatList(f.occupiedSeats);
      const heldSeats = getActiveHeldSeats(f.seatHolds, now);
      return {
        ...f,
        occupiedSeats: Array.from(new Set([...bookedSeats, ...heldSeats]))
      };
    });

    return NextResponse.json({ flights: formatted });
  } catch (err) {
    return NextResponse.json({ error: 'FLIGHTS_FETCH_FAILED' }, { status: 500 });
  }
}