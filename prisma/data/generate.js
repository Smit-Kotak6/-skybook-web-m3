function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AIRPORTS = [
  { code: 'DEL', city: 'Delhi', name: 'Indira Gandhi Intl', terminal: 'T3' },
  { code: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji', terminal: 'T2' },
  { code: 'BLR', city: 'Bengaluru', name: 'Kempegowda Intl', terminal: 'T1' },
  { code: 'GOI', city: 'Goa', name: 'Manohar / Dabolim Intl', terminal: 'T1' },
  { code: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi Intl', terminal: 'T1' },
  { code: 'DXB', city: 'Dubai', name: 'Dubai International', terminal: 'T3' }
];

const AIRLINES = [
  { name: 'Vistara Atelier', code: 'UK', baggageKg: 15, extraBagFee: 450 },
  { name: 'IndiGo Prime', code: '6E', baggageKg: 15, extraBagFee: 450 },
  { name: 'Air India Sovereign', code: 'AI', baggageKg: 20, extraBagFee: 450 }
];

const ROUTE_PAIRS = [
  ['DEL', 'BOM', 1148, 135],
  ['BOM', 'DEL', 1148, 135],
  ['DEL', 'BLR', 1740, 165],
  ['BLR', 'DEL', 1740, 165],
  ['DEL', 'GOI', 1510, 165],
  ['GOI', 'DEL', 1510, 165],
  ['BOM', 'BLR', 842, 105],
  ['BLR', 'BOM', 842, 105],
  ['BLR', 'DXB', 2745, 240],
  ['DXB', 'BLR', 2745, 240],
  ['DEL', 'HYD', 1253, 130],
  ['HYD', 'DEL', 1253, 130],
  ['BOM', 'GOI', 430, 75],
  ['GOI', 'BOM', 430, 75]
];

const ALL_VALID_SEATS = (() => {
  const list = [];
  for (let r = 1; r <= 4; r++) {
    for (const c of ['A', 'C', 'D', 'F']) list.push(`${r}${c}`);
  }
  for (let r = 5; r <= 22; r++) {
    for (const c of ['A', 'B', 'C', 'D', 'E', 'F']) list.push(`${r}${c}`);
  }
  return list;
})();

function getDates46Days() {
  const dates = [];
  const startUtcMs = Date.UTC(2026, 11, 1, 0, 0, 0);
  for (let i = 0; i < 46; i++) {
    const d = new Date(startUtcMs + i * 86400000);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function getSlot(hourIst) {
  if (hourIst < 12) return 'morning';
  if (hourIst < 17) return 'afternoon';
  return 'evening';
}

function fmtHHMM(totalMins) {
  const wrapped = ((totalMins % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function buildSeedDataset() {
  const rand = mulberry32(20261203);
  const dates = getDates46Days();
  const airportMap = Object.fromEntries(AIRPORTS.map((a) => [a.code, a]));

  const flights = [];
  const bookedLocks = [];
  let flightSeq = 1;

  const heroDelBom = {
    '08:30': { id: 'FL-101', code: 'UK-945', airlineCode: 'UK', aircraft: 'Airbus A320neo', durationMins: 135, baseFare: 4900, gate: 'A14' },
    '13:15': { id: 'FL-102', code: 'AI-865', airlineCode: 'AI', aircraft: 'Boeing 787-9 Dreamliner', durationMins: 140, baseFare: 5450, gate: 'B08' },
    '19:40': { id: 'FL-103', code: '6E-2104', airlineCode: '6E', aircraft: 'Airbus A321neo', durationMins: 130, baseFare: 4480, gate: 'C04' }
  };

  for (const dateStr of dates) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isCheapPromoDay = d % 7 === 3;

    for (const [origin, dest, , baseDur] of ROUTE_PAIRS) {
      const routeKey = `${origin}-${dest}`;
      const isDxb = origin === 'DXB' || dest === 'DXB';
      const countPerDay = routeKey === 'DEL-BOM' ? 3 : 3 + (rand() > 0.55 ? 1 : 0);

      for (let i = 0; i < countPerDay; i++) {
        const airline = AIRLINES[(i + Math.floor(rand() * 3)) % AIRLINES.length];
        let depMinsIst;
        if (routeKey === 'DEL-BOM') {
          depMinsIst = i === 0 ? 8 * 60 + 30 : i === 1 ? 13 * 60 + 15 : 19 * 60 + 40;
        } else {
          const buckets = [360 + i * 260, 760 + i * 190, 1080 + i * 130];
          depMinsIst = Math.min(22 * 60 + 20, Math.max(5 * 60, buckets[i % 3] + Math.floor(rand() * 50)));
        }

        const hhmm = fmtHHMM(depMinsIst);
        const hero = routeKey === 'DEL-BOM' ? heroDelBom[hhmm] : null;

        let nextSeqId;
        do {
          nextSeqId = `FL-${flightSeq++}`;
        } while (nextSeqId === 'FL-101' || nextSeqId === 'FL-102' || nextSeqId === 'FL-103');

        const id = hero && dateStr === '2026-12-14' ? hero.id : nextSeqId;
        const flightNo = hero ? hero.code : `${airline.code}-${100 + Math.floor(rand() * 890)}`;
        const durationMins = hero ? hero.durationMins : baseDur + Math.floor((rand() - 0.5) * 20);
        const arrMinsIst = depMinsIst + durationMins;

        const departAt = new Date(Date.UTC(y, m - 1, d, 0, 0, 0) + (depMinsIst - 330) * 60000);
        const arriveAt = new Date(departAt.getTime() + durationMins * 60000);

        let baseFare;
        if (hero) {
          baseFare = hero.baseFare;
        } else {
          const minF = isDxb ? 9000 : 3500;
          const maxF = isDxb ? 14500 : 8000;
          let raw = minF + rand() * (maxF - minF);
          if (isWeekend) raw *= 1.15;
          if (isCheapPromoDay) raw *= 0.78;
          baseFare = Math.round(raw / 50) * 50;
        }

        const hourIst = Math.floor(depMinsIst / 60) % 24;
        const gateLetter = ['A', 'B', 'C', 'D', 'E'][Math.floor(rand() * 5)];
        const gateNum = String(1 + Math.floor(rand() * 18)).padStart(2, '0');

        flights.push({
          id,
          airlineCode: airline.code,
          origin,
          dest,
          flightNo,
          aircraft: hero ? hero.aircraft : (i % 2 === 0 ? 'Airbus A320neo' : 'Airbus A321neo'),
          departAt,
          arriveAt,
          departDate: dateStr,
          depTime: hhmm,
          arrTime: fmtHHMM(arrMinsIst),
          slot: getSlot(hourIst),
          durationMins,
          stops: 0,
          baseFare,
          terminal: airportMap[origin].terminal,
          gate: hero ? hero.gate : `${gateLetter}${gateNum}`,
          capacity: 124,
          template: 'Airbus A320neo (124 Seats • 16J / 108Y)',
          status: 'Scheduled'
        });

        const preBookCount = 10 + Math.floor(rand() * 16);
        const shuffled = [...ALL_VALID_SEATS].sort(() => rand() - 0.5);
        let added = 0;
        for (const s of shuffled) {
          if (added >= preBookCount) break;
          if (id === 'FL-101' && dateStr === '2026-12-14' && (s === '12A' || s === '12B')) continue;
          bookedLocks.push({
            flightId: id,
            seatNo: s,
            status: 'BOOKED',
            holdId: null,
            userId: null,
            expiresAt: null,
            bookingId: null
          });
          added++;
        }
      }
    }
  }

  return { airports: AIRPORTS, airlines: AIRLINES, routes: ROUTE_PAIRS, flights, bookedLocks };
}

module.exports = { buildSeedDataset };