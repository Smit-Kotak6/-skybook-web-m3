export const GST_RATE = 0.18;
export const BUSINESS_MULTIPLIER = 2.3;
export const EXTRA_JOURNEY_ESTIMATE = 1250;

export function calculateUnitFare(flight, cabin = 'Economy') {
  const isBusiness = String(cabin).toLowerCase() === 'business';
  const base = isBusiness
    ? (flight.businessFare || Math.round(flight.economyFare * BUSINESS_MULTIPLIER))
    : flight.economyFare;
  return Number(base || 0);
}

export function calculateCheckoutTotal({ unitFare, pax = 1, includeExtra = false }) {
  const safePax = Math.max(1, Number(pax || 1));
  const baseFare = unitFare * safePax;
  const gstAmount = Math.round(baseFare * GST_RATE);
  const extraAmount = includeExtra ? EXTRA_JOURNEY_ESTIMATE : 0;
  const total = baseFare + gstAmount + extraAmount;
  return { baseFare, gstAmount, extraAmount, total };
}