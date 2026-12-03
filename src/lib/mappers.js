export function toTripShape(tripRecord, bookings = []) {
  let seats = [];
  if (Array.isArray(tripRecord.seats)) {
    seats = tripRecord.seats;
  } else if (typeof tripRecord.seats === 'string') {
    try {
      const parsed = JSON.parse(tripRecord.seats);
      seats = Array.isArray(parsed) ? parsed : [];
    } catch {
      seats = tripRecord.seats.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }

  const pnrs = bookings.map((b) => b.pnr).filter(Boolean);
  if (pnrs.length === 0) {
    pnrs.push(tripRecord.isSplit ? '6E41M2' : 'UK84K9');
  }

  return {
    journeyRef: tripRecord.journeyRef,
    isSplit: Boolean(tripRecord.isSplit),
    pnrs,
    airline: tripRecord.airline,
    flightNo: tripRecord.flightNo,
    origin: tripRecord.originCode,
    dest: tripRecord.destCode,
    date: tripRecord.travelDate,
    depTime: tripRecord.depTime,
    arrTime: tripRecord.arrTime,
    seats,
    cabin: tripRecord.cabin || 'Economy',
    status: tripRecord.status || 'Confirmed',
    checkedIn: Boolean(tripRecord.checkedIn),
    terminal: tripRecord.terminal || 'T3',
    gate: tripRecord.gate || 'A14',
    totalPaid: Number(tripRecord.totalPaid) || 0
  };
}