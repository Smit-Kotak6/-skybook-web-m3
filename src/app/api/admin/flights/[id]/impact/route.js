import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(_req, { params }) {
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
    const bookings = await prisma.booking.findMany({
      where: { flightId: id, status: 'CONFIRMED' }
    });

    const passengers = bookings.length;
    const refund = bookings.reduce((s, b) => s + (b.totalAmount || 0), 0);

    let connections = 0;
    for (const b of bookings) {
      const siblingCount = await prisma.booking.count({
        where: { journeyRef: b.journeyRef, id: { not: b.id } }
      });
      if (siblingCount > 0) connections++;
    }

    return Response.json({ passengers, connections, refund });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'IMPACT_FAILED' }, { status: 500 });
  }
}