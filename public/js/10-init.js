window.loadAdminOverviewFromApi = async function () {
  try {
    const data = await api('/api/admin/overview');
    if (Array.isArray(data.flights) && data.flights.length > 0) {
      ADMIN_FLIGHTS = data.flights;
    }
    if (Array.isArray(data.manifest)) {
      GATE_MANIFEST = data.manifest;
    }
    if (typeof renderAdminDashboard === 'function') {
      renderAdminDashboard();
    }
  } catch (err) {
    if (err?.status === 403) {
      showToast('Airline Ops access required', 'error');
    }
  }
};

window.addEventListener('load', async () => {
  try {
    await api('/api/auth/me');
  } catch (_err) {
    try {
      await api('/api/auth/switch', { method: 'POST', body: { role: 'passenger' } });
    } catch (_e) {}
  }

  try {
    const data = await api('/api/trips');
    if (Array.isArray(data.trips)) {
      USER_TRIPS = data.trips;
      renderMyTrips();
      const badge = document.getElementById('trips-badge');
      if (badge) badge.textContent = USER_TRIPS.length;
    }
  } catch (_err) {}

  await window.loadAdminOverviewFromApi();
});

document.addEventListener('click', (e) => {
  const target = e.target?.closest?.('[onclick*="admin"], [data-tab="admin"], [data-role="admin"]');
  if (target) {
    setTimeout(() => window.loadAdminOverviewFromApi?.(), 150);
  }
});