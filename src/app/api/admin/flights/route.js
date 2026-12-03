// src/app/api/admin/flights/route.js
import crypto from 'crypto';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }
    if (String(user.role || '').toLowerCase() !== 'admin') {
      return Response.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    const body = await req.json();
    const originCode = String(body.origin || 'DEL').toUpperCase();
    const destCode = String(body.dest || 'BOM').toUpperCase();
    const fare = Number(body.fare) || 4800;
    const rawCode = String(body.code || 'Vistara Atelier • UK-981');
    const parts = rawCode.split('•').map((s) => s.trim());
    const airline = body.airline || parts[0] || 'Vistara Atelier';
    const flightNumber = parts[1] || parts[0] || `UK-${crypto.randomInt(100, 999)}`;
    const template = body.template || 'Airbus A320neo (124 Seats • 16J / 108Y)';
    const capacity = 124;

    const originAirport = await prisma.airport.findUnique({ where: { code: originCode } });
    const departureAt = new Date('2026-12-14T12:30:00.000Z');
    const arrivalAt = new Date(departureAt.getTime() + 135 * 60000);

    const created = await prisma.flight.create({
      data: {
        id: `FL-${crypto.randomInt(300, 9999)}`,
        flightNumber,
        airline,
        aircraft: template.includes('787') ? 'Boeing 787-9 Dreamliner' : 'Airbus A320neo',
        originCode,
        destCode,
        departureAt,
        arrivalAt,
        durationMins: 135,
        stops: 0,
        economyFare: fare,
        businessFare: Math.round(fare * 2.2),
        terminal: originAirport?.terminal || 'T3',
        gate: 'A12',
        capacity,
        status: 'Scheduled',
        occupiedSeats: '[]'
      }
    });

    return Response.json({
      flight: {
        id: created.id,
        code: created.flightNumber,
        airline: created.airline,
        aircraft: template,
        route: `${created.originCode} → ${created.destCode}`,
        booked: 0,
        capacity: created.capacity,
        status: created.status,
        fare: created.economyFare
      }
    });
  } catch (err) {
    console.error('CREATE_FLIGHT_ERROR:', err);
    return Response.json({ error: 'CREATE_FLIGHT_FAILED' }, { status: 500 });
  }
}