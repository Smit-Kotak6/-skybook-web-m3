import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { toTripShape } from "@/lib/mappers";

function parseSeatsArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(raw || "").split(",").map((s) => s.trim()).filter(Boolean);
  }
}

export async function POST(_req, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const { journeyRef } = await params;

    const result = await prisma.$transaction(async (tx) => {
      const bookings = await tx.booking.findMany({
        where: { journeyRef, userId: user.id },
        include: { flight: true }
      });

      const trip = await tx.trip.findFirst({
        where: { journeyRef, userId: user.id },
        include: { bookings: true }
      });

      if (!trip && bookings.length === 0) {
        return null;
      }

      if (trip) {
        await tx.trip.update({
          where: { id: trip.id },
          data: { status: "Cancelled" }
        });
      }

      await tx.booking.updateMany({
        where: { journeyRef, userId: user.id },
        data: { status: "CANCELLED" }
      });

      await tx.seatHold.deleteMany({
        where: { userId: user.id, status: "ACTIVE" }
      });

      for (const b of bookings) {
        if (!b.flight) continue;
        const bookingSeats = new Set(parseSeatsArray(b.seats));
        const currentOccupied = parseSeatsArray(b.flight.occupiedSeats).filter(
          (s) => !bookingSeats.has(s)
        );
        await tx.flight.update({
          where: { id: b.flight.id },
          data: { occupiedSeats: JSON.stringify(currentOccupied) }
        });
      }

      const refreshedTrip = trip
        ? await tx.trip.findUnique({
            where: { id: trip.id },
            include: { bookings: true }
          })
        : null;

      return { refreshedTrip, bookings };
    });

    if (!result) {
      return Response.json({ error: "TRIP_NOT_FOUND" }, { status: 404 });
    }

    if (result.refreshedTrip) {
      return Response.json({
        trip: toTripShape(result.refreshedTrip, result.refreshedTrip.bookings || [])
      });
    }

    return Response.json({ ok: true, status: "Cancelled" });
  } catch (err) {
    console.error("TRIP_CANCEL_ERROR:", err);
    return Response.json({ error: "CANCEL_FAILED" }, { status: 500 });
  }
}
