import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { calculateUnitFare, calculateCheckoutTotal } from '@/lib/pricing';
import { createPaymentOrder } from '@/lib/razorpay';
import { parseSeatList } from '@/lib/seats';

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
    const holdId = body.holdId ? String(body.holdId).trim() : null;
    const flightId = String(body.flightId || '').trim();
    const cabin = String(body.cabin || 'Economy');
    const pax = Math.max(1, Number(body.pax || 1));
    const includeExtra = Boolean(body.includeExtra);
    const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey).trim() : null;

    if (!flightId) {
      return NextResponse.json({ error: 'FLIGHT_ID_REQUIRED' }, { status: 400 });
    }

    if (idempotencyKey) {
      const existingBooking = await prisma.booking.findUnique({
        where: { idempotencyKey }
      });
      if (existingBooking && existingBooking.orderId) {
        return NextResponse.json({
          orderId: existingBooking.orderId,
          amount: existingBooking.totalAmount * 100,
          currency: 'INR',
          keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo',
          total: existingBooking.totalAmount,
          mode: existingBooking.orderId.startsWith('order_test_') ? 'test_fallback' : 'razorpay',
          idempotent: true
        });
      }
    }

    const flight = await prisma.flight.findUnique({ where: { id: flightId } });
    if (!flight || flight.status !== 'Scheduled') {
      return NextResponse.json({ error: 'FLIGHT_NOT_FOUND' }, { status: 404 });
    }

    let hold = null;
    if (holdId) {
      hold = await prisma.seatHold.findUnique({ where: { id: holdId } });
      if (!hold || hold.status !== 'ACTIVE' || new Date(hold.expiresAt) <= new Date()) {
        return NextResponse.json({ error: 'HOLD_EXPIRED_OR_INVALID' }, { status: 409 });
      }
      if (hold.userId && hold.userId !== user.id) {
        return NextResponse.json({ error: 'HOLD_OWNERSHIP_MISMATCH' }, { status: 403 });
      }
    }

    const unitFare = calculateUnitFare(flight, cabin);
    const { baseFare, gstAmount, extraAmount, total } = calculateCheckoutTotal({
      unitFare,
      pax,
      includeExtra
    });

    const receipt = `rcpt_${Date.now()}_${hold ? hold.id.slice(-6) : flight.id.slice(-6)}`;
    const order = await createPaymentOrder({
      amountPaise: total * 100,
      receipt,
      notes: {
        userId: user.id,
        role: user.role,
        flightId: flight.id,
        cabin,
        pax: String(pax)
      }
    });

    const seats = hold ? parseSeatList(hold.seats) : [];

    return NextResponse.json({
      orderId: order.orderId,
      amount: order.amount,
      currency: order.currency,
      keyId: order.keyId,
      mode: order.mode,
      total,
      breakdown: { baseFare, gstAmount, extraAmount },
      holdId: hold ? hold.id : null,
      flightId: flight.id,
      cabin,
      pax,
      seats,
      idempotencyKey
    });
  } catch (err) {
    console.error('ORDER_CREATE_ERROR:', err);
    return NextResponse.json({ error: 'ORDER_CREATE_FAILED' }, { status: 500 });
  }
}