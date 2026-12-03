import crypto from 'crypto';

export function generatePnr(prefix = 'SB') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `${prefix}${suffix}`;
}

export function generateJourneyRef() {
  const num = crypto.randomInt(10000, 99999);
  return `SKY-${num}`;
}