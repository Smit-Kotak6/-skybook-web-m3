// 7. MY TRIPS & QR BOARDING PASS
window._currentPnr = '';

function downloadTicket() {
  if (window._currentPnr) {
    window.open('/api/tickets/' + window._currentPnr);
  }
}

function renderMyTrips() {
  const container = document.getElementById('my-trips-list');
  container.innerHTML = USER_TRIPS.map((trip, idx) => {
    const isCancelled = trip.status === 'Cancelled';
    return `
      <div class="bg-white rounded-3xl p-6 border border-slateBorder shadow-2xs">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="font-mono text-xs font-bold px-3 py-1 rounded-full bg-midnight text-white">
              Journey Ref: ${trip.journeyRef}
            </span>
            ${trip.pnrs.map(p => `<span class="font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-porcelain border border-slateBorder text-midnight">Airline PNR: ${p}</span>`).join('')}
            ${trip.isSplit ? `<span class="text-xs font-medium text-skyAccent">Split-Ticket (2 Independent Leg Bookings)</span>` : ''}
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-semibold ${isCancelled ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">
            ${trip.status}
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pt-5">
          <div class="md:col-span-5">
            <div class="text-xs text-slate-400 font-medium">${trip.airline} • ${trip.flightNo}</div>
            <div class="flex items-center gap-4 mt-1">
              <span class="font-mono text-2xl font-bold text-midnight">${trip.origin}</span>
              <span class="text-slate-400">→</span>
              <span class="font-mono text-2xl font-bold text-midnight">${trip.dest}</span>
            </div>
            <div class="text-xs text-slate-500 mt-1">${trip.date} • Departs ${trip.depTime} • ${trip.cabin}</div>
          </div>

          <div class="md:col-span-3 text-xs space-y-1 text-slate-600">
            <div>Seats: <span class="font-mono font-bold text-midnight">${trip.seats.join(', ')}</span></div>
            <div>Terminal / Gate: <span class="font-mono font-semibold text-midnight">${trip.terminal} / ${trip.gate}</span></div>
            <div>Paid: <span class="font-mono font-semibold text-midnight">₹${trip.totalPaid.toLocaleString('en-IN')}</span></div>
          </div>

          <div class="md:col-span-4 flex flex-wrap md:justify-end gap-2.5">
            ${!isCancelled ? `
              <button onclick="openBoardingPass(${idx})" class="px-4 py-2.5 rounded-full bg-midnight hover:bg-skyAccent text-white text-xs font-semibold transition-all cursor-pointer">
                ${trip.checkedIn ? 'View QR Boarding Pass' : 'Web Check-In & QR Pass'}
              </button>
              <button onclick="cancelUserTrip(${idx})" class="px-4 py-2.5 rounded-full border border-slateBorder hover:border-rose-300 hover:text-rose-700 text-xs font-semibold text-slate-600 transition-all cursor-pointer">
                Cancel & Refund
              </button>
            ` : `
              <span class="text-xs font-mono text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
                Refund of ₹${trip.totalPaid.toLocaleString('en-IN')} Processed
              </span>
            `}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function openBoardingPass(idx) {
  const trip = USER_TRIPS[idx];
  try {
    const res = await api(`/api/trips/${encodeURIComponent(trip.journeyRef)}/checkin`, { method: 'POST' });
    if (res.trip) {
      USER_TRIPS[idx] = res.trip;
      renderMyTrips();
    }
  } catch (err) {
    showToast(err.message || 'Check-in completed', 'info');
  }

  const current = USER_TRIPS[idx];
  window._currentPnr = current.pnrs?.[0] || '';

<<<<<<< Updated upstream
  document.getElementById('bp-airline').textContent = current.airline;
  document.getElementById('bp-origin').textContent = current.origin;
  document.getElementById('bp-origin-city').textContent = `${AIRPORTS[current.origin]?.name || current.origin} • ${current.terminal}`;
  document.getElementById('bp-dest').textContent = current.dest;
  document.getElementById('bp-dest-city').textContent = `${AIRPORTS[current.dest]?.name || current.dest} • T2`;
  document.getElementById('bp-flight-no').textContent = current.flightNo;
  document.getElementById('bp-date').textContent = current.date;
  document.getElementById('bp-terminal').textContent = current.terminal;
  document.getElementById('bp-gate').textContent = current.gate;
  document.getElementById('bp-seats').textContent = current.seats.join(', ');
  document.getElementById('bp-pnr').textContent = current.pnrs[0];

  document.getElementById('boarding-pass-modal').classList.remove('hidden');
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function closeBoardingPass() {
  document.getElementById('boarding-pass-modal').classList.add('hidden');
}

async function cancelUserTrip(idx) {
  const trip = USER_TRIPS[idx];
  try {
    const res = await api(`/api/trips/${encodeURIComponent(trip.journeyRef)}/cancel`, { method: 'POST' });
    if (res.trip) {
      USER_TRIPS[idx] = res.trip;
    } else {
      USER_TRIPS[idx].status = 'Cancelled';
    }
    renderMyTrips();
    showToast(`Booking cancelled; refund status active under ${USER_TRIPS[idx].journeyRef}`, 'info');
  } catch (err) {
    showToast(err.message || 'Could not cancel booking', 'error');
  }
}
=======
    async function cancelUserTrip(idx) {
      const trip = USER_TRIPS[idx];
      if (!trip) return;

      if (trip.journeyRef && typeof api === 'function') {
        try {
          await api(`/api/trips/${encodeURIComponent(trip.journeyRef)}/cancel`, {
            method: 'POST',
            body: { journeyRef: trip.journeyRef }
          });
          const fresh = await api('/api/trips');
          if (fresh && Array.isArray(fresh.trips)) {
            USER_TRIPS = fresh.trips;
          } else {
            USER_TRIPS[idx].status = 'Cancelled';
          }
          renderMyTrips();
          showToast(`Booking cancelled; refund status active under ${trip.journeyRef}`, 'info');
          return;
        } catch (err) {
          showToast(err?.message || 'Failed to cancel booking on server', 'error');
          return;
        }
      }

      USER_TRIPS[idx].status = 'Cancelled';
      renderMyTrips();
      showToast(`Booking cancelled; refund status active under ${trip.journeyRef}`, 'info');
    }
>>>>>>> Stashed changes
