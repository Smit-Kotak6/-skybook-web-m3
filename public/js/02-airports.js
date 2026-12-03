// 2. AIRPORT AUTOCOMPLETE DROPDOWN LOGIC
    function openAirportDropdown(field) {
      filterAirportDropdown(field, '');
    }

    function filterAirportDropdown(field, query) {
      const dropdown = document.getElementById(`${field}-dropdown`);
      const q = query.toLowerCase();
      const matches = Object.values(AIRPORTS).filter(a =>
        a.code.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) || a.airport.toLowerCase().includes(q)
      );

      dropdown.innerHTML = matches.map(a => `
        <button type="button" onclick="selectAirport('${field}', '${a.code}')" class="w-full text-left px-4 py-2.5 hover:bg-iceTint flex items-center justify-between text-xs transition-colors">
          <div>
            <div class="font-semibold text-midnight">${a.name} — ${a.airport}</div>
            <div class="text-[11px] text-slate-400">Terminal ${a.terminal}</div>
          </div>
          <span class="font-mono font-bold text-skyAccent">${a.code}</span>
        </button>
      `).join('');
      dropdown.classList.remove('hidden');
    }

    function selectAirport(field, code) {
      const a = AIRPORTS[code];
      if (field === 'origin') {
        selectedOriginCode = code;
        document.getElementById('origin-input').value = `${a.name} (${a.code}) — ${a.airport}`;
        document.getElementById('origin-code-tag').textContent = code;
        document.getElementById('origin-dropdown').classList.add('hidden');
      } else {
        selectedDestCode = code;
        document.getElementById('dest-input').value = `${a.name} (${a.code}) — ${a.airport}`;
        document.getElementById('dest-code-tag').textContent = code;
        document.getElementById('dest-dropdown').classList.add('hidden');
      }
      runFlightSearch();
      renderExecutiveCalendar();
    }

    function swapAirports() {
      const temp = selectedOriginCode;
      selectAirport('origin', selectedDestCode);
      selectAirport('dest', temp);
    }

    function quickRoute(org, dst) {
      selectAirport('origin', org);
      selectAirport('dest', dst);
      showToast(`Loaded schedules for ${org} → ${dst}`, 'info');
    }
