import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

function parseOccupiedCount(raw) {
  try {
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr.length : 0;
  } catch {
    return 0;
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }
    if (String(user.role || '').toLowerCase() !== 'admin') {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    const flights = await prisma.flight.findMany({
      where: {
        departureAt: {
          gte: new Date('2026-12-14T00:00:00.000Z'),
          lt: new Date('2026-12-15T00:00:00.000Z')
        }
      },
      include: {
        bookings: { where: { status: 'CONFIRMED' } }
      },
      take: 12,
      orderBy: { departureAt: 'asc' }
    });

    const adminFlights = flights.map((f) => {
      const bookedSeats = f.bookings.reduce((sum, b) => {
        try {
          const s = JSON.parse(b.seats || '[]');
          return sum + (Array.isArray(s) ? s.length : 1);
        } catch {
          return sum + 1;
        }
      }, 0);

      return {
        id: f.id,
        code: f.flightNumber,
        airline: f.airline,
        aircraft: `${f.aircraft} (${f.capacity || 124} Seats)`,
        route: `${f.originCode} → ${f.destCode}`,
        booked: Math.max(bookedSeats, parseOccupiedCount(f.occupiedSeats)),
        capacity: f.capacity || 124,
        status: f.status,
        fare: f.economyFare
      };
    });

    const firstFlightId = flights[0]?.id;
    const firstBookings = firstFlightId
      ? await prisma.booking.findMany({
          where: { flightId: firstFlightId, status: 'CONFIRMED' },
          include: { user: true }
        })
      : [];

    const manifest = firstBookings.map((b) => {
      let seatLabel = '12A';
      try {
        const s = JSON.parse(b.seats || '[]');
        if (Array.isArray(s) && s[0]) seatLabel = s[0];
      } catch {}
      return {
        name: b.user?.name || 'Guest',
        pnr: b.pnr,
        seat: seatLabel,
        status: b.boarded ? 'Boarded' : 'Checked-In'
      };
    });

    return Response.json({ flights: adminFlights, manifest });
  } catch (err) {
    console.error('ADMIN_OVERVIEW_ERROR:', err);
    return Response.json({ error: 'ADMIN_OVERVIEW_FAILED' }, { status: 500 });
  }
}