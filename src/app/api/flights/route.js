import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseSeatList, getActiveHeldSeats } from '@/lib/seats';
import { findSplitFlights } from '@/lib/splitTicket';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const from = (searchParams.get('from') || '').trim().toUpperCase();
    const to = (searchParams.get('to') || '').trim().toUpperCase();
    const dateStr = (searchParams.get('date') || '').trim();

    const where = { status: 'Scheduled' };
    if (from) where.originCode = from;
    if (to) where.destCode = to;

    let dateFilter = null;
    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const start = new Date(`${dateStr}T00:00:00.000Z`);
      const end = new Date(`${dateStr}T23:59:59.999Z`);
      dateFilter = { gte: start, lte: end };
      where.departureAt = dateFilter;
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

    let splitFlights = [];
    if (from && to && from !== to) {
      const poolWhere = { status: 'Scheduled' };
      if (dateFilter) poolWhere.departureAt = dateFilter;
      let pool = await prisma.flight.findMany({
        where: poolWhere,
        include: {
          origin: true,
          dest: true,
          seatHolds: { where: { status: 'ACTIVE' } }
        },
        orderBy: { departureAt: 'asc' }
      });
      if (pool.length === 0 && dateFilter) {
        pool = await prisma.flight.findMany({
          where: { status: 'Scheduled' },
          include: {
            origin: true,
            dest: true,
            seatHolds: { where: { status: 'ACTIVE' } }
          },
          orderBy: { departureAt: 'asc' }
        });
      }
      splitFlights = findSplitFlights(pool, { from, to, now });
    }

    return NextResponse.json({ flights: [...formatted, ...splitFlights] });
  } catch (err) {
    return NextResponse.json({ error: 'FLIGHTS_FETCH_FAILED' }, { status: 500 });
  }
}
