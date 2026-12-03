'use client';

import { useEffect, useState } from 'react';

export default function PassengerPage() {
  const [trips, setTrips] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadTrips() {
    setLoading(true);
    try {
      await fetch('/api/auth/me').then(async (r) => {
        if (r.status === 401) {
          await fetch('/api/auth/switch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'passenger' })
          });
        }
      });
      const res = await fetch('/api/trips');
      const data = await res.json();
      setTrips(Array.isArray(data.trips) ? data.trips : []);
    } catch (err) {
      setStatusMsg(err.message || 'Failed to load trips');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(journeyRef) {
    setStatusMsg('');
    const res = await fetch(`/api/trips/${encodeURIComponent(journeyRef)}/cancel`, {
      method: 'POST'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setStatusMsg(data.error || 'Could not cancel trip');
      return;
    }
    setStatusMsg(`Cancelled ${journeyRef}`);
    await loadTrips();
  }

  useEffect(() => {
    loadTrips();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs font-mono text-sky-600">PASSENGER PORTAL</div>
          <h1 className="text-2xl font-bold">My Trips</h1>
        </div>
        <div className="flex gap-3 text-xs font-semibold">
          <a href="/signup" className="px-4 py-2 rounded-full border border-slate-300 bg-white">Sign Up / Role</a>
          <a href="/skybook.html" className="px-4 py-2 rounded-full border border-slate-300 bg-white">Book Flights (Prototype)</a>
          <a href="/admin" className="px-4 py-2 rounded-full bg-slate-900 text-white">Airline Admin</a>
        </div>
      </div>

      {statusMsg && (
        <div className="mt-4 text-xs font-medium bg-sky-50 text-sky-900 border border-sky-200 rounded-2xl p-3">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading trips...</p>
      ) : trips.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">No trips found for this passenger.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {trips.map((trip) => {
            const isCancelled = trip.status === 'Cancelled';
            return (
              <div key={trip.journeyRef} className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-xs font-bold text-slate-500">{trip.journeyRef} • {trip.status}</div>
                  <div className="text-lg font-bold mt-1">{trip.origin} → {trip.dest} ({trip.flightNo})</div>
                  <div className="text-xs text-slate-500 mt-0.5">{trip.date} • Seats: {(trip.seats || []).join(', ')} • ₹{Number(trip.totalPaid || 0).toLocaleString('en-IN')}</div>
                </div>
                {!isCancelled ? (
                  <button
                    onClick={() => handleCancel(trip.journeyRef)}
                    className="px-4 py-2 rounded-full border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                  >
                    Cancel & Refund
                  </button>
                ) : (
                  <span className="text-xs font-mono text-rose-700">Cancelled</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}