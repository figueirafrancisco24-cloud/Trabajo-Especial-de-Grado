/* Senda · contador animado: lee el valor real que muestra la página y lo anima de 0 al valor */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var SEL = '#price, #ytd, #rsi, #weight, #resumenPriceBig, #kpi-pe, #kpi-eps, #kpi-mcap, #kpi-gm, #kpi-om, #kpi-fcf, #kpi-bb, #kpi-relv, .rl-costo';

  function parse(s) {
    var m = s.match(/^(\D*?)([+\-\u2212]?)(\d[\d.,]*)([\s\S]*)$/);
    if (!m) return null;
    var d = m[3];
    var lastDot = d.lastIndexOf('.');
    var lastCom = d.lastIndexOf(',');
    var idx = Math.max(lastDot, lastCom);
    var isDec = false, after = 0, value;
    if (idx > -1) {
      var ch = d.charAt(idx);
      var count = d.split(ch).length - 1;
      after = d.length - idx - 1;
      isDec = count === 1 && ((lastDot > -1 && lastCom > -1) || after !== 3);
    }
    if (isDec) value = parseFloat(d.slice(0, idx).replace(/[.,]/g, '') + '.' + d.slice(idx + 1));
    else value = parseFloat(d.replace(/[.,]/g, ''));
    if (!isFinite(value)) return null;
    var decimals = isDec ? after : 0;
    var comma = isDec ? d.charAt(idx) === ',' : d.indexOf('.') > -1;
    var grouped = isDec ? /[.,]/.test(d.slice(0, idx)) : /[.,]/.test(d);
    return { prefix: m[1] + m[2], suffix: m[4], value: value, decimals: decimals, locale: comma ? 'es-VE' : 'en-US', grouped: grouped };
  }

  function run(el, finalText, p) {
    el.dataset.sxBusy = '1';
    var start = null, dur = 800;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / dur, 1);
      var e = 1 - Math.pow(1 - t, 4);
      if (t < 1) {
        el.textContent = p.prefix + (p.value * e).toLocaleString(p.locale, { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals, useGrouping: p.grouped }) + p.suffix;
        window.requestAnimationFrame(frame);
      } else {
        el.textContent = finalText;
        el.dataset.sxFinal = finalText;
        delete el.dataset.sxBusy;
      }
    }
    window.requestAnimationFrame(frame);
  }

  function handle(el) {
    if (!el || el.dataset.sxBusy) return;
    var txt = (el.textContent || '').trim();
    if (!txt || txt === el.dataset.sxFinal) return;
    var p = parse(txt);
    if (!p) return;
    el.dataset.sxFinal = txt;
    run(el, txt, p);
  }

  function replay(scope) {
    (scope || document).querySelectorAll(SEL).forEach(function (el) {
      var f = el.dataset.sxFinal;
      if (!f || el.dataset.sxBusy) return;
      var p = parse(f);
      if (p && el.offsetParent !== null) run(el, f, p);
    });
  }

  var pending = false, nodes = [];
  function flush() {
    pending = false;
    var list = nodes; nodes = [];
    list.forEach(function (n) {
      var el = n.nodeType === 1 ? n : n.parentElement;
      if (!el) return;
      if (el.matches && el.matches(SEL)) handle(el);
      else if (el.closest && el.closest(SEL)) handle(el.closest(SEL));
      else if (el.querySelectorAll) el.querySelectorAll(SEL).forEach(handle);
    });
  }

  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      nodes.push(m.target);
      m.addedNodes.forEach(function (a) { nodes.push(a); });
    });
    if (!pending) { pending = true; window.requestAnimationFrame(flush); }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });

  document.querySelectorAll('.tab[data-tab="resumen"]').forEach(function (t) {
    t.addEventListener('click', function () { setTimeout(function () { replay(document.getElementById('panel-resumen')); }, 120); });
  });

  document.querySelectorAll(SEL).forEach(handle);
})();
