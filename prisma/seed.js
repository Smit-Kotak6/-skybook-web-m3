const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { buildSeedDataset } = require('./data/generate');

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing existing SkyBook data...');
  await prisma.seatLock.deleteMany();
  await prisma.passenger.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.rebookOffer.deleteMany();
  await prisma.fareAlert.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.flight.deleteMany();
  await prisma.route.deleteMany();
  await prisma.airline.deleteMany();
  await prisma.airport.deleteMany();
  await prisma.user.deleteMany();

  const data = buildSeedDataset();

  for (const ap of data.airports) {
    await prisma.airport.create({ data: ap });
  }

  const airlineIdByCode = {};
  for (const al of data.airlines) {
    const created = await prisma.airline.create({ data: al });
    airlineIdByCode[al.code] = created.id;
  }

  const routeIdByPair = {};
  for (const [origin, dest, distanceKm] of data.routes) {
    const created = await prisma.route.create({ data: { origin, dest, distanceKm } });
    routeIdByPair[`${origin}-${dest}`] = created.id;
  }

  const flightRows = data.flights.map((f) => ({
    id: f.id,
    airlineId: airlineIdByCode[f.airlineCode],
    routeId: routeIdByPair[`${f.origin}-${f.dest}`],
    flightNo: f.flightNo,
    aircraft: f.aircraft,
    departAt: f.departAt,
    arriveAt: f.arriveAt,
    departDate: f.departDate,
    depTime: f.depTime,
    arrTime: f.arrTime,
    slot: f.slot,
    durationMins: f.durationMins,
    stops: f.stops,
    baseFare: f.baseFare,
    terminal: f.terminal,
    gate: f.gate,
    capacity: f.capacity,
    template: f.template,
    status: f.status
  }));

  for (let i = 0; i < flightRows.length; i += 500) {
    await prisma.flight.createMany({ data: flightRows.slice(i, i + 500) });
  }

  const lockMap = new Map();
  for (const l of data.bookedLocks) {
    lockMap.set(`${l.flightId}:${l.seatNo}`, l);
  }
  const lockRows = Array.from(lockMap.values());
  for (let i = 0; i < lockRows.length; i += 500) {
    await prisma.seatLock.createMany({ data: lockRows.slice(i, i + 500) });
  }

  const passwordHash = await bcrypt.hash('Skybook@123', 10);
  const aarav = await prisma.user.create({
    data: { name: 'Aarav Rao', email: 'passenger@skybook.test', passwordHash, role: 'PASSENGER' }
  });
  await prisma.user.create({
    data: { name: 'Meera Rao', email: 'passenger2@skybook.test', passwordHash, role: 'PASSENGER' }
  });
  await prisma.user.create({
    data: { name: 'Airline Ops', email: 'admin@skybook.test', passwordHash, role: 'ADMIN' }
  });

  const b1 = await prisma.booking.create({
    data: {
      pnr: 'UK84K9',
      journeyRef: 'SKY-99210',
      legNo: 1,
      userId: aarav.id,
      flightId: 'FL-101',
      cabin: 'Economy',
      paxCount: 2,
      seats: '12A, 12B',
      status: 'CONFIRMED',
      baseAmount: 9800,
      taxAmount: 1764,
      totalAmount: 11564,
      checkedIn: true,
      passengers: {
        create: [
          { name: 'Aarav Rao', seatNo: '12A', checkInStatus: 'CHECKED_IN' },
          { name: 'Meera Rao', seatNo: '12B', checkInStatus: 'CHECKED_IN' }
        ]
      }
    }
  });

  await prisma.seatLock.createMany({
    data: [
      { flightId: 'FL-101', seatNo: '12A', status: 'BOOKED', bookingId: b1.id },
      { flightId: 'FL-101', seatNo: '12B', status: 'BOOKED', bookingId: b1.id }
    ]
  });

  const leg1Flight = await prisma.flight.findFirst({ where: { departDate: '2026-12-22', route: { origin: 'DEL', dest: 'BLR' } } });
  const leg2Flight = await prisma.flight.findFirst({ where: { departDate: '2026-12-22', route: { origin: 'BLR', dest: 'GOI' } } });

  if (leg1Flight && leg2Flight) {
    const s1 = await prisma.booking.create({
      data: {
        pnr: '6E41M2',
        journeyRef: 'SKY-77412',
        legNo: 1,
        userId: aarav.id,
        flightId: leg1Flight.id,
        cabin: 'Economy',
        paxCount: 2,
        seats: '8C, 8D',
        status: 'CONFIRMED',
        baseAmount: 4169,
        taxAmount: 751,
        totalAmount: 4920,
        checkedIn: false,
        passengers: {
          create: [
            { name: 'Aarav Rao', seatNo: '8C', checkInStatus: 'NOT_CHECKED_IN' },
            { name: 'Meera Rao', seatNo: '8D', checkInStatus: 'NOT_CHECKED_IN' }
          ]
        }
      }
    });
    const s2 = await prisma.booking.create({
      data: {
        pnr: 'UK90P7',
        journeyRef: 'SKY-77412',
        legNo: 2,
        userId: aarav.id,
        flightId: leg2Flight.id,
        cabin: 'Economy',
        paxCount: 2,
        seats: '8C, 8D',
        status: 'CONFIRMED',
        baseAmount: 4169,
        taxAmount: 751,
        totalAmount: 4920,
        checkedIn: false,
        passengers: {
          create: [
            { name: 'Aarav Rao', seatNo: '8C', checkInStatus: 'NOT_CHECKED_IN' },
            { name: 'Meera Rao', seatNo: '8D', checkInStatus: 'NOT_CHECKED_IN' }
          ]
        }
      }
    });
    await prisma.seatLock.createMany({
      data: [
        { flightId: leg1Flight.id, seatNo: '8C', status: 'BOOKED', bookingId: s1.id },
        { flightId: leg1Flight.id, seatNo: '8D', status: 'BOOKED', bookingId: s1.id },
        { flightId: leg2Flight.id, seatNo: '8C', status: 'BOOKED', bookingId: s2.id },
        { flightId: leg2Flight.id, seatNo: '8D', status: 'BOOKED', bookingId: s2.id }
      ]
    });
  }

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });