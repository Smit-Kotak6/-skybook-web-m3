import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { toTripShape } from '@/lib/mappers';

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

    const trips = tripsRows.map((t) => toTripShape(t, t.bookings || []));
    return Response.json({ trips });
  } catch (err) {
    console.error('TRIPS_GET_ERROR:', err);
    return Response.json({ error: 'TRIPS_LOAD_FAILED', detail: err?.message || 'Unknown error' }, { status: 500 });
  }
}
