export function parseSeatList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function serializeSeatList(arr) {
  return JSON.stringify(Array.from(new Set(arr)));
}

export function getActiveHeldSeats(holds, now = new Date()) {
  const held = new Set();
  for (const h of holds || []) {
    if (h.status === 'ACTIVE' && new Date(h.expiresAt) > now) {
      for (const s of parseSeatList(h.seats)) {
        held.add(s);
      }
    }
  }
  return Array.from(held);
}