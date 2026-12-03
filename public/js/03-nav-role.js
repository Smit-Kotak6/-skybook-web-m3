// 3. NAVIGATION & ROLE SWITCHING
    function switchTab(tab) {
      ['search', 'trips', 'calendar', 'admin'].forEach(t => {
        document.getElementById(`view-${t}`).classList.add('hidden');
        const navBtn = document.getElementById(`nav-${t}`);
        if (navBtn) {
          navBtn.classList.remove('bg-midnight', 'text-white');
          navBtn.classList.add('text-slate-600');
        }
      });

      document.getElementById(`view-${tab}`).classList.remove('hidden');
      const activeBtn = document.getElementById(`nav-${tab}`);
      if (activeBtn) {
        activeBtn.classList.add('bg-midnight', 'text-white');
        activeBtn.classList.remove('text-slate-600');
      }
      if (window.lucide && typeof window.lucide.createIcons === 'function') { window.lucide.createIcons(); }
    }

    function setRole(role) {
      const passBtn = document.getElementById('role-passenger-btn');
      const adminBtn = document.getElementById('role-admin-btn');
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

    function openAuthModal() {
      showToast('Signed in as Aarav Rao (Passenger & Airline Ops RBAC)', 'success');
    }
