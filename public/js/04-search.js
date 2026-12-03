// 4. FLIGHT SEARCH & SPLIT-TICKET ENGINE
    function toggleSplitMode(mode) {
      currentSplitMode = mode;
      const allBtn = document.getElementById('mode-all-btn');
      const advBtn = document.getElementById('mode-advisor-btn');

      if (mode === 'advisor') {
        advBtn.classList.add('bg-midnight', 'text-white');
        advBtn.classList.remove('text-slate-600');
        allBtn.classList.remove('bg-white', 'text-midnight', 'shadow-2xs');
        allBtn.classList.add('text-slate-600');
        showToast('Smart & Safe Advisor: Ranked by price, duration & safe connection buffer', 'info');
      } else {
        allBtn.classList.add('bg-white', 'text-midnight', 'shadow-2xs');
        allBtn.classList.remove('text-slate-600');
        advBtn.classList.remove('bg-midnight', 'text-white');
        advBtn.classList.add('text-slate-600');
      }
      runFlightSearch();
    }

    function updatePriceSlider(val) {
      maxPriceFilter = parseInt(val, 10);
      document.getElementById('price-slider-val').textContent = `₹${maxPriceFilter.toLocaleString('en-IN')}`;
      runFlightSearch();
    }

    function setTimeFilter(slot) {
      currentTimeFilter = slot;
      document.querySelectorAll('.time-btn').forEach(btn => {
        btn.classList.remove('border-midnight', 'bg-midnight', 'text-white');
        btn.classList.add('border-slateBorder', 'bg-porcelain', 'text-slate-700');
      });
      const active = document.getElementById(`time-${slot}`);
      active.classList.add('border-midnight', 'bg-midnight', 'text-white');
      active.classList.remove('border-slateBorder', 'bg-porcelain', 'text-slate-700');
      runFlightSearch();
    }

    function setSort(sortBy) {
      currentSort = sortBy;
      document.querySelectorAll('.sort-pill').forEach(btn => {
        btn.classList.remove('bg-midnight', 'text-white');
        btn.classList.add('bg-iceSoft', 'text-slate-600');
      });
      const active = document.getElementById(`sort-${sortBy}`);
      active.classList.add('bg-midnight', 'text-white');
      active.classList.remove('bg-iceSoft', 'text-slate-600');
      runFlightSearch();
    }

    function resetFilters() {
      document.querySelector('input[name="stopFilter"][value="all"]').checked = true;
      document.querySelectorAll('.airline-checkbox').forEach(cb => cb.checked = true);
      updatePriceSlider(25000);
      document.getElementById('price-range-slider').value = 25000;
      setTimeFilter('all');
      setSort('smart');
    }

    function runFlightSearch() {
      const origin = selectedOriginCode;
      const dest = selectedDestCode;
      const cabin = (document.getElementById('search-cabin')?.value || 'Economy');
      const pax = parseInt((document.getElementById('search-pax')?.value || '2'), 10);

      document.getElementById('results-route-title').textContent = `${AIRPORTS[origin].name} (${origin}) to ${AIRPORTS[dest].name} (${dest})`;

      const stopFilter = document.querySelector('input[name="stopFilter"]:checked').value;
      const checkedAirlines = Array.from(document.querySelectorAll('.airline-checkbox:checked')).map(cb => cb.value);

      const corridorMultiplier = (origin === 'DXB' || dest === 'DXB') ? 2.15 : 1;

      let results = FLIGHTS_DB.map(f => ({
        ...f,
        displayOrigin: origin,
        displayDest: dest,
        effectiveFare: Math.round((cabin === 'Business' ? f.baseFare * 2.3 : f.baseFare) * corridorMultiplier)
      }));

      if (stopFilter === 'direct') results = results.filter(f => f.type === 'direct');
      if (stopFilter === 'split') results = results.filter(f => f.type === 'split');

      results = results.filter(f => checkedAirlines.some(a => f.airline.includes(a)));
      results = results.filter(f => f.effectiveFare <= maxPriceFilter);

      if (currentTimeFilter !== 'all') {
        results = results.filter(f => f.slot === currentTimeFilter);
      }

      if (currentSplitMode === 'advisor') {
        results.sort((a, b) => {
          const riskPenalty = f => (f.riskRating === 'Tight Connection' ? 4500 : 0);
          return (a.effectiveFare + riskPenalty(a)) - (b.effectiveFare + riskPenalty(b));
        });
      } else if (currentSort === 'cheapest') {
        results.sort((a, b) => a.effectiveFare - b.effectiveFare);
      } else if (currentSort === 'fastest') {
        results.sort((a, b) => a.durationMins - b.durationMins);
      } else if (currentSort === 'earliest') {
        results.sort((a, b) => a.depTime.localeCompare(b.depTime));
      }

      document.getElementById('flight-count-label').textContent = `${results.length} curated itineraries found for ${pax} guest(s) • ${cabin}`;
      renderFlightCards(results, cabin);
    }

    function renderFlightCards(flights, cabin) {
      const container = document.getElementById('flight-results-container');
      if (flights.length === 0) {
        container.innerHTML = `
          <div class="bg-white rounded-3xl p-12 text-center border border-slateBorder">
            <p class="font-serif text-2xl text-midnight">No flights match your active filter criteria.</p>
            <button onclick="resetFilters()" class="mt-4 px-5 py-2.5 rounded-full bg-midnight text-white text-xs font-semibold">Reset Filters</button>
          </div>`;
        return;
      }

      container.innerHTML = flights.map(f => {
        const isSplit = f.type === 'split';
        const isTight = f.riskRating === 'Tight Connection';

        const splitSection = isSplit ? `
          <div class="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-2.5">
              <span class="font-semibold ${isTight ? 'text-rose-700 bg-rose-50 border border-rose-200' : 'text-skyAccent bg-iceTint border border-sky-200'} px-2.5 py-0.5 rounded-full">
                ${f.riskRating}
              </span>
              <span class="text-slate-600">${f.layoverText}</span>
            </div>
            <span class="font-mono text-[11px] text-slate-500">${f.baggage}</span>
          </div>
          ${f.transferType === 'different-airport' ? `
            <div class="mt-2.5 px-3.5 py-2 rounded-xl bg-rose-50/70 border border-rose-200/80 text-xs text-rose-900">
              <strong>Self-Transfer Notice:</strong> Collect checked baggage upon arrival, complete 45m ground airport transfer, and re-check baggage for Leg 2.
            </div>
          ` : ''}
        ` : '';

        return `
          <div class="bg-white hover:border-skyAccent/60 rounded-3xl p-5 sm:p-6 border border-slateBorder shadow-2xs hover:shadow-md transition-all">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div class="md:w-1/4">
                <div class="flex items-center gap-3">
                  <span class="w-9 h-9 rounded-full bg-iceSoft border border-slateBorder flex items-center justify-center font-mono text-xs font-bold text-midnight">
                    ${f.code.slice(0, 2)}
                  </span>
                  <div>
                    <div class="font-semibold text-sm text-midnight">${f.airline}</div>
                    <div class="font-mono text-xs text-slate-400">${f.code} • ${f.aircraft}</div>
                  </div>
                </div>
                <div class="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  <span class="${f.priceInsight.includes('Low') ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-slate-600 bg-porcelain border-slateBorder'} px-2.5 py-0.5 rounded-full border font-medium">
                    ${f.priceInsight}
                  </span>
                  ${isSplit ? `<span class="text-slate-700 bg-iceSoft border border-slateBorder px-2.5 py-0.5 rounded-full font-medium">Split-Ticket (2 PNRs)</span>` : ''}
                </div>
              </div>

              <div class="md:w-2/4 flex items-center justify-between gap-4">
                <div>
                  <div class="font-mono text-2xl font-bold text-midnight">${f.depTime}</div>
                  <div class="font-mono text-xs font-semibold text-slate-500">${f.displayOrigin}</div>
                </div>

                <div class="flex-1 text-center px-2">
                  <div class="text-xs font-medium text-slate-500">${f.durationText}</div>
                  <div class="relative my-2 flex items-center">
                    <div class="w-full border-t border-slate-300"></div>
                    <span class="px-2.5 bg-white text-[11px] font-mono ${isSplit ? 'text-skyAccent font-semibold' : 'text-slate-600'}">
                      ${isSplit ? `1 Stop (${f.via})` : 'Non-Stop'}
                    </span>
                  </div>
                  <div class="text-[11px] text-slate-400">${cabin} • ${f.delayRisk}</div>
                </div>

                <div class="text-right">
                  <div class="font-mono text-2xl font-bold text-midnight">${f.arrTime}</div>
                  <div class="font-mono text-xs font-semibold text-slate-500">${f.displayDest}</div>
                </div>
              </div>

              <div class="md:w-1/4 flex md:flex-col items-center md:items-end justify-between border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                <div class="md:text-right">
                  <div class="font-mono text-2xl font-bold text-midnight">₹${f.effectiveFare.toLocaleString('en-IN')}</div>
                  <div class="text-[11px] text-slate-400">per adult • +18% GST</div>
                </div>
                <button onclick="openSeatSelectionModal('${f.id}')" class="mt-0 md:mt-3 px-5 py-2.5 rounded-full bg-midnight hover:bg-skyAccent text-white text-xs font-semibold transition-all cursor-pointer">
                  Select & Choose Seats
                </button>
              </div>
            </div>
            ${splitSection}
          </div>
        `;
      }).join('');
    }
