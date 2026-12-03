// src/app/api/admin/scan/route.js
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }
    if (String(user.role || '').toLowerCase() !== 'admin') {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    const candidate = await prisma.booking.findFirst({
      where: { status: 'CONFIRMED', boarded: false },
      include: { user: true },
      orderBy: { createdAt: 'asc' }
    });

    if (!candidate) {
      return Response.json({ guest: null });
    }

    await prisma.booking.update({
      where: { id: candidate.id },
      data: { boarded: true }
    });

    let seat = '12A';
    try {
      const seats = JSON.parse(candidate.seats || '[]');
      if (Array.isArray(seats) && seats[0]) seat = seats[0];
    } catch {}

    const remainingBookings = await prisma.booking.findMany({
      where: { flightId: candidate.flightId, status: 'CONFIRMED' },
      include: { user: true },
      take: 10
    });

    const manifest = remainingBookings.map((b) => {
      let sLabel = '12A';
      try {
        const sArr = JSON.parse(b.seats || '[]');
        if (Array.isArray(sArr) && sArr[0]) sLabel = sArr[0];
      } catch {}
      return {
        name: b.user?.name || 'Guest',
        pnr: b.pnr,
        seat: sLabel,
        status: b.boarded ? 'Boarded' : 'Checked-In'
      };
    });

    return Response.json({
      guest: {
        name: candidate.user?.name || 'Guest',
        pnr: candidate.pnr,
        seat
      },
      manifest
    });
  } catch (err) {
    console.error('ADMIN_SCAN_ERROR:', err);
    return Response.json({ error: 'SCAN_FAILED' }, { status: 500 });
  }
}