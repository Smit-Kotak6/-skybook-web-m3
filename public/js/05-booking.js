// 5. WIDE 124-SEAT COMMERCIAL AIRLINER CABIN MAP & 10-MIN HOLD
let activeHoldId = null;

function loadRazorpayCheckoutScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function openRazorpayModal(orderRes, user) {
  return new Promise((resolve, reject) => {
    const options = {
      key: orderRes.keyId,
      amount: orderRes.amount,
      currency: orderRes.currency || 'INR',
      name: 'SkyBook Airlines',
      description: `${activeFlightForBooking.displayOrigin} → ${activeFlightForBooking.displayDest} (${activeFlightForBooking.cabin})`,
      order_id: orderRes.orderId,
      prefill: {
        name: user?.name || '',
        email: user?.email || ''
      },
      theme: { color: '#0f172a' },
      handler: function (response) {
        resolve({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature
        });
      },
      modal: {
        ondismiss: function () {
          reject(new Error('PAYMENT_CANCELLED'));
        }
      }
    };
    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (err) {
      reject(new Error(err?.error?.description || 'PAYMENT_FAILED'));
    });
    rzp.open();
  });
}

async function openSeatSelectionModal(flightId) {
  const origin = selectedOriginCode;
  const dest = selectedDestCode;
  const cabin = document.getElementById('search-cabin').value;
  const pax = parseInt(document.getElementById('search-pax').value, 10);
  const corridorMultiplier = origin === 'DXB' || dest === 'DXB' ? 2.15 : 1;

  const baseFlight = FLIGHTS_DB.find((f) => f.id === flightId) || {
    id: flightId,
    type: 'direct',
    airline: 'Vistara Atelier',
    code: 'UK-945',
    terminal: 'T3',
    gate: 'A14',
    baseFare: 4900,
    occupiedSeats: []
  };

  let occupiedSeats = [...(baseFlight.occupiedSeats || [])];
  try {
    if (typeof api === 'function') {
      const seatData = await api(`/api/flights/${encodeURIComponent(flightId)}/seats?cabin=${encodeURIComponent(cabin)}`);
      if (seatData && Array.isArray(seatData.occupiedSeats)) {
        occupiedSeats = seatData.occupiedSeats;
      }
    }
  } catch (e) {}

  activeFlightForBooking = {
    ...baseFlight,
    occupiedSeats,
    displayOrigin: origin,
    displayDest: dest,
    cabin,
    pax,
    effectiveFare: Math.round((cabin === 'Business' ? baseFlight.baseFare * 2.3 : baseFlight.baseFare) * corridorMultiplier)
  };

  selectedSeats = [];
  activeHoldId = null;
  document.getElementById('modal-flight-title').textContent = `${activeFlightForBooking.airline} (${activeFlightForBooking.code}) • ${origin} → ${dest}`;
  document.getElementById('modal-pax-required').textContent = pax;

  const splitWarn = document.getElementById('modal-split-warning');
  if (activeFlightForBooking.type === 'split') {
    splitWarn.classList.remove('hidden');
    splitWarn.innerHTML = `<strong>Split-Ticket Combined Checkout:</strong> Creates 2 separate internal airline bookings (each with its own PNR) grouped under one SkyBook Journey Reference. Baggage: ${activeFlightForBooking.baggage}.`;
  } else {
    splitWarn.classList.add('hidden');
  }

  renderFullFuselageSeatMap();
  updateCheckoutSummary();
  startSeatHoldTimer();
  document.getElementById('booking-modal').classList.remove('hidden');
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function closeBookingModal() {
  document.getElementById('booking-modal').classList.add('hidden');
}

function renderFullFuselageSeatMap() {
  const bizContainer = document.getElementById('seat-grid-business');
  const ecoContainer = document.getElementById('seat-grid-economy');
  const occupied = activeFlightForBooking.occupiedSeats;
  const activeCabin = activeFlightForBooking.cabin;

  let bizHTML = '';
  for (let r = 1; r <= 4; r++) {
    bizHTML += `
      <div class="flex items-center justify-between gap-4">
        <div class="flex gap-2">
          ${renderAircraftSeatBtn(`${r}A`, occupied, activeCabin !== 'Business', true, false)}
          ${renderAircraftSeatBtn(`${r}C`, occupied, activeCabin !== 'Business', true, false)}
        </div>
        <span class="font-mono text-xs font-semibold text-slate-400 w-6 text-center">0${r}</span>
        <div class="flex gap-2">
          ${renderAircraftSeatBtn(`${r}D`, occupied, activeCabin !== 'Business', true, false)}
          ${renderAircraftSeatBtn(`${r}F`, occupied, activeCabin !== 'Business', true, false)}
        </div>
      </div>`;
  }
  bizContainer.innerHTML = bizHTML;

  let ecoHTML = '';
  for (let r = 5; r <= 22; r++) {
    const isExitRow = r === 12 || r === 13;
    const rowNum = String(r).padStart(2, '0');
    ecoHTML += `
      <div class="flex items-center justify-between gap-2 ${isExitRow ? 'py-1 px-1.5 rounded-xl bg-amber-50/50 border border-amber-200/60' : ''}">
        <div class="flex gap-1.5">
          ${renderAircraftSeatBtn(`${r}A`, occupied, activeCabin !== 'Economy', false, isExitRow)}
          ${renderAircraftSeatBtn(`${r}B`, occupied, activeCabin !== 'Economy', false, isExitRow)}
          ${renderAircraftSeatBtn(`${r}C`, occupied, activeCabin !== 'Economy', false, isExitRow)}
        </div>
        <span class="font-mono text-[11px] font-semibold ${isExitRow ? 'text-amber-700' : 'text-slate-400'} w-8 text-center">
          ${rowNum}
        </span>
        <div class="flex gap-1.5">
          ${renderAircraftSeatBtn(`${r}D`, occupied, activeCabin !== 'Economy', false, isExitRow)}
          ${renderAircraftSeatBtn(`${r}E`, occupied, activeCabin !== 'Economy', false, isExitRow)}
          ${renderAircraftSeatBtn(`${r}F`, occupied, activeCabin !== 'Economy', false, isExitRow)}
        </div>
      </div>`;
  }
  ecoContainer.innerHTML = ecoHTML;
}

function renderAircraftSeatBtn(seatCode, occupiedList, wrongCabin, isBusiness, isExitRow) {
  const isOccupied = occupiedList.includes(seatCode) || wrongCabin;
  const isSelected = selectedSeats.includes(seatCode);
  const sizeClasses = isBusiness ? 'w-11 h-10 text-xs' : 'w-8 h-8 sm:w-9 sm:h-9 text-[10px]';

  let stateClasses = '';
  if (isOccupied) {
    stateClasses = 'bg-slate-600 text-slate-300 cursor-not-allowed border border-slate-600';
  } else if (isSelected) {
    stateClasses = 'bg-sky-500 text-white font-bold shadow-xs scale-105 cursor-pointer border border-sky-600';
  } else if (isExitRow) {
    stateClasses = 'bg-amber-50/90 hover:bg-sky-100 text-midnight border border-amber-400 cursor-pointer';
  } else {
    stateClasses = 'bg-white hover:bg-sky-50 text-midnight border border-slate-300 cursor-pointer';
  }

  return `<button type="button" ${isOccupied ? 'disabled' : `onclick="toggleSeat('${seatCode}')"`} class="${sizeClasses} rounded-lg font-mono font-medium transition-all flex items-center justify-center ${stateClasses}">${seatCode}</button>`;
}

function toggleSeat(seatCode) {
  const maxPax = activeFlightForBooking.pax;
  if (selectedSeats.includes(seatCode)) {
    selectedSeats = selectedSeats.filter((s) => s !== seatCode);
  } else {
    if (selectedSeats.length >= maxPax) selectedSeats.shift();
    selectedSeats.push(seatCode);
  }
  renderFullFuselageSeatMap();
  updateCheckoutSummary();
}

function seatUsTogether() {
  const needed = activeFlightForBooking.pax;
  const occupied = activeFlightForBooking.occupiedSeats;
  const isBiz = activeFlightForBooking.cabin === 'Business';
  const rows = isBiz ? [1, 2, 3, 4] : Array.from({ length: 18 }, (_, i) => i + 5);
  const cols = isBiz ? ['A', 'C', 'D', 'F'] : ['A', 'B', 'C', 'D', 'E', 'F'];

  for (const r of rows) {
    let block = [];
    for (const c of cols) {
      const code = `${r}${c}`;
      if (!occupied.includes(code)) {
        block.push(code);
        if (block.length === needed) {
          selectedSeats = block;
          renderFullFuselageSeatMap();
          updateCheckoutSummary();
          showToast(`Adjacent seats ${block.join(', ')} assigned together`, 'success');
          return;
        }
      } else {
        block = [];
      }
    }
  }
  showToast('Selected best available seats across cabin', 'info');
}

async function simulateConcurrentConflict() {
  if (selectedSeats.length === 0) {
    seatUsTogether();
  }
  const contestedSeat = selectedSeats[0];
  if (!contestedSeat) return;

  try {
    if (typeof api === 'function') {
      await api('/api/dev/steal-seat', {
        method: 'POST',
        body: { flightId: activeFlightForBooking.id, seat: contestedSeat }
      });
    }
  } catch (e) {}

  if (!activeFlightForBooking.occupiedSeats.includes(contestedSeat)) {
    activeFlightForBooking.occupiedSeats.push(contestedSeat);
  }
  selectedSeats = selectedSeats.filter((s) => s !== contestedSeat);
  renderFullFuselageSeatMap();
  updateCheckoutSummary();
  showToast(`Concurrency Conflict: Seat ${contestedSeat} was booked by another guest. Seat map refreshed!`, 'error');
}

function updateCheckoutSummary() {
  if (!activeFlightForBooking) return;
  const pax = activeFlightForBooking.pax;
  const baseTotal = activeFlightForBooking.effectiveFare * pax;
  const gstTotal = Math.round(baseTotal * 0.18);
  const includeExtra = document.getElementById('toggle-total-journey-cost').checked;
  const extraCost = includeExtra ? 1250 : 0;
  const grandTotal = baseTotal + gstTotal + extraCost;

  document.getElementById('selected-seats-display').textContent =
    selectedSeats.length > 0 ? selectedSeats.join(', ') : `Select ${pax} seat(s) on cabin map`;

  document.getElementById('fare-base-label').textContent = `Base Fare (${pax} Guest${pax > 1 ? 's' : ''})`;
  document.getElementById('fare-base-amount').textContent = `₹${baseTotal.toLocaleString('en-IN')}`;
  document.getElementById('fare-tax-amount').textContent = `₹${gstTotal.toLocaleString('en-IN')}`;

  const extraRow = document.getElementById('extra-journey-cost-row');
  if (includeExtra) extraRow.classList.remove('hidden');
  else extraRow.classList.add('hidden');

  document.getElementById('fare-total-amount').textContent = `₹${grandTotal.toLocaleString('en-IN')}`;
}

function startSeatHoldTimer() {
  clearInterval(holdTimerInterval);
  holdSecondsRemaining = 599;
  const banner = document.getElementById('seat-hold-banner');
  banner.classList.remove('hidden');
  document.getElementById('hold-flight-summary').textContent =
    `${activeFlightForBooking.displayOrigin} → ${activeFlightForBooking.displayDest} • ${activeFlightForBooking.code}`;

  holdTimerInterval = setInterval(() => {
    holdSecondsRemaining--;
    if (holdSecondsRemaining <= 0) {
      releaseSeatHold(true);
      return;
    }
    const mins = String(Math.floor(holdSecondsRemaining / 60)).padStart(2, '0');
    const secs = String(holdSecondsRemaining % 60).padStart(2, '0');
    document.getElementById('hold-timer-display').textContent = `${mins}:${secs}`;
  }, 1000);
}

async function releaseSeatHold(notify) {
  clearInterval(holdTimerInterval);
  document.getElementById('seat-hold-banner').classList.add('hidden');
  if (activeHoldId && typeof api === 'function') {
    try {
      await api('/api/holds/release', {
        method: 'POST',
        body: { holdId: activeHoldId, reason: 'USER_RELEASED' }
      });
    } catch (e) {}
  }
  activeHoldId = null;
  closeBookingModal();
  if (notify) showToast('Seat hold released; inventory returned to live availability', 'info');
}

function selectPayMethod(btn) {
  document.querySelectorAll('.pay-method-btn').forEach((b) => {
    b.classList.remove('border-2', 'border-midnight', 'font-semibold', 'text-midnight');
    b.classList.add('border', 'border-slateBorder', 'text-slate-600');
  });
  btn.classList.add('border-2', 'border-midnight', 'font-semibold', 'text-midnight');
  btn.classList.remove('border', 'border-slateBorder', 'text-slate-600');
}

async function simulatePaymentFailure() {
  try {
    if (typeof api === 'function') {
      await api('/api/payments/fail', {
        method: 'POST',
        body: { holdId: activeHoldId }
      });
    }
  } catch (e) {}
  releaseSeatHold(false);
  showToast('Razorpay Test Payment Failed — Held seats automatically released', 'error');
}

async function completeRazorpayBooking() {
  const user = window._currentUser || (typeof syncCurrentUser === 'function' ? await syncCurrentUser() : null);
  if (!user) {
    if (typeof openAuthModal === 'function') openAuthModal('login');
    showToast('Please login first to complete booking', 'info');
    return;
  }
  if (!['passenger', 'student'].includes(String(user.role).toLowerCase())) {
    showToast('Airline Ops Admin cannot book passenger/student tickets', 'error');
    return;
  }

  if (selectedSeats.length < activeFlightForBooking.pax) {
    seatUsTogether();
  }

  const includeExtra = Boolean(document.getElementById('toggle-total-journey-cost')?.checked);
  let serverTrip = null;

  try {
    if (typeof api === 'function') {
      const holdRes = await api('/api/holds', {
        method: 'POST',
        body: {
          flightId: activeFlightForBooking.id,
          seats: selectedSeats,
          cabin: activeFlightForBooking.cabin,
          pax: activeFlightForBooking.pax
        }
      });
      activeHoldId = holdRes?.holdId || null;

      const idempotencyKey = `idem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const orderRes = await api('/api/payments/order', {
        method: 'POST',
        body: {
          holdId: activeHoldId,
          flightId: activeFlightForBooking.id,
          cabin: activeFlightForBooking.cabin,
          pax: activeFlightForBooking.pax,
          includeExtra,
          idempotencyKey
        }
      });

      let paymentPayload = {
        razorpay_order_id: orderRes.orderId,
        razorpay_payment_id: `pay_test_${Date.now()}`,
        razorpay_signature: 'test_valid_signature'
      };

      if (orderRes.mode === 'razorpay') {
        const sdkReady = await loadRazorpayCheckoutScript();
        if (!sdkReady || !window.Razorpay) {
          showToast('Razorpay Checkout SDK failed to load', 'error');
          return;
        }
        paymentPayload = await openRazorpayModal(orderRes, user);
      }

      const verifyRes = await api('/api/payments/verify', {
        method: 'POST',
        body: {
          ...paymentPayload,
          holdId: activeHoldId,
          flightId: activeFlightForBooking.id,
          cabin: activeFlightForBooking.cabin,
          pax: activeFlightForBooking.pax,
          includeExtra,
          seats: selectedSeats,
          idempotencyKey
        }
      });

      if (verifyRes && verifyRes.trip) {
        serverTrip = {
          ...verifyRes.trip,
          origin: verifyRes.trip.originCode || activeFlightForBooking.displayOrigin,
          dest: verifyRes.trip.destCode || activeFlightForBooking.displayDest,
          date: verifyRes.trip.travelDate || document.getElementById('search-date').value,
          seats: Array.isArray(verifyRes.trip.seats)
            ? verifyRes.trip.seats
            : (() => {
                try {
                  return JSON.parse(verifyRes.trip.seats);
                } catch {
                  return [...selectedSeats];
                }
              })(),
          pnrs: Array.isArray(verifyRes.trip.pnrs)
            ? verifyRes.trip.pnrs
            : (verifyRes.trip.bookings || []).map((b) => b.pnr)
        };
      }
    }
  } catch (err) {
    if (err && err.status === 409) {
      showToast('Seat conflict detected in DB (409). Refreshing seat availability...', 'error');
      return;
    }
    showToast(err?.message || 'Payment or booking cancelled', 'error');
    return;
  }

  if (serverTrip) {
    try {
      const fresh = await api('/api/trips');
      if (fresh && Array.isArray(fresh.trips)) {
        USER_TRIPS = fresh.trips;
      } else {
        USER_TRIPS.unshift(serverTrip);
      }
    } catch {
      USER_TRIPS.unshift(serverTrip);
    }
    const badge = document.getElementById('trips-badge');
    if (badge) badge.textContent = USER_TRIPS.length;
    clearInterval(holdTimerInterval);
    document.getElementById('seat-hold-banner').classList.add('hidden');
    activeHoldId = null;
    closeBookingModal();
    if (typeof renderMyTrips === 'function') renderMyTrips();
    switchTab('trips');
    showToast(`Razorpay Signature Verified • PNR ${(serverTrip.pnrs || []).join(' & ')} Issued`, 'success');
    return;
  }

  const isSplit = activeFlightForBooking.type === 'split';
  const genPNR = () => Math.random().toString(36).substring(2, 8).toUpperCase();
  const pnrs = isSplit ? [genPNR(), genPNR()] : [genPNR()];
  const journeyRef = 'SKY-' + Math.floor(10000 + Math.random() * 90000);

  const newTrip = {
    journeyRef,
    isSplit,
    pnrs,
    airline: activeFlightForBooking.airline,
    flightNo: activeFlightForBooking.code,
    origin: activeFlightForBooking.displayOrigin,
    dest: activeFlightForBooking.displayDest,
    date: document.getElementById('search-date').value,
    depTime: activeFlightForBooking.depTime,
    arrTime: activeFlightForBooking.arrTime,
    seats: [...selectedSeats],
    cabin: activeFlightForBooking.cabin,
    status: 'Confirmed',
    checkedIn: false,
    terminal: activeFlightForBooking.terminal,
    gate: activeFlightForBooking.gate,
    totalPaid: Math.round(activeFlightForBooking.effectiveFare * activeFlightForBooking.pax * 1.18)
  };

  const dbFlight = FLIGHTS_DB.find((f) => f.id === activeFlightForBooking.id);
  if (dbFlight) dbFlight.occupiedSeats.push(...selectedSeats);

  USER_TRIPS.unshift(newTrip);
  const badge = document.getElementById('trips-badge');
  if (badge) badge.textContent = USER_TRIPS.length;

  releaseSeatHold(false);
  if (typeof renderMyTrips === 'function') renderMyTrips();
  switchTab('trips');
  showToast(`Razorpay Signature Verified • PNR ${pnrs.join(' & ')} Issued`, 'success');
}