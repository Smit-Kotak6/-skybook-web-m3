import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { toTripShape } from '@/lib/mappers';

export async function GET() {
  try {
    const session = await getSession();
    const userId = session?.userId || session?.id;
    if (!userId) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const tripsRows = await prisma.trip.findMany({
      where: { userId },
      include: { bookings: true },
      orderBy: { createdAt: 'desc' }
    });

    const trips = tripsRows.map((t) => toTripShape(t, t.bookings || []));
    return Response.json({ trips });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'TRIPS_LOAD_FAILED' }, { status: 500 });
  }
}