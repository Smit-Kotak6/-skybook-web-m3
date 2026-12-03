async function renderExecutiveCalendar() {
      const origin = selectedOriginCode;
      const dest = selectedDestCode;
      const cabin = document.getElementById('search-cabin')?.value || 'Economy';
      const dateVal = document.getElementById('search-date')?.value || '2026-12-14';
      const monthStr = dateVal.slice(0, 7) || '2026-12';

      document.getElementById('cal-route-subtitle').textContent =
        `Lowest available fares for ${AIRPORTS[origin].name} (${origin}) → ${AIRPORTS[dest].name} (${dest}) • Click any date to apply`;

      const barChart = document.getElementById('fare-bar-chart');
      const grid = document.getElementById('executive-calendar-grid');
      const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

      let apiDays = [];
      try {
        const res = await api(`/api/fares/calendar?from=${origin}&to=${dest}&cabin=${encodeURIComponent(cabin)}&month=${monthStr}`);
        apiDays = res.days || [];
      } catch (e) {}

      const fareByDate = new Map(apiDays.map((d) => [d.date, d.fare]));
      const numericFares = apiDays.map((d) => d.fare);
      const base = numericFares.length > 0 ? Math.min(...numericFares) : 3890;

      let barsHTML = '';
      let gridHTML = '';

      for (let d = 1; d <= 30; d++) {
        const dayStr = String(d).padStart(2, '0');
        const fullDate = `${monthStr}-${dayStr}`;
        const fare = fareByDate.get(fullDate) || (base + ((d * 410) % 2350));
        const isLow = fare < base + 650;
        const heightPct = Math.min(100, Math.max(32, Math.round(((fare - base + 400) / 2800) * 100)));
        const dow = daysOfWeek[(d - 1) % 7];

        barsHTML += `
          <button
            onclick="selectCalendarDate('${fullDate}', ${fare})"
            title="${dow}, ${dayStr} Dec: ₹${fare.toLocaleString('en-IN')}"
            class="flex-1 rounded-t-md transition-all hover:opacity-80 ${isLow ? 'bg-midnight' : 'bg-slate-300'}"
            style="height: ${heightPct}%"
          ></button>`;

        gridHTML += `
          <button
            onclick="selectCalendarDate('${fullDate}', ${fare})"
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