import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseSeatList, getActiveHeldSeats } from '@/lib/seats';

export async function GET(req, context) {
  try {
    const { id } = await context.params;
    const flight = await prisma.flight.findUnique({
      where: { id },
      include: { seatHolds: { where: { status: 'ACTIVE' } } }
    });

    if (!flight) {
      return NextResponse.json({ error: 'FLIGHT_NOT_FOUND' }, { status: 404 });
    }

    const now = new Date();
    const bookedSeats = parseSeatList(flight.occupiedSeats);
    const heldSeats = getActiveHeldSeats(flight.seatHolds, now);
    const occupiedSeats = Array.from(new Set([...bookedSeats, ...heldSeats]));

    return NextResponse.json({
      occupiedSeats,
      serverTime: now.toISOString()
    });
  } catch (err) {
    return NextResponse.json({ error: 'SEATS_FETCH_FAILED' }, { status: 500 });
  }
}