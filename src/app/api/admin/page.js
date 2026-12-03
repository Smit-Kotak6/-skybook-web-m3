'use client';

import { useEffect, useState } from 'react';

export default function AdminPage() {
  const [flights, setFlights] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadOverview() {
    setLoading(true);
    try {
      let res = await fetch('/api/admin/overview');
      if (res.status === 401 || res.status === 403) {
        await fetch('/api/auth/switch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: 'admin' })
        });
        res = await fetch('/api/admin/overview');
      }
      const data = await res.json();
      setFlights(Array.isArray(data.flights) ? data.flights : []);
    } catch (err) {
      setStatusMsg(err.message || 'Failed to load admin overview');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelFlight(id, code) {
    setStatusMsg('');
    const res = await fetch(`/api/admin/flights/${encodeURIComponent(id)}/cancel`, {
      method: 'POST'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setStatusMsg(data.error || `Failed to cancel ${code}`);
      return;
    }
    setStatusMsg(`Cancelled flight ${code}`);
    await loadOverview();
  }

  useEffect(() => {
    loadOverview();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs font-mono text-rose-600">AIRLINE OPS PORTAL</div>
          <h1 className="text-2xl font-bold">Flight Operations & Cancellation</h1>
        </div>
        <div className="flex gap-3 text-xs font-semibold">
          <a href="/signup" className="px-4 py-2 rounded-full border border-slate-300 bg-white">Sign Up / Role</a>
          <a href="/passenger" className="px-4 py-2 rounded-full border border-slate-300 bg-white">Passenger Page</a>
          <a href="/skybook.html" className="px-4 py-2 rounded-full bg-slate-900 text-white">Full Prototype</a>
        </div>
      </div>

      {statusMsg && (
        <div className="mt-4 text-xs font-medium bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-2xl p-3">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading flights...</p>
      ) : (
        <div className="mt-6 bg-white border border-slate-200 rounded-3xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="py-3 px-4">Flight</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Booked</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {flights.map((f) => {
                const isCancelled = f.status === 'Cancelled';
                return (
                  <tr key={f.id} className="border-t border-slate-100">
                    <td className="py-3 px-4 font-mono font-bold">{f.code} ({f.id})</td>
                    <td className="py-3 px-4 font-mono">{f.route}</td>
                    <td className="py-3 px-4 font-mono">{f.booked}/{f.capacity}</td>
                    <td className="py-3 px-4 font-semibold">{f.status}</td>
                    <td className="py-3 px-4 text-right">
                      {!isCancelled ? (
                        <button
                          onClick={() => handleCancelFlight(f.id, f.code)}
                          className="px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer"
                        >
                          Cancel Flight
                        </button>
                      ) : (
                        <span className="font-mono text-slate-400">Rebook Sent</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}