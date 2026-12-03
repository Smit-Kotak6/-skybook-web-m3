    // 3. NAVIGATION & ROLE SWITCHING
    function switchTab(tab) {
      ['search', 'trips', 'calendar', 'admin'].forEach(t => {
        const viewEl = document.getElementById(`view-${t}`);
        if (viewEl) viewEl.classList.add('hidden');
        const navBtn = document.getElementById(`nav-${t}`);
        if (navBtn) {
          navBtn.classList.remove('bg-midnight', 'text-white');
          navBtn.classList.add('text-slate-600');
        }
      });

      const targetView = document.getElementById(`view-${tab}`);
      if (targetView) targetView.classList.remove('hidden');
      const activeBtn = document.getElementById(`nav-${tab}`);
      if (activeBtn) {
        activeBtn.classList.add('bg-midnight', 'text-white');
        activeBtn.classList.remove('text-slate-600');
      }
      if (window.lucide && typeof window.lucide.createIcons === 'function') { window.lucide.createIcons(); }
    }

    async function setRole(role) {
      const passBtn = document.getElementById('role-passenger-btn');
      const adminBtn = document.getElementById('role-admin-btn');
      try {
        if (typeof api === 'function') {
          await api('/api/auth/switch', { method: 'POST', body: { role } });
        }
      } catch (e) {}

      if (role === 'admin') {
        adminBtn.classList.add('bg-midnight', 'text-white');
        adminBtn.classList.remove('text-slate-500');
        passBtn.classList.remove('bg-white', 'text-midnight', 'shadow-2xs');
        passBtn.classList.add('text-slate-500');
        switchTab('admin');
        showToast('Switched to Airline Operations Control', 'info');
      } else {
        passBtn.classList.add('bg-white', 'text-midnight', 'shadow-2xs');
        passBtn.classList.remove('text-slate-500');
        adminBtn.classList.remove('bg-midnight', 'text-white');
        adminBtn.classList.add('text-slate-500');
        switchTab('search');
        showToast('Switched to Passenger View', 'info');
      }
    }

    async function openAuthModal() {
      try {
        if (typeof api === 'function') {
          const me = await api('/api/auth/me');
          if (me && me.user) {
            showToast(`Signed in as ${me.user.name} (${me.user.role})`, 'success');
            return;
          }
        }
      } catch (e) {}
      showToast('Signed in as Aarav Rao (Passenger & Airline Ops RBAC)', 'success');
    }