/* Senda · movimiento y tipografía de gráficas (Stitch). Cargar justo después de Chart.js. */
(function () {
  'use strict';
  var root = document.documentElement;

  if (window.Chart && Chart.defaults) {
    if (Chart.defaults.font) Chart.defaults.font.family = "'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
    if (Chart.defaults.animation) { Chart.defaults.animation.duration = 1100; Chart.defaults.animation.easing = 'easeOutQuart'; }
  }

  var t = null;
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#themeToggle, #settingsThemeBtn')) return;
    root.classList.add('senda-theming');
    clearTimeout(t);
    t = setTimeout(function () { root.classList.remove('senda-theming'); }, 450);
  }, true);
})();
