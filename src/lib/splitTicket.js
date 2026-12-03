import { generatePnr } from './pnr';
import { parseSeatList, getActiveHeldSeats } from './seats';

export function buildBookingLegs({ flight, totalAmount, baseFare, gstAmount, extraAmount }) {
  const isSplit = flight.stops > 0 || String(flight.id).startsWith('SP-');
  if (!isSplit) {
    return [
      {
        pnr: generatePnr(flight.flightNumber.slice(0, 2) || 'SB'),
        baseAmount: baseFare,
        taxAmount: gstAmount + extraAmount,
        totalAmount
      }
    ];
  }

  const leg1Base = Math.round(baseFare * 0.52);
  const leg2Base = Math.max(0, baseFare - leg1Base);
  const leg1Tax = Math.round((gstAmount + extraAmount) * 0.52);
  const leg2Tax = Math.max(0, gstAmount + extraAmount - leg1Tax);

  return [
    {
      pnr: generatePnr('L1'),
      baseAmount: leg1Base,
      taxAmount: leg1Tax,
      totalAmount: leg1Base + leg1Tax
    },
    {
      pnr: generatePnr('L2'),
      baseAmount: leg2Base,
      taxAmount: leg2Tax,
      totalAmount: leg2Base + leg2Tax
    }
  ];
}

export function findSplitFlights(allFlights, { from, to, now = new Date() }) {
  if (!from || !to || from === to || !Array.isArray(allFlights)) return [];

  const minLayoverMs = 60 * 60 * 1000;
  const maxLayoverMs = 6 * 60 * 60 * 1000;
  const tightThresholdMs = 90 * 60 * 1000;

  const leg1Candidates = allFlights.filter(
    (f) => f.status === 'Scheduled' && f.originCode === from && f.destCode !== to
  );

  const splits = [];

  for (const leg1 of leg1Candidates) {
    const hub = leg1.destCode;
    const arr1 = new Date(leg1.arrivalAt).getTime();

    const leg2Candidates = allFlights.filter(
      (f) =>
        f.status === 'Scheduled' &&
        f.originCode === hub &&
        f.destCode === to &&
        f.id !== leg1.id
    );

    for (const leg2 of leg2Candidates) {
      const dep2 = new Date(leg2.departureAt).getTime();
      const layoverMs = dep2 - arr1;

      if (layoverMs < minLayoverMs || layoverMs > maxLayoverMs) continue;

      const layoverMins = Math.round(layoverMs / 60000);
      const isTight = layoverMs < tightThresholdMs;
      const transferType = isTight ? 'Tight Connection' : 'Safe Buffer';
      const riskRating = isTight ? 'High' : 'Low';
      const layoverText = `${Math.floor(layoverMins / 60)}h ${layoverMins % 60}m at ${hub} (${transferType})`;

      const leg1Seats = [
        ...parseSeatList(leg1.occupiedSeats),
        ...getActiveHeldSeats(leg1.seatHolds, now)
      ];
      const leg2Seats = [
        ...parseSeatList(leg2.occupiedSeats),
        ...getActiveHeldSeats(leg2.seatHolds, now)
      ];
      const unionSeats = Array.from(new Set([...leg1Seats, ...leg2Seats]));

      const arr2 = new Date(leg2.arrivalAt).getTime();
      const dep1 = new Date(leg1.departureAt).getTime();
      const totalMins = Math.max(60, Math.round((arr2 - dep1) / 60000));

      splits.push({
        id: `SP-${leg1.id}-${leg2.id}`,
        flightNumber: `${leg1.flightNumber} + ${leg2.flightNumber}`,
        airline: leg1.airline === leg2.airline ? leg1.airline : `${leg1.airline} / ${leg2.airline}`,
        aircraft: leg1.aircraft,
        originCode: from,
        destCode: to,
        origin: leg1.origin,
        dest: leg2.dest,
        departureAt: leg1.departureAt,
        arrivalAt: leg2.arrivalAt,
        durationMins: totalMins,
        stops: 1,
        viaAirport: hub,
        transferType,
        layoverText,
        riskRating,
        baggage: leg1.baggage || '15 kg Check-in + 7 kg Cabin',
        delayRisk: isTight ? 'Tight Layover Risk' : 'Low Delay Risk',
        terminal: leg1.terminal || 'T3',
        gate: leg1.gate || 'A14',
        economyFare: Number(leg1.economyFare || 0) + Number(leg2.economyFare || 0),
        businessFare: Number(leg1.businessFare || 0) + Number(leg2.businessFare || 0),
        capacity: Math.min(Number(leg1.capacity || 124), Number(leg2.capacity || 124)),
        status: 'Scheduled',
        occupiedSeats: unionSeats,
        isSplit: true,
        legs: [leg1.id, leg2.id]
      });
    }
  }

  return splits.slice(0, 4);
}
