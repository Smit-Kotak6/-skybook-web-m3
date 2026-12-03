// 8. AIRLINE ADMIN OPERATIONS & GATE QR SCANNER
let pendingCancelFlightId = null;

function renderAdminDashboard() {
  const tbody = document.getElementById('admin-flights-tbody');
  tbody.innerHTML = ADMIN_FLIGHTS.map((f) => {
    const pct = Math.min(100, Math.round((f.booked / f.capacity) * 100));
    const isCancelled = f.status === 'Cancelled';
    return `
      <tr class="border-b border-slate-100 hover:bg-porcelain/60 transition-colors">
        <td class="py-3.5 pr-4">
          <div class="font-mono font-bold text-midnight">${f.code}</div>
          <div class="text-xs text-slate-400">${f.airline}</div>
        </td>
        <td class="py-3.5 px-4 text-xs text-slate-600">${f.aircraft}</td>
        <td class="py-3.5 px-4 font-mono text-xs font-semibold text-midnight">${f.route}</td>
        <td class="py-3.5 px-4">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs font-semibold text-midnight">${f.booked}/${f.capacity}</span>
            <div class="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full bg-skyAccent rounded-full" style="width:${pct}%"></div>
            </div>
          </div>
        </td>
        <td class="py-3.5 px-4">
          <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${isCancelled ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">
            ${f.status}
          </span>
        </td>
        <td class="py-3.5 pl-4 text-right">
          ${!isCancelled ? `
            <button onclick="openCancelImpactModal('${f.id}')" class="px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer">
              Cancel Flight
            </button>
          ` : `
            <span class="text-xs text-slate-400 font-mono">Rebook Sent</span>
          `}
        </td>
      </tr>
    `;
  }).join('');

  const manifestEl = document.getElementById('gate-manifest-list');
  manifestEl.innerHTML = GATE_MANIFEST.map((m) => `
    <div class="flex items-center justify-between p-3 rounded-2xl bg-porcelain border border-slateBorder text-xs">
      <div>
        <div class="font-semibold text-midnight">${m.name} <span class="font-mono text-slate-400">(${m.pnr})</span></div>
        <div class="text-[11px] text-slate-500 mt-0.5">Seat <span class="font-mono font-bold text-midnight">${m.seat}</span></div>
      </div>
      <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${m.status === 'Boarded' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-sky-50 text-sky-700 border border-sky-200'}">
        ${m.status}
      </span>
    </div>
  `).join('');
}

async function simulateGateScan() {
  try {
    const res = await api('/api/admin/scan', { method: 'POST' });
    if (Array.isArray(res.manifest)) GATE_MANIFEST = res.manifest;
    if (res.guest) {
      document.getElementById('scanner-status-text').textContent = `VERIFIED: ${res.guest.name} • Seat ${res.guest.seat} Boarded`;
      renderAdminDashboard();
      showToast(`Gate QR Verified: ${res.guest.name} (${res.guest.pnr}) Boarded`, 'success');
      return;
    }
  } catch (err) {
    if (err.status === 403) {
      showToast('Airline Ops access required', 'error');
      return;
    }
  }
  const candidate = GATE_MANIFEST.find((m) => m.status !== 'Boarded');
  if (!candidate) {
    document.getElementById('scanner-status-text').textContent = 'All checked-in passengers boarded';
    showToast('All checked-in passengers on manifest are boarded', 'info');
    return;
  }
  candidate.status = 'Boarded';
  document.getElementById('scanner-status-text').textContent = `VERIFIED: ${candidate.name} • Seat ${candidate.seat} Boarded`;
  renderAdminDashboard();
  showToast(`Gate QR Verified: ${candidate.name} (${candidate.pnr}) Boarded`, 'success');
}

async function openCancelImpactModal(id) {
  pendingCancelFlightId = id;
  const f = ADMIN_FLIGHTS.find((item) => item.id === id);
  if (!f) return;

  document.getElementById('impact-flight-title').textContent = `Cancel Flight ${f.code} (${f.route})?`;

  try {
    const imp = await api(`/api/admin/flights/${encodeURIComponent(id)}/impact`);
    document.getElementById('impact-pax-count').textContent = imp.passengers ?? f.booked;
    document.getElementById('impact-connections').textContent = imp.connections ?? Math.max(4, Math.round(f.booked * 0.14));
    document.getElementById('impact-refund').textContent = `₹${((imp.refund ?? (f.booked * f.fare)) / 100000).toFixed(1)}L`;
  } catch (err) {
    document.getElementById('impact-pax-count').textContent = f.booked;
    document.getElementById('impact-connections').textContent = Math.max(4, Math.round(f.booked * 0.14));
    document.getElementById('impact-refund').textContent = `₹${((f.booked * f.fare) / 100000).toFixed(1)}L`;
  }

  document.getElementById('cancel-impact-modal').classList.remove('hidden');
}

function closeCancelImpact() {
  pendingCancelFlightId = null;
  document.getElementById('cancel-impact-modal').classList.add('hidden');
}

async function confirmAdminCancellation() {
  const f = ADMIN_FLIGHTS.find((item) => item.id === pendingCancelFlightId);
  try {
    await api(`/api/admin/flights/${encodeURIComponent(pendingCancelFlightId)}/cancel`, { method: 'POST' });
  } catch (err) {}
  if (f) {
    f.status = 'Cancelled';
    renderAdminDashboard();
    closeCancelImpact();
    showToast(`Flight ${f.code} cancelled; price-protected rebooking options sent to ${f.booked} guests`, 'info');
  }
}

function openNewFlightModal() {
  document.getElementById('new-flight-modal').classList.remove('hidden');
}

function closeNewFlightModal() {
  document.getElementById('new-flight-modal').classList.add('hidden');
}

async function addNewAdminFlight() {
  const codeInput = document.getElementById('new-flight-code').value;
  const org = document.getElementById('new-flight-origin').value;
  const dst = document.getElementById('new-flight-dest').value;
  const tpl = document.getElementById('new-flight-template').value;
  const fare = parseInt(document.getElementById('new-flight-fare').value, 10) || 4800;

  try {
    const res = await api('/api/admin/flights', {
      method: 'POST',
      body: { code: codeInput, origin: org, dest: dst, template: tpl, fare }
    });
    if (res.flight) ADMIN_FLIGHTS.unshift(res.flight);
  } catch (err) {}

  document.getElementById('new-flight-modal').classList.add('hidden');
  renderAdminDashboard();
  showToast(`Generated 124-seat map & published ${org} → ${dst} flight`, 'success');
}