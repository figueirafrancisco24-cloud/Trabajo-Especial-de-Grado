/* Senda · Control global de animaciones reactivas en gráficas (1D, 1S, 1M, 3M, YTD, 1A) */
(function () {
  'use strict';

  function triggerChartWipe(chartCanvas) {
    if (!chartCanvas) return;
    chartCanvas.style.animation = 'none';
    void chartCanvas.offsetWidth;
    chartCanvas.style.animation = 'sendaWipe 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards';
  }

  // Interceptar clics en todos los botones de rango de la app (1D, 1S, 1M, 3M, YTD, 1A, etc.)
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('button, .chip, .st-range-btn, [data-range], [data-periodo]') : null;
    if (!btn) return;

    var txt = (btn.textContent || '').trim().toUpperCase();
    var isRangeBtn = /^(1D|1S|1M|3M|YTD|1A|3A|TODOS|ALTO|MEDIO|BAJO)$/.test(txt) ||
                     btn.hasAttribute('data-range') ||
                     btn.hasAttribute('data-periodo') ||
                     btn.classList.contains('chip');

    if (isRangeBtn) {
      setTimeout(function () {
        var activePanel = document.querySelector('.tab-panel.active') || document;
        activePanel.querySelectorAll('canvas').forEach(triggerChartWipe);
      }, 80);
    }
  }, true);

  // Re-animar gráficas al cambiar de pestaña
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      setTimeout(function () {
        var activePanel = document.querySelector('.tab-panel.active');
        if (activePanel) activePanel.querySelectorAll('canvas').forEach(triggerChartWipe);
      }, 140);
    });
  });
})();
