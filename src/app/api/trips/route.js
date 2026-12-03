import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { toTripShape } from '@/lib/mappers';

function parseSeats(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(raw || '').split(',').map((s) => s.trim()).filter(Boolean);
  }
}

function bookingGroupToTripShape(bookings) {
  const first = bookings[0];
  const last = bookings[bookings.length - 1];
  const isSplit = bookings.length > 1;
  const depDate = first.flight?.departureAt
    ? new Date(first.flight.departureAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '14 Dec 2026';
  const depTime = first.flight?.departureAt
    ? new Date(first.flight.departureAt).toTimeString().slice(0, 5)
    : '08:30';
  const arrTime = last.flight?.arrivalAt
    ? new Date(last.flight.arrivalAt).toTimeString().slice(0, 5)
    : '10:45';

  return {
    journeyRef: first.journeyRef,
    isSplit,
    pnrs: bookings.map((b) => b.pnr).filter(Boolean),
    airline: isSplit
      ? `${first.flight?.airline || 'Airline'} + ${last.flight?.airline || 'Airline'}`
      : (first.flight?.airline || 'Vistara Atelier'),
    flightNo: isSplit
      ? `${first.flight?.flightNumber || ''} / ${last.flight?.flightNumber || ''}`
      : (first.flight?.flightNumber || 'UK-945'),
    origin: first.flight?.originCode || 'DEL',
    dest: last.flight?.destCode || 'BOM',
    date: depDate,
    depTime,
    arrTime,
    seats: parseSeats(first.seats),
    cabin: first.cabin || 'Economy',
    status: bookings.some((b) => b.status === 'CONFIRMED') ? 'Confirmed' : 'Cancelled',
    checkedIn: bookings.every((b) => Boolean(b.boarded)),
    terminal: first.flight?.terminal || 'T3',
    gate: first.flight?.gate || 'A14',
    totalPaid: bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0)
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const tripsRows = await prisma.trip.findMany({
      where: { userId: user.id },
      include: { bookings: true },
      orderBy: { createdAt: 'desc' }
    });

    const existingRefs = new Set(tripsRows.map((t) => t.journeyRef));
    const trips = tripsRows.map((t) => toTripShape(t, t.bookings || []));

    const orphanBookings = await prisma.booking.findMany({
      where: { userId: user.id },
      include: { flight: true },
      orderBy: { createdAt: 'desc' }
    });

    const groupedOrphans = new Map();
    for (const b of orphanBookings) {
      if (existingRefs.has(b.journeyRef)) continue;
      if (!groupedOrphans.has(b.journeyRef)) groupedOrphans.set(b.journeyRef, []);
      groupedOrphans.get(b.journeyRef).push(b);
    }

    for (const group of groupedOrphans.values()) {
      trips.unshift(bookingGroupToTripShape(group));
    }

    return Response.json({ trips });
  } catch (err) {
    console.error('TRIPS_GET_ERROR:', err);
    return Response.json({ error: 'TRIPS_LOAD_FAILED', detail: err?.message || 'Unknown error' }, { status: 500 });
  }
}
