/* =========================================================
   js/utils.js
   ========================================================= */

window.Utils = {
  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  formatSalary(min, max) {
    if (!min && !max) return 'N/A';
    const fmt = num => (num >= 1000 ? `${(num / 1000).toFixed(0)}k` : num);
    return `₹${fmt(min)} - ₹${fmt(max)} / yr`;
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },

  timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  },

  initials(name) {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  },

  generateId(prefix = 'id') {
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  },

  debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  toast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      container.style.zIndex = '9999';
      document.body.appendChild(container);
    }
    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center text-bg-${type === 'danger' ? 'danger' : 'primary'} border-0 show`;
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>`;
    container.appendChild(toastEl);
    setTimeout(() => toastEl.remove(), 3500);
  },

  setFieldError(input, msg) {
    $(input).addClass('is-invalid').removeClass('is-valid');
    let fb = $(input).siblings('.invalid-feedback');
    if (!fb.length) {
      fb = $('<div class="invalid-feedback"></div>').insertAfter(input);
    }
    fb.text(msg);
  },

  setFieldValid(input) {
    $(input).removeClass('is-invalid').addClass('is-valid');
  },

  clearFieldState(input) {
    $(input).removeClass('is-invalid is-valid');
  },

  Validators: {
    required: val => val !== null && val !== undefined && String(val).trim() !== '',
    email: val => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim()),
    minLength: (val, len) => String(val).trim().length >= len,
    phone: val => /^[6-9]\d{9}$/.test(String(val).trim()),
    password: val => /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{6,}$/.test(String(val).trim()),
    positiveNumber: val => !isNaN(val) && Number(val) >= 0,
    url: val => !val || String(val).trim() === '' || /^https?:\/\/[^\s]+\.[^\s]+/.test(String(val).trim())
  }
};