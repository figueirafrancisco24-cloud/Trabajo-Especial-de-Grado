/* Senda: accesibilidad (teclado, texto alternativo) y etiqueta de contenido con IA */
(function () {
  'use strict';
  var KB = 'data-senda-kb';
  var TEXTO_IA = 'Contenido generado con IA (Gemini). Puede contener errores: verifícalo antes de tomar decisiones.';
  var TAGS = { DIV: 1, SPAN: 1, LI: 1, TR: 1, TD: 1, ARTICLE: 1, SECTION: 1, P: 1, H3: 1, H4: 1, IMG: 1, SVG: 1 };
  function lista(sel, raiz) {
    var r = raiz || document;
    var a = Array.prototype.slice.call(r.querySelectorAll(sel));
    if (r.matches && r.matches(sel)) a.unshift(r);
    return a;
  }
  function saltar() {
    if (document.querySelector('.senda-skip')) return;
    var main = document.querySelector('main') || document.querySelector('[role=main]');
    if (!main) return;
    if (!main.id) main.id = 'senda-main';
    main.setAttribute('tabindex', '-1');
    var a = document.createElement('a');
    a.className = 'senda-skip';
    a.href = '#' + main.id;
    a.textContent = 'Saltar al contenido';
    a.addEventListener('click', function (e) { e.preventDefault(); main.focus(); main.scrollIntoView(); });
    document.body.insertBefore(a, document.body.firstChild);
  }
  function teclado(raiz) {
    lista('div,span,li,tr,td,article,section,p,h3,h4,img,svg', raiz).forEach(function (el) {
      if (!el.tagName || !TAGS[el.tagName.toUpperCase()] || el.hasAttribute(KB) || el.hasAttribute('tabindex')) return;
      if (el.closest('a,button,input,select,textarea,label,summary,[contenteditable],[' + KB + '],.senda-cookies')) return;
      if (getComputedStyle(el).cursor !== 'pointer') return;
      var p = el.parentElement;
      if (p && getComputedStyle(p).cursor === 'pointer') return;
      el.setAttribute('tabindex', '0');
      if (!el.getAttribute('role')) el.setAttribute('role', 'button');
      if (!el.getAttribute('aria-label') && !(el.textContent || '').trim()) el.setAttribute('aria-label', el.getAttribute('title') || 'Acción');
      el.setAttribute(KB, '1');
    });
  }
  function ayudas(raiz) {
    lista('[data-tip]', raiz).forEach(function (el) {
      if (el.hasAttribute('data-senda-tip')) return;
      el.setAttribute('data-senda-tip', '1');
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.setAttribute('aria-description', el.getAttribute('data-tip'));
      function disparar(tipos) {
        var r = el.getBoundingClientRect();
        tipos.forEach(function (t) {
          el.dispatchEvent(new MouseEvent(t, { bubbles: t === 'mouseover' || t === 'mouseout', clientX: r.left + r.width / 2, clientY: r.bottom }));
        });
      }
      el.addEventListener('focus', function () { disparar(['mouseover', 'mouseenter']); });
      el.addEventListener('blur', function () { disparar(['mouseout', 'mouseleave']); });
    });
  }
  function imagenes(raiz) {
    lista('img', raiz).forEach(function (im) {
      if (im.hasAttribute('alt')) return;
      var t = (im.getAttribute('aria-label') || im.getAttribute('title') || '').trim();
      if (!t) {
        var c = im.closest('figure,li,a,button,div');
        var cercano = c ? (c.getAttribute('aria-label') || c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
        t = cercano ? 'Imagen de ' + cercano : 'Imagen ilustrativa';
      }
      im.setAttribute('alt', t);
    });
    lista('svg', raiz).forEach(function (s) {
      if (s.hasAttribute('aria-hidden') || s.hasAttribute('aria-label') || s.hasAttribute('role')) return;
      if (s.querySelector('title,text')) return;
      s.setAttribute('aria-hidden', 'true');
    });
    lista('canvas', raiz).forEach(function (c) {
      if (c.hasAttribute('aria-label')) return;
      var tarjeta = c.closest('.card,section');
      var h = tarjeta && tarjeta.querySelector('h2,h3');
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', 'Gráfica: ' + (h ? h.textContent.trim() : (c.id || 'datos financieros')));
    });
  }
  function etiquetasIA(raiz) {
    lista('#a1AnalisisIntegrado,.ac-ia,[data-senda-ia]', raiz).forEach(function (el) {
      if (el.querySelector(':scope > .senda-ia-badge')) return;
      if (/no disponible/i.test((el.textContent || '').slice(0, 80))) return;
      var b = document.createElement('p');
      b.className = 'senda-ia-badge';
      b.setAttribute('role', 'note');
      b.textContent = '✦ ' + TEXTO_IA;
      el.insertBefore(b, el.firstChild);
    });
  }
  function pestanas() {
    lista('.tabs .tab').forEach(function (t) { t.setAttribute('aria-selected', t.classList.contains('active') ? 'true' : 'false'); });
  }
  function procesar(raiz) { etiquetasIA(raiz); imagenes(raiz); ayudas(raiz); teclado(raiz); }

  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && t.hasAttribute && t.hasAttribute(KB) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); return; }
    if (t && t.classList && t.classList.contains('tab')) {
      var tabs = lista('.tabs .tab');
      var i = tabs.indexOf(t);
      var n = null;
      if (i < 0) return;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') n = tabs[0];
      else if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); n.focus(); n.click(); }
    }
  });

  var cola = [], tmr = null, ultimoBarrido = 0;
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) cola.push(n); }); });
    if (tmr) return;
    tmr = setTimeout(function () {
      tmr = null;
      var l = cola; cola = [];
      l.forEach(function (n) { if (n.isConnected) procesar(n); });
    }, 250);
  }).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('click', function () {
    setTimeout(pestanas, 60);
    var ahora = Date.now();
    if (ahora - ultimoBarrido < 1500) return;
    ultimoBarrido = ahora;
    setTimeout(function () { teclado(document.body); }, 400);
  });

  function iniciar() { saltar(); procesar(document.body); pestanas(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
