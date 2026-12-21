/* Senda · Contador animado de métricas (dashboard.mp4 - Odometer effect) */
(function () {
  'use strict';

  function animateNumber(element, target, prefix, suffix, decimals, duration) {
    var start = 0;
    var startTime = null;
    prefix = prefix || '';
    suffix = suffix || '';
    decimals = decimals != null ? decimals : 2;
    duration = duration || 850;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      // Curva de desaceleración suave (ease-out-quart)
      var ease = 1 - Math.pow(1 - progress, 4);
      var current = start + (target - start) * ease;

      element.textContent = prefix + current.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }) + suffix;

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    }
    window.requestAnimationFrame(step);
  }

  function runCounters() {
    var price = document.getElementById('price');
    var ytd = document.getElementById('ytd');
    var rsi = document.getElementById('rsi');
    var weight = document.getElementById('weight');
    var priceBig = document.getElementById('resumenPriceBig');

    if (price) animateNumber(price, 308.82, '$', '', 2, 900);
    if (priceBig) animateNumber(priceBig, 308.82, '$', '', 2, 900);
    if (ytd) animateNumber(ytd, 13.95, '+', '%', 2, 850);
    if (rsi) animateNumber(rsi, 78.4, '', '', 1, 800);
    if (weight) animateNumber(weight, 4.34, '', '%', 2, 850);

    // KPIs inferiores
    var pe = document.getElementById('kpi-pe');
    var eps = document.getElementById('kpi-eps');
    var mcap = document.getElementById('kpi-mcap');
    var gm = document.getElementById('kpi-gm');
    var om = document.getElementById('kpi-om');
    var fcf = document.getElementById('kpi-fcf');

    if (pe) animateNumber(pe, 34.2, '', 'x', 1, 750);
    if (eps) animateNumber(eps, 9.12, '$', '', 2, 750);
    if (mcap) animateNumber(mcap, 4.54, '$', 'T', 2, 850);
    if (gm) animateNumber(gm, 46.2, '', '%', 1, 800);
    if (om) animateNumber(om, 31.8, '', '%', 1, 800);
    if (fcf) animateNumber(fcf, 108.5, '$', 'B', 1, 900);
  }

  // Ejecutar al cargar la vista y cuando se alterne a Resumen
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(runCounters, 140); });
  } else {
    setTimeout(runCounters, 140);
  }

  document.querySelectorAll('.tab[data-tab="resumen"]').forEach(function (tab) {
    tab.addEventListener('click', function () { setTimeout(runCounters, 60); });
  });
})();
