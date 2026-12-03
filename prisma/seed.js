const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { buildSeedDataset } = require('./data/generate');

const prisma = new PrismaClient();

const AIRLINE_NAMES = {
  UK: 'Vistara Atelier',
  '6E': 'IndiGo Prime',
  AI: 'Air India Sovereign'
};

const AIRPORT_COUNTRY = {
  DEL: 'India',
  BOM: 'India',
  BLR: 'India',
  GOI: 'India',
  HYD: 'India',
  DXB: 'UAE'
};

function fmtDisplayDate(isoDate) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [y, m, d] = isoDate.split('-');
  return `${Number(d)} ${months[Number(m) - 1]} ${y}`;
}

async function main() {
  console.log('Clearing existing SkyBook data...');
  await prisma.rebookOffer.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.seatHold.deleteMany();
  await prisma.flight.deleteMany();
  await prisma.fareCalendar.deleteMany();
  await prisma.fareAlert.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.session.deleteMany();
  await prisma.airport.deleteMany();
  await prisma.user.deleteMany();

  const data = buildSeedDataset();

  // 1. Airports
  for (const ap of data.airports) {
    await prisma.airport.create({
      data: {
        code: ap.code,
        name: ap.name,
        city: ap.city,
        country: AIRPORT_COUNTRY[ap.code] || 'India',
        terminal: ap.terminal
      }
    });
  }

  // Group occupied seats per flightId
  const occupiedByFlight = new Map();
  for (const lock of data.bookedLocks) {
    if (!occupiedByFlight.has(lock.flightId)) occupiedByFlight.set(lock.flightId, []);
    occupiedByFlight.get(lock.flightId).push(lock.seatNo);
  }

  // 2. Flights in batches of 500
  const flightRows = data.flights.map((f) => {
    const uniqueSeats = Array.from(new Set(occupiedByFlight.get(f.id) || []));
    return {
      id: f.id,
      flightNumber: f.flightNo,
      airline: AIRLINE_NAMES[f.airlineCode] || 'Vistara Atelier',
      aircraft: f.aircraft,
      originCode: f.origin,
      destCode: f.dest,
      departureAt: f.departAt,
      arrivalAt: f.arriveAt,
      durationMins: f.durationMins,
      stops: f.stops || 0,
      baggage: f.airlineCode === 'AI' ? '20 kg Check-in + 8 kg Cabin' : '15 kg Check-in + 7 kg Cabin',
      delayRisk: 'Low Delay Risk',
      terminal: f.terminal,
      gate: f.gate,
      economyFare: f.baseFare,
      businessFare: Math.round(f.baseFare * 2.3),
      capacity: f.capacity || 124,
      status: f.status || 'Scheduled',
      occupiedSeats: JSON.stringify(uniqueSeats)
    };
  });

  for (let i = 0; i < flightRows.length; i += 500) {
    await prisma.flight.createMany({ data: flightRows.slice(i, i + 500) });
  }

  // 3. FareCalendar rows (lowest fare per originCode, destCode, cabin, date)
  const fareMinMap = new Map();
  for (const f of data.flights) {
    const datePrefix = f.departDate;
    for (const cabin of ['Economy', 'Business']) {
      const fare = cabin === 'Business' ? Math.round(f.baseFare * 2.3) : f.baseFare;
      const key = `${f.origin}|${f.dest}|${cabin}|${datePrefix}`;
      const prev = fareMinMap.get(key);
      if (!prev || fare < prev.fare) {
        fareMinMap.set(key, {
          originCode: f.origin,
          destCode: f.dest,
          cabin,
          date: datePrefix,
          fare,
          isLow: false
        });
      }
    }
  }

  // Mark bottom 25% of fares per route+cabin as isLow = true
  const fareEntries = Array.from(fareMinMap.values());
  const byRouteCabin = new Map();
  for (const item of fareEntries) {
    const k = `${item.originCode}|${item.destCode}|${item.cabin}`;
    if (!byRouteCabin.has(k)) byRouteCabin.set(k, []);
    byRouteCabin.get(k).push(item);
  }
  for (const list of byRouteCabin.values()) {
    const sorted = [...list].sort((a, b) => a.fare - b.fare);
    const thresholdIdx = Math.max(1, Math.floor(sorted.length * 0.25));
    const cutoff = sorted[thresholdIdx - 1].fare;
    for (const item of list) {
      item.isLow = item.fare <= cutoff;
    }
  }

  for (let i = 0; i < fareEntries.length; i += 500) {
    await prisma.fareCalendar.createMany({ data: fareEntries.slice(i, i + 500) });
  }

  // 4. Demo users
  const passwordHash = await bcrypt.hash('Skybook@123', 10);
  const aarav = await prisma.user.create({
    data: { email: 'passenger@skybook.test', name: 'Aarav Rao', passwordHash, role: 'passenger' }
  });
  await prisma.user.create({
    data: { email: 'passenger2@skybook.test', name: 'Meera Rao', passwordHash, role: 'passenger' }
  });
  await prisma.user.create({
    data: { email: 'admin@skybook.test', name: 'Airline Ops', passwordHash, role: 'admin' }
  });

  // 5. Demo Trip 1: SKY-99210 (DEL -> BOM on 2026-12-14, UK-945, seats 12A, 12B)
  const trip1 = await prisma.trip.create({
    data: {
      journeyRef: 'SKY-99210',
      userId: aarav.id,
      isSplit: false,
      airline: 'Vistara Atelier',
      flightNo: 'UK-945',
      originCode: 'DEL',
      destCode: 'BOM',
      travelDate: fmtDisplayDate('2026-12-14'),
      depTime: '08:30',
      arrTime: '10:45',
      seats: JSON.stringify(['12A', '12B']),
      cabin: 'Economy',
      status: 'Confirmed',
      checkedIn: true,
      terminal: 'T3',
      gate: 'A14',
      totalPaid: 11564
    }
  });

  await prisma.booking.create({
    data: {
      pnr: 'UK84K9',
      journeyRef: 'SKY-99210',
      userId: aarav.id,
      flightId: 'FL-101',
      tripId: trip1.id,
      cabin: 'Economy',
      seats: JSON.stringify(['12A', '12B']),
      baseAmount: 9800,
      taxAmount: 1764,
      totalAmount: 11564,
      status: 'CONFIRMED',
      boarded: false
    }
  });

  // 6. Demo Trip 2: SKY-77412 (DEL -> GOI split via BLR on 2026-12-22, seats 8C, 8D)
  const leg1 = data.flights.find((f) => f.departDate === '2026-12-22' && f.origin === 'DEL' && f.dest === 'BLR');
  const leg2 = data.flights.find((f) => f.departDate === '2026-12-22' && f.origin === 'BLR' && f.dest === 'GOI');

  if (leg1 && leg2) {
    const trip2 = await prisma.trip.create({
      data: {
        journeyRef: 'SKY-77412',
        userId: aarav.id,
        isSplit: true,
        airline: 'IndiGo Prime + Vistara Atelier (Split-Ticket)',
        flightNo: `${leg1.flightNo} / ${leg2.flightNo}`,
        originCode: 'DEL',
        destCode: 'GOI',
        travelDate: fmtDisplayDate('2026-12-22'),
        depTime: leg1.depTime,
        arrTime: leg2.arrTime,
        seats: JSON.stringify(['8C', '8D']),
        cabin: 'Economy',
        status: 'Confirmed',
        checkedIn: false,
        terminal: leg1.terminal,
        gate: leg1.gate,
        totalPaid: 9840
      }
    });

    await prisma.booking.create({
      data: {
        pnr: '6E41M2',
        journeyRef: 'SKY-77412',
        userId: aarav.id,
        flightId: leg1.id,
        tripId: trip2.id,
        cabin: 'Economy',
        seats: JSON.stringify(['8C', '8D']),
        baseAmount: 4169,
        taxAmount: 751,
        totalAmount: 4920,
        status: 'CONFIRMED',
        boarded: false
      }
    });

    await prisma.booking.create({
      data: {
        pnr: 'UK90P7',
        journeyRef: 'SKY-77412',
        userId: aarav.id,
        flightId: leg2.id,
        tripId: trip2.id,
        cabin: 'Economy',
        seats: JSON.stringify(['8C', '8D']),
        baseAmount: 4169,
        taxAmount: 751,
        totalAmount: 4920,
        status: 'CONFIRMED',
        boarded: false
      }
    });
  }

  console.log('Seed completed cleanly for Member A schema.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });