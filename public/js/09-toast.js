// 9. TOAST HELPER
    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      const toast = document.createElement('div');
      const dotColor = type === 'success' ? 'bg-emerald-400' : type === 'error' ? 'bg-rose-400' : 'bg-sky-400';

      toast.className = 'pointer-events-auto bg-midnight text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs font-medium transition-all';
      toast.innerHTML = `<span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span><span>${message}</span>`;
      container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        setTimeout(() => toast.remove(), 300);
      }, 3600);
    }
