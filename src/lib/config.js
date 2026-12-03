export const config = {
  sessionCookieName: 'sb_session',
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 24),
  seatHoldMinutes: Number(process.env.SEAT_HOLD_MINUTES || 10),
  demoMode: process.env.DEMO_MODE === 'true' || process.env.NODE_ENV !== 'production',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || ''
};