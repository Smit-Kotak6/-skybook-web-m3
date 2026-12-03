// 6. EXECUTIVE 30-DAY FARE CALENDAR MATRIX
    function renderExecutiveCalendar() {
      const origin = selectedOriginCode;
      const dest = selectedDestCode;
      document.getElementById('cal-route-subtitle').textContent =
        `Lowest available fares for ${AIRPORTS[origin].name} (${origin}) → ${AIRPORTS[dest].name} (${dest}) • Click any date to apply`;

      const barChart = document.getElementById('fare-bar-chart');
      const grid = document.getElementById('executive-calendar-grid');
      const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

      let barsHTML = '';
      let gridHTML = '';
      const base = (origin === 'DXB' || dest === 'DXB') ? 9800 : 3890;

      for (let d = 1; d <= 30; d++) {
        const fare = base + ((d * 410) % 2350);
        const isLow = fare < base + 650;
        const heightPct = Math.min(100, Math.max(32, Math.round(((fare - base + 400) / 2800) * 100)));
        const dayStr = String(d).padStart(2, '0');
        const dow = daysOfWeek[(d - 1) % 7];

        barsHTML += `
          <button
            onclick="selectCalendarDate('2026-12-${dayStr}', ${fare})"
            title="${dow}, ${dayStr} Dec: ₹${fare.toLocaleString('en-IN')}"
            class="flex-1 rounded-t-md transition-all hover:opacity-80 ${isLow ? 'bg-midnight' : 'bg-slate-300'}"
            style="height: ${heightPct}%"
          ></button>`;

        gridHTML += `
          <button
            onclick="selectCalendarDate('2026-12-${dayStr}', ${fare})"
            class="p-3 rounded-2xl border text-left transition-all hover:border-midnight ${isLow ? 'bg-iceTint/80 border-sky-200' : 'bg-porcelain border-slateBorder'}"
          >
            <div class="flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>${dow} ${dayStr}</span>
              ${isLow ? '<span class="text-skyAccent font-semibold">Low</span>' : ''}
            </div>
            <div class="font-mono text-sm font-bold text-midnight mt-1.5">₹${fare.toLocaleString('en-IN')}</div>
          </button>`;
      }

      barChart.innerHTML = barsHTML;
      grid.innerHTML = gridHTML;
    }

    function selectCalendarDate(dateVal, fare) {
      document.getElementById('search-date').value = dateVal;
      switchTab('search');
      runFlightSearch();
      showToast(`Selected ${dateVal} • Lowest fare ₹${fare.toLocaleString('en-IN')}`, 'success');
    }

    function triggerPriceAlert() {
      showToast(`Fare Price Alert active for ${selectedOriginCode} → ${selectedDestCode}`, 'success');
    }
