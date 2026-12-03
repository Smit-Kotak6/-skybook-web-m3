import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { buildBoardingPassPdf } from '@/lib/pdf';

export async function GET(req, context) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const { pnr } = await context.params;
    const normalizedPnr = String(pnr || '').trim().toUpperCase();

    const booking = await prisma.booking.findUnique({
      where: { pnr: normalizedPnr },
      include: {
        flight: true,
        trip: true,
        user: true
      }
    });

    if (!booking) {
      return NextResponse.json({ error: 'TICKET_NOT_FOUND' }, { status: 404 });
    }

    if (booking.userId !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    const pdfBuffer = buildBoardingPassPdf({
      booking,
      trip: booking.trip
    });

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="skybook-${normalizedPnr}.pdf"`
      }
    });
  } catch (err) {
    return NextResponse.json({ error: 'TICKET_PDF_FAILED' }, { status: 500 });
  }
}