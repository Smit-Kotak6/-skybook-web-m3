import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { verifyRazorpaySignature } from '@/lib/razorpay';
import { calculateUnitFare, calculateCheckoutTotal } from '@/lib/pricing';
import { parseSeatList, serializeSeatList } from '@/lib/seats';
import { generateJourneyRef } from '@/lib/pnr';
import { buildBookingLegs } from '@/lib/splitTicket';

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }
    if (!['passenger', 'student'].includes(String(user.role).toLowerCase())) {
      return NextResponse.json({ error: 'ADMIN_CANNOT_BOOK_PASSENGER_TICKETS' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const orderId = String(body.razorpay_order_id || '').trim();
    const paymentId = String(body.razorpay_payment_id || '').trim();
    const signature = String(body.razorpay_signature || '').trim();

    if (!verifyRazorpaySignature({ orderId, paymentId, signature })) {
      return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 400 });
    }

    const existing = await prisma.booking.findFirst({
      where: { orderId },
      include: { trip: true }
    });
    if (existing && existing.trip) {
      return NextResponse.json({ trip: existing.trip });
    }

    const flightId = String(body.flightId || '').trim();
    const holdId = body.holdId ? String(body.holdId).trim() : null;
    const cabin = String(body.cabin || 'Economy');
    const pax = Math.max(1, Number(body.pax || 1));
    const includeExtra = Boolean(body.includeExtra);
    const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey).trim() : null;

    if (!flightId) {
      return NextResponse.json({ error: 'FLIGHT_ID_REQUIRED' }, { status: 400 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const flight = await tx.flight.findUnique({ where: { id: flightId } });
      if (!flight) {
        throw new Error('FLIGHT_NOT_FOUND');
      }

      let hold = null;
      let seats = Array.isArray(body.seats) ? body.seats.map((s) => String(s).toUpperCase()) : [];

      if (holdId) {
        hold = await tx.seatHold.findUnique({ where: { id: holdId } });
        if (hold) {
          if (hold.userId && hold.userId !== user.id) {
            throw new Error('HOLD_OWNERSHIP_MISMATCH');
          }
          seats = parseSeatList(hold.seats);
        }
      }

      const bookedSeats = parseSeatList(flight.occupiedSeats);
      const mergedOccupied = Array.from(new Set([...bookedSeats, ...seats]));

      await tx.flight.update({
        where: { id: flight.id },
        data: { occupiedSeats: serializeSeatList(mergedOccupied) }
      });

      if (hold) {
        await tx.seatHold.update({
          where: { id: hold.id },
          data: { status: 'CONVERTED' }
        });
      }

      const unitFare = calculateUnitFare(flight, cabin);
      const { baseFare, gstAmount, extraAmount, total } = calculateCheckoutTotal({
        unitFare,
        pax,
        includeExtra
      });

      const journeyRef = generateJourneyRef();
      const isSplit = flight.stops > 0 || String(flight.id).startsWith('SP-');
      const depDate = new Date(flight.departureAt);
      const arrDate = new Date(flight.arrivalAt);
      const travelDate = depDate.toISOString().slice(0, 10);
      const depTime = depDate.toISOString().slice(11, 16);
      const arrTime = arrDate.toISOString().slice(11, 16);

      const trip = await tx.trip.create({
        data: {
          journeyRef,
          userId: user.id,
          isSplit,
          airline: flight.airline,
          flightNo: flight.flightNumber,
          originCode: flight.originCode,
          destCode: flight.destCode,
          travelDate,
          depTime,
          arrTime,
          seats: serializeSeatList(seats),
          cabin,
          status: 'Confirmed',
          checkedIn: false,
          terminal: flight.terminal,
          gate: flight.gate,
          totalPaid: total
        }
      });

      const legs = buildBookingLegs({
        flight,
        totalAmount: total,
        baseFare,
        gstAmount,
        extraAmount
      });

      const bookings = [];
      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i];
        const b = await tx.booking.create({
          data: {
            pnr: leg.pnr,
            journeyRef,
            userId: user.id,
            flightId: flight.id,
            tripId: trip.id,
            cabin,
            seats: serializeSeatList(seats),
            baseAmount: leg.baseAmount,
            taxAmount: leg.taxAmount,
            totalAmount: leg.totalAmount,
            idempotencyKey: i === 0 && idempotencyKey ? idempotencyKey : null,
            orderId,
            paymentId,
            status: 'CONFIRMED'
          }
        });
        bookings.push(b);
      }

      return { ...trip, pnrs: bookings.map((b) => b.pnr), bookings };
    });

    return NextResponse.json({ trip: created });
  } catch (err) {
    console.error('PAYMENT_VERIFY_ERROR:', err);
    if (err.message === 'FLIGHT_NOT_FOUND') {
      return NextResponse.json({ error: 'FLIGHT_NOT_FOUND' }, { status: 404 });
    }
    if (err.message === 'HOLD_OWNERSHIP_MISMATCH') {
      return NextResponse.json({ error: 'HOLD_OWNERSHIP_MISMATCH' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'PAYMENT_VERIFY_FAILED', detail: err?.message || 'Unknown error' },
      { status: 500 }
    );
  }
}