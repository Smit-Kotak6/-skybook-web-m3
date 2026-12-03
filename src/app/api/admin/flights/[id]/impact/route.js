import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

async function requireAdminUser() {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { error: Response.json({ error: 'UNAUTHORIZED' }, { status: 401 }) };
  }
  if (String(user.role || '').toLowerCase() !== 'admin') {
    return { error: Response.json({ error: 'FORBIDDEN' }, { status: 403 }) };
  }
  return { user };
}

export async function GET(_req, { params }) {
  try {
    const auth = await requireAdminUser();
    if (auth.error) return auth.error;

    const { id } = await params;
    const bookings = await prisma.booking.findMany({
      where: { flightId: id, status: 'CONFIRMED' }
    });

    const passengers = bookings.reduce((s, b) => s + (b.paxCount || 1), 0);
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