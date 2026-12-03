// 8. AIRLINE ADMIN OPERATIONS & GATE SCANNER
    function renderAdminDashboard() {
      const tbody = document.getElementById('admin-flights-tbody');
      tbody.innerHTML = ADMIN_FLIGHTS.map(f => {
        const pct = Math.round((f.booked / f.capacity) * 100);
        const isCancelled = f.status === 'Cancelled';
        return `
          <tr class="hover:bg-porcelain transition-colors">
            <td class="py-4 px-5">
              <div class="font-semibold text-midnight">${f.airline} • <span class="font-mono">${f.code}</span></div>
              <div class="text-xs text-slate-400">${f.aircraft}</div>
            </td>
            <td class="py-4 px-4 font-mono text-xs font-semibold text-midnight">${f.route}</td>
            <td class="py-4 px-4">
              <div class="font-mono text-xs font-semibold">${f.booked}/${f.capacity} (${pct}%)</div>
              <div class="w-24 bg-iceSoft h-1.5 rounded-full mt-1 overflow-hidden">
                <div class="bg-midnight h-full rounded-full" style="width:${pct}%"></div>
              </div>
            </td>
            <td class="py-4 px-4">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${isCancelled ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">
                ${f.status}
              </span>
            </td>
            <td class="py-4 px-5 text-right">
              ${!isCancelled ? `
                <button onclick="openCancelImpactModal('${f.id}')" class="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-semibold transition-all">
                  Simulate Cancel
                </button>
              ` : `<span class="text-xs text-slate-400 font-mono">Rebooking Offered</span>`}
            </td>
          </tr>`;
      }).join('');

      document.getElementById('kpi-active-flights').textContent = ADMIN_FLIGHTS.filter(f => f.status === 'Scheduled').length;

      const manifestEl = document.getElementById('gate-manifest-list');
      manifestEl.innerHTML = GATE_MANIFEST.map(m => `
        <div class="flex items-center justify-between p-2.5 rounded-xl bg-porcelain border border-slateBorder text-xs">
          <div>
            <div class="font-semibold text-midnight">${m.name} <span class="font-mono text-slate-400">(${m.seat})</span></div>
            <div class="font-mono text-[10px] text-slate-500">PNR: ${m.pnr}</div>
          </div>
          <span class="px-2 py-0.5 rounded-full font-semibold text-[10px] ${m.status === 'Boarded' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-iceTint text-skyAccent border border-sky-200'}">
            ${m.status}
          </span>
        </div>`).join('');

      const boarded = GATE_MANIFEST.filter(m => m.status === 'Boarded').length;
      document.getElementById('kpi-boarded-count').textContent = `${140 + boarded} / 168`;
    }

    function simulateGateScan() {
      const nextGuest = GATE_MANIFEST.find(m => m.status === 'Checked-In');
      if (nextGuest) {
        nextGuest.status = 'Boarded';
        document.getElementById('scanner-status-text').textContent = `VERIFIED: ${nextGuest.name} • Seat ${nextGuest.seat} Boarded`;
        renderAdminDashboard();
        showToast(`Gate QR Verified: ${nextGuest.name} (${nextGuest.pnr}) Boarded`, 'success');
      } else {
        document.getElementById('scanner-status-text').textContent = 'All checked-in passengers boarded';
        showToast('All checked-in passengers on manifest are boarded', 'info');
      }
    }

    function openCancelImpactModal(id) {
      pendingCancelFlightId = id;
      const f = ADMIN_FLIGHTS.find(item => item.id === id);
      document.getElementById('impact-flight-title').textContent = `Cancel Flight ${f.code} (${f.route})?`;
      document.getElementById('impact-pax-count').textContent = f.booked;
      document.getElementById('impact-connections').textContent = Math.max(4, Math.round(f.booked * 0.14));
      document.getElementById('impact-refund').textContent = `₹${((f.booked * f.fare) / 100000).toFixed(1)}L`;
      document.getElementById('cancel-impact-modal').classList.remove('hidden');
    }

    function closeCancelImpact() {
      document.getElementById('cancel-impact-modal').classList.add('hidden');
    }

    function confirmAdminCancellation() {
      const f = ADMIN_FLIGHTS.find(item => item.id === pendingCancelFlightId);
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

    function addNewAdminFlight() {
      const codeInput = document.getElementById('new-flight-code').value;
      const org = document.getElementById('new-flight-origin').value;
      const dst = document.getElementById('new-flight-dest').value;
      const tpl = document.getElementById('new-flight-template').value;
      const fare = parseInt(document.getElementById('new-flight-fare').value, 10) || 4800;

      const cap = tpl.includes('256') ? 256 : 124;
      ADMIN_FLIGHTS.unshift({
        id: 'FL-' + Math.floor(200 + Math.random() * 700),
        code: codeInput.split('•')[1]?.trim() || 'UK-981',
        airline: codeInput.split('•')[0]?.trim() || 'Vistara Atelier',
        aircraft: tpl,
        route: `${org} → ${dst}`,
        booked: 12,
        capacity: cap,
        status: 'Scheduled',
        fare
      });

      document.getElementById('new-flight-modal').classList.add('hidden');
      renderAdminDashboard();
      showToast(`Generated ${cap}-seat map & published ${org} → ${dst} flight`, 'success');
    }
