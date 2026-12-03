import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(_req, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }
    if (String(user.role || '').toLowerCase() !== 'admin') {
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

      const affected = await tx.booking.findMany({
        where: { flightId: id, status: 'CONFIRMED' }
      });

      const offers = [];
      for (const b of affected) {
        const offer = await tx.rebookOffer.create({
          data: {
            bookingId: b.id,
            newFlightId: null,
            finalFare: b.totalAmount,
            status: 'OFFERED'
          }
        });
        offers.push(offer);

        await tx.notification.create({
          data: {
            userId: b.userId,
            message: `Your flight ${flight.flightNumber || flight.flightNo} was cancelled; choose a free alternative.`
          }
        });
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