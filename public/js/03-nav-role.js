// 3. NAVIGATION, AUTH MODAL & STRICT ROLE ISOLATION (PASSENGER / STUDENT / ADMIN)
window._currentUser = null;
let _authMode = 'login'; // 'login' | 'signup'

async function syncCurrentUser() {
  try {
    if (typeof api === 'function') {
      const me = await api('/api/auth/me');
      if (me && me.user) {
        window._currentUser = {
          ...me.user,
          role: String(me.user.role || '').toLowerCase()
        };
        applyRoleUILock(window._currentUser);
        return window._currentUser;
      }
    }
  } catch (e) {}
  window._currentUser = null;
  applyRoleUILock(null);
  return null;
}

function applyRoleUILock(user) {
  const role = user ? String(user.role).toLowerCase() : null;
  const studentNav = document.getElementById('nav-student');
  const passengerNav = document.getElementById('nav-passenger');
  const adminNav = document.getElementById('nav-admin');
  const authBtn = document.getElementById('auth-account-btn');

  if (authBtn) {
    authBtn.textContent = user
      ? `${user.name} (${role.toUpperCase()})`
      : 'Login / Sign Up';
  }

  if (studentNav) {
    studentNav.classList.toggle('hidden', role === 'passenger' || role === 'admin');
  }
  if (passengerNav) {
    passengerNav.classList.toggle('hidden', role === 'student' || role === 'admin');
  }
  if (adminNav) {
    adminNav.classList.toggle('hidden', role !== 'admin');
  }
}

async function switchTab(tab) {
  const user = window._currentUser || (await syncCurrentUser());
  const role = user ? String(user.role).toLowerCase() : null;

  if (tab === 'admin' && role !== 'admin') {
    showToast('Access Denied: Only Airline Ops Admin can open Admin panel', 'error');
    return;
  }

  if (tab === 'student' && role !== 'student') {
    showToast('Access Denied: Student account required — Passengers cannot access Student portal', 'error');
    return;
  }

  if (tab === 'passenger' && role === 'student') {
    showToast('Access Denied: Students cannot access Passenger-only view', 'error');
    return;
  }

  if ((tab === 'trips' || tab === 'calendar' || tab === 'search') && role === 'admin') {
    showToast('Airline Ops Admin is isolated from Passenger/Student booking views', 'error');
    return;
  }

  ['search', 'trips', 'calendar', 'student', 'admin'].forEach((t) => {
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
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

async function setRole(role) {
  const targetRole = String(role || '').toLowerCase();
  const currentRole = window._currentUser ? String(window._currentUser.role).toLowerCase() : null;

  if (currentRole && currentRole !== targetRole && currentRole !== 'admin') {
    showToast(`Locked to ${currentRole.toUpperCase()} account — cannot switch to ${targetRole.toUpperCase()}`, 'error');
    return;
  }

  try {
    if (typeof api === 'function') {
      const res = await api('/api/auth/switch', { method: 'POST', body: { role: targetRole } });
      if (res?.user) {
        window._currentUser = { ...res.user, role: String(res.user.role).toLowerCase() };
        applyRoleUILock(window._currentUser);
      }
    }
  } catch (e) {
    showToast(e?.message || 'Role switch blocked by RBAC', 'error');
    return;
  }

  if (targetRole === 'admin') {
    await switchTab('admin');
    if (typeof window.loadAdminOverviewFromApi === 'function') {
      window.loadAdminOverviewFromApi();
    }
  } else if (targetRole === 'student') {
    await switchTab('student');
  } else {
    await switchTab('search');
  }
}

function ensureAuthModalElement() {
  let modal = document.getElementById('skybook-auth-modal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'skybook-auth-modal';
  modal.className = 'fixed inset-0 z-50 hidden bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4';
  modal.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 shadow-xl">
      <div class="flex items-center justify-between mb-4">
        <h3 id="auth-modal-title" class="text-lg font-bold text-midnight">Sign In to SkyBook</h3>
        <button type="button" onclick="closeAuthModal()" class="text-slate-400 hover:text-slate-700 text-xl leading-none">&times;</button>
      </div>

      <div id="auth-current-session-box" class="hidden mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
        <span id="auth-session-text" class="text-slate-700 font-medium"></span>
        <button type="button" onclick="logoutCurrentUser()" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700">Logout</button>
      </div>

      <div class="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-4">
        <button type="button" id="auth-tab-login" onclick="setAuthMode('login')" class="py-2 rounded-lg text-xs font-semibold bg-white text-midnight shadow-2xs">Login</button>
        <button type="button" id="auth-tab-signup" onclick="setAuthMode('signup')" class="py-2 rounded-lg text-xs font-semibold text-slate-600">Sign Up</button>
      </div>

      <form id="skybook-auth-form" onsubmit="handleAuthSubmit(event)" class="space-y-3">
        <div id="auth-name-field" class="hidden">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
          <input id="auth-name" type="text" placeholder="Rahul Sharma" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div id="auth-role-field" class="hidden">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Account Type</label>
          <select id="auth-role" onchange="toggleStudentIdInput()" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="passenger">Passenger</option>
            <option value="student">Student</option>
          </select>
        </div>

        <div id="auth-student-id-field" class="hidden">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Student ID / College Roll No.</label>
          <input id="auth-student-id" type="text" placeholder="STU-2026-001" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
          <input id="auth-email" type="email" required placeholder="you@example.com" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Password</label>
          <input id="auth-password" type="password" required minlength="6" placeholder="Minimum 6 characters" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>

        <button id="auth-submit-btn" type="submit" class="w-full py-2.5 rounded-xl bg-midnight text-white text-sm font-semibold hover:opacity-95 transition">
          Login
        </button>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

function setAuthMode(mode) {
  _authMode = mode === 'signup' ? 'signup' : 'login';
  const isSignup = _authMode === 'signup';

  document.getElementById('auth-modal-title').textContent = isSignup ? 'Create SkyBook Account' : 'Sign In to SkyBook';
  document.getElementById('auth-name-field').classList.toggle('hidden', !isSignup);
  document.getElementById('auth-role-field').classList.toggle('hidden', !isSignup);
  document.getElementById('auth-submit-btn').textContent = isSignup ? 'Create Account' : 'Login';

  const loginTab = document.getElementById('auth-tab-login');
  const signupTab = document.getElementById('auth-tab-signup');
  if (isSignup) {
    signupTab.className = 'py-2 rounded-lg text-xs font-semibold bg-white text-midnight shadow-2xs';
    loginTab.className = 'py-2 rounded-lg text-xs font-semibold text-slate-600';
  } else {
    loginTab.className = 'py-2 rounded-lg text-xs font-semibold bg-white text-midnight shadow-2xs';
    signupTab.className = 'py-2 rounded-lg text-xs font-semibold text-slate-600';
  }
  toggleStudentIdInput();
}

function toggleStudentIdInput() {
  const roleVal = document.getElementById('auth-role')?.value;
  const studentField = document.getElementById('auth-student-id-field');
  if (studentField) {
    studentField.classList.toggle('hidden', _authMode !== 'signup' || roleVal !== 'student');
  }
}

async function openAuthModal(defaultMode = 'login') {
  const modal = ensureAuthModalElement();
  const user = window._currentUser || (await syncCurrentUser());
  const sessionBox = document.getElementById('auth-current-session-box');
  const sessionText = document.getElementById('auth-session-text');

  if (user) {
    sessionBox.classList.remove('hidden');
    sessionText.textContent = `${user.name} (${String(user.role).toUpperCase()})`;
  } else {
    sessionBox.classList.add('hidden');
  }

  setAuthMode(defaultMode);
  modal.classList.remove('hidden');
}

function closeAuthModal() {
  const modal = document.getElementById('skybook-auth-modal');
  if (modal) modal.classList.add('hidden');
}

async function logoutCurrentUser() {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch (e) {}
  window._currentUser = null;
  applyRoleUILock(null);
  closeAuthModal();
  showToast('Logged out successfully', 'info');
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;

  try {
    let res;
    if (_authMode === 'signup') {
      const name = document.getElementById('auth-name').value.trim();
      const role = document.getElementById('auth-role').value;
      const studentId = document.getElementById('auth-student-id').value.trim();
      res = await api('/api/auth/register', {
        method: 'POST',
        body: { name, email, password, role, studentId }
      });
    } else {
      res = await api('/api/auth/login', {
        method: 'POST',
        body: { email, password }
      });
    }

    if (res?.user) {
      window._currentUser = { ...res.user, role: String(res.user.role).toLowerCase() };
      applyRoleUILock(window._currentUser);
      closeAuthModal();
      showToast(`Welcome ${window._currentUser.name} (${window._currentUser.role.toUpperCase()})`, 'success');
      if (window._currentUser.role === 'admin') await switchTab('admin');
      else if (window._currentUser.role === 'student') await switchTab('student');
      else await switchTab('search');
    }
  } catch (err) {
    showToast(err?.message || 'Authentication failed', 'error');
  }
}