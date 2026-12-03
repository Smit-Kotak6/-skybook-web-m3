import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseSeatList, getActiveHeldSeats } from '@/lib/seats';

export async function GET(req, context) {
  try {
    const { id } = await context.params;
    const rawId = decodeURIComponent(String(id || '')).trim();
    const now = new Date();

    if (!rawId) {
      return NextResponse.json({ error: 'FLIGHT_ID_REQUIRED' }, { status: 400 });
    }

    if (rawId.startsWith('SP-')) {
      const rest = rawId.slice(3);
      const flights = await prisma.flight.findMany({
        include: { seatHolds: { where: { status: 'ACTIVE' } } }
      });

      const matchedLegs = flights.filter((f) => rest.includes(f.id));
      if (matchedLegs.length === 0) {
        return NextResponse.json({ error: 'SPLIT_FLIGHT_NOT_FOUND' }, { status: 404 });
      }

      const unionSeats = new Set();
      for (const leg of matchedLegs) {
        for (const s of parseSeatList(leg.occupiedSeats)) unionSeats.add(s);
        for (const s of getActiveHeldSeats(leg.seatHolds, now)) unionSeats.add(s);
      }

      return NextResponse.json({
        flightId: rawId,
        occupiedSeats: Array.from(unionSeats),
        serverTime: now.toISOString()
      });
    }

    const flight = await prisma.flight.findUnique({
      where: { id: rawId },
      include: { seatHolds: { where: { status: 'ACTIVE' } } }
    });

    if (!flight) {
      return NextResponse.json({ error: 'FLIGHT_NOT_FOUND' }, { status: 404 });
    }

    const bookedSeats = parseSeatList(flight.occupiedSeats);
    const heldSeats = getActiveHeldSeats(flight.seatHolds, now);
    const occupiedSeats = Array.from(new Set([...bookedSeats, ...heldSeats]));

    return NextResponse.json({
      flightId: flight.id,
      occupiedSeats,
      serverTime: now.toISOString()
    });
  } catch (err) {
    console.error('FLIGHT_SEATS_GET_ERROR:', err);
    return NextResponse.json({ error: 'SEATS_FETCH_FAILED' }, { status: 500 });
  }
}