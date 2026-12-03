import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { config } from '@/lib/config';
import { parseSeatList, serializeSeatList } from '@/lib/seats';

export async function POST(req) {
  try {
    if (!config.demoMode) {
      return NextResponse.json({ error: 'DEMO_MODE_DISABLED' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const flightId = String(body.flightId || '').trim();
    const seat = String(body.seat || '').trim().toUpperCase();

    if (!flightId || !seat) {
      return NextResponse.json({ error: 'FLIGHT_AND_SEAT_REQUIRED' }, { status: 400 });
    }

    const flight = await prisma.flight.findUnique({ where: { id: flightId } });
    if (!flight) {
      return NextResponse.json({ error: 'FLIGHT_NOT_FOUND' }, { status: 404 });
    }

    const current = parseSeatList(flight.occupiedSeats);
    if (!current.includes(seat)) {
      current.push(seat);
      await prisma.flight.update({
        where: { id: flightId },
        data: { occupiedSeats: serializeSeatList(current) }
      });
    }

    return NextResponse.json({ ok: true, flightId, seat });
  } catch (err) {
    return NextResponse.json({ error: 'STEAL_SEAT_FAILED' }, { status: 500 });
  }
}