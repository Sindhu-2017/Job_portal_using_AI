/* =========================================================
   js/theme.js
   Dark / light theme toggle, persisted to localStorage.
   The tiny inline snippet in each page's <head> applies the
   stored theme before first paint (no flash); this file wires
   up the toggle button(s) and keeps everything in sync.
   ========================================================= */

window.Theme = (function () {
  const STORAGE_KEY = 'jobbridge-theme';

  function current() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function updateToggleButtons(theme) {
    document.querySelectorAll('.theme-toggle-btn').forEach(function (btn) {
      const icon = btn.querySelector('i');
      if (icon) icon.className = theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
      btn.setAttribute('title', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }

  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    updateToggleButtons(theme);
  }

  function toggle() {
    const next = current() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* storage unavailable, still apply in-memory */ }
    apply(next);
  }

  function init() {
    // The <head> snippet already set the attribute; just sync the icon/labels.
    updateToggleButtons(current());

    // Delegate so it works for buttons rendered later (e.g. dashboard topbar).
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('.theme-toggle-btn');
      if (btn) toggle();
    });

    // Keep multiple open tabs in sync.
    window.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEY && e.newValue) apply(e.newValue);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { toggle: toggle, apply: apply, current: current };
})();
