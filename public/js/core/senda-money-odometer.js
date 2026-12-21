/* Senda · Odometer en montos de $ al cargar o cambiar de pestaña */
(function () {
  'use strict';

  function animateMoney(el, finalNum, prefix, suffix) {
    var start = 0;
    var startTime = null;
    var dur = 850;
    prefix = prefix || '$';
    suffix = suffix || '';

    function step(ts) {
      if (!startTime) startTime = ts;
      var p = Math.min((ts - startTime) / dur, 1);
      var ease = 1 - Math.pow(1 - p, 4);
      var curr = start + (finalNum - start) * ease;
      el.textContent = prefix + curr.toLocaleString('es-VE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) + suffix;
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  function scanAndAnimate() {
    var panel = document.querySelector('.tab-panel.active');
    if (!panel) return;

    panel.querySelectorAll('.rl-costo, .ai-v, .vp-tile-val, .st-chart-price, #price').forEach(function (el) {
      if (el.dataset.animatedMoney === 'true') return;
      var raw = (el.textContent || '').trim();
      var match = raw.match(/([\d\.,]+)/);
      if (match) {
        var clean = match[1].replace(/\./g, '').replace(',', '.');
        var num = parseFloat(clean);
        if (isFinite(num) && num > 0) {
          el.dataset.animatedMoney = 'true';
          animateMoney(el, num, raw.startsWith('$') ? '$ ' : '', '');
        }
      }
    });
  }

  document.addEventListener('teg:portafolio', function () { setTimeout(scanAndAnimate, 300); });
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { setTimeout(scanAndAnimate, 250); });
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(scanAndAnimate, 400); });
  } else {
    setTimeout(scanAndAnimate, 400);
  }
})();
