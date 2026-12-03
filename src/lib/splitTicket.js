import { generatePnr } from './pnr';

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