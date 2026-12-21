/* Senda · animación de gráficas (rangos, Portafolio) y de letras */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wipe(c) {
    if (!c) return;
    c.style.animation = 'none';
    void c.offsetWidth;
    c.style.animation = 'sendaWipe 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards';
  }

  function wipeIn(scope) {
    (scope || document).querySelectorAll('canvas').forEach(wipe);
  }

  function wipeActive(delay) {
    setTimeout(function () {
      var p = document.querySelector('.tab-panel.active');
      if (p) wipeIn(p);
    }, delay || 100);
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('button, .chip, .ptab, [data-range], [data-periodo]') : null;
    if (!t) return;
    var txt = (t.textContent || '').trim().toUpperCase();
    var isRange = /^(1D|1S|1M|3M|YTD|1A|3A)$/.test(txt) || t.hasAttribute('data-range') || t.hasAttribute('data-periodo');
    var isPt = t.classList.contains('ptab') || t.classList.contains('chip');
    if (isRange || isPt) wipeActive(isPt ? 160 : 80);
  }, true);

  document.addEventListener('change', function (e) {
    if (e.target && e.target.matches && e.target.matches('.pt-select')) wipeActive(700);
  });

  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () { wipeActive(140); });
  });

  /* Letras */
  var TEXT_SEL = '.nf-title, .nc-titulo, .nc-sec-t, .nf-tag, .nc-badge, .rl-nombre, .st-chart-title, .page-title, .card-head h2, .pt-ver-t, .pt-sec-t';

  function splitText(node, base) {
    var text = node.textContent;
    if (!text || !text.trim() || node.children.length) return;
    node.dataset.sxDone = '1';
    node.setAttribute('aria-label', text);
    var len = text.length;
    var step = Math.max(5, Math.min(16, Math.round(650 / len)));
    node.style.setProperty('--sx-s', step + 'ms');
    node.style.setProperty('--sx-b', base + 'ms');
    var frag = document.createDocumentFragment();
    var i = 0;
    text.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); i++; return; }
      var w = document.createElement('span');
      w.className = 'sx-w';
      w.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(part, function (ch) {
        var s = document.createElement('span');
        s.className = 'sx-c';
        s.style.setProperty('--sx-i', String(i++));
        s.textContent = ch;
        w.appendChild(s);
      });
      frag.appendChild(w);
    });
    node.textContent = '';
    node.appendChild(frag);
  }

  var scheduled = false;
  var gridWasHidden = true;

  function scan() {
    scheduled = false;
    if (!reduce) {
      var n = 0;
      document.querySelectorAll(TEXT_SEL).forEach(function (el) {
        if (el.dataset.sxDone) return;
        splitText(el, Math.min(n * 45, 450));
        n++;
      });
    }
    var grid = document.getElementById('ptGrid');
    if (grid) {
      if (gridWasHidden && !grid.hidden) wipeIn(grid);
      gridWasHidden = grid.hidden;
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(scan);
  }

  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  schedule();
})();
