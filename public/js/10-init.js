window.addEventListener('load', async () => {
  try {
    await api('/api/auth/me');
  } catch (err) {
    if (err.status === 401) {
      try {
        await api('/api/auth/switch', { method: 'POST', body: { role: 'passenger' } });
      } catch (e) {}
    }
  }

  try {
    const data = await api('/api/trips');
    if (Array.isArray(data.trips)) {
      USER_TRIPS = data.trips;
      renderMyTrips();
      const badge = document.getElementById('trips-badge');
      if (badge) badge.textContent = USER_TRIPS.length;
    }
  } catch (err) {}
});

window.loadAdminOverviewFromApi = async function () {
  try {
    const data = await api('/api/admin/overview');
    if (Array.isArray(data.flights)) ADMIN_FLIGHTS = data.flights;
    if (Array.isArray(data.manifest)) GATE_MANIFEST = data.manifest;
    renderAdminDashboard();
  } catch (err) {
    if (err.status === 403) {
      showToast('Airline Ops access required', 'error');
    }
  }
};