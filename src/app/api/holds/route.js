import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { config } from '@/lib/config';
import { getCurrentUser } from '@/lib/auth';
import { parseSeatList, serializeSeatList, getActiveHeldSeats } from '@/lib/seats';

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const flightId = String(body.flightId || '').trim();
    const seats = Array.isArray(body.seats) ? body.seats.map((s) => String(s).trim().toUpperCase()) : [];
    const cabin = String(body.cabin || 'Economy');
    const pax = Math.max(1, Number(body.pax || seats.length || 1));

    if (!flightId || seats.length === 0) {
      return NextResponse.json({ error: 'INVALID_HOLD_REQUEST' }, { status: 400 });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + config.seatHoldMinutes * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      // Expire stale active holds first
      await tx.seatHold.updateMany({
        where: { flightId, status: 'ACTIVE', expiresAt: { lte: now } },
        data: { status: 'EXPIRED' }
      });

      const flight = await tx.flight.findUnique({
        where: { id: flightId },
        include: { seatHolds: { where: { status: 'ACTIVE' } } }
      });

      if (!flight || flight.status !== 'Scheduled') {
        return { conflict: true, reason: 'FLIGHT_UNAVAILABLE' };
      }

      const bookedSeats = parseSeatList(flight.occupiedSeats);
      const activeHeldSeats = getActiveHeldSeats(flight.seatHolds, now);
      const unavailable = new Set([...bookedSeats, ...activeHeldSeats]);

      const conflictingSeats = seats.filter((s) => unavailable.has(s));
      if (conflictingSeats.length > 0) {
        return { conflict: true, conflictingSeats };
      }

      const hold = await tx.seatHold.create({
        data: {
          flightId,
          userId: user.id,
          cabin,
          pax,
          seats: serializeSeatList(seats),
          status: 'ACTIVE',
          expiresAt
        }
      });

      return { conflict: false, hold };
    });

    if (result.conflict) {
      return NextResponse.json(
        { error: 'SEAT_CONFLICT', conflictingSeats: result.conflictingSeats || [] },
        { status: 409 }
      );
    }

    return NextResponse.json({
      holdId: result.hold.id,
      expiresAt: result.hold.expiresAt.toISOString(),
      serverTime: now.toISOString()
    });
  } catch (err) {
    return NextResponse.json({ error: 'HOLD_CREATE_FAILED' }, { status: 500 });
  }
}