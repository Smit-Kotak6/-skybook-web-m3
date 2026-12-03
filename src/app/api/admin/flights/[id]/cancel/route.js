import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(_req, { params }) {
  try {
    const session = await getSession();
    const userId = session?.userId || session?.id;
    if (!userId) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }
    if (session?.role && String(session.role).toLowerCase() !== 'admin') {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    const { id } = await params;

    const result = await prisma.$transaction(async (tx) => {
      const flight = await tx.flight.findUnique({ where: { id } });
      if (!flight) return null;

      await tx.flight.update({
        where: { id },
        data: { status: 'Cancelled' }
      });

      const affectedBookings = await tx.booking.findMany({
        where: { flightId: id, status: 'CONFIRMED' }
      });

      const offers = [];
      for (const b of affectedBookings) {
        const offer = await tx.rebookOffer.create({
          data: {
            journeyRef: b.journeyRef,
            userId: b.userId,
            oldFlightId: flight.id,
            newFlightId: null,
            priceDifference: 0,
            status: 'PENDING'
          }
        });
        offers.push(offer);

        await tx.notification.create({
          data: {
            userId: b.userId,
            title: `Flight ${flight.flightNumber} Cancelled`,
            message: `Flight ${flight.flightNumber} (${flight.originCode} → ${flight.destCode}) was cancelled under ${b.journeyRef}. Price-protected rebooking offer available.`
          }
        });

        if (b.tripId) {
          await tx.trip.updateMany({
            where: { id: b.tripId },
            data: { status: 'Cancelled' }
          });
        }
      }

      return { offers };
    });

    if (!result) {
      return Response.json({ error: 'FLIGHT_NOT_FOUND' }, { status: 404 });
    }

    return Response.json({ ok: true, offers: result.offers });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'ADMIN_CANCEL_FAILED' }, { status: 500 });
  }
}