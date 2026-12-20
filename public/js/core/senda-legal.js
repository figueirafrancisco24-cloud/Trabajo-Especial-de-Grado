/* Senda: aviso de cookies y enlaces legales */
(function () {
  'use strict';
  var CLAVE = 'senda_aviso_cookies_v1';
  function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
  function guardar() { try { localStorage.setItem(CLAVE, new Date().toISOString()); } catch (e) {} }
  function mostrarAviso() {
    if (document.getElementById('sendaCookies')) return;
    var b = document.createElement('div');
    b.id = 'sendaCookies';
    b.className = 'senda-cookies';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Aviso de cookies');
    b.innerHTML = '<p>Senda solo usa cookies esenciales para mantener tu sesión iniciada (duran hasta 8 horas). No usamos cookies de publicidad ni de análisis. Al cargar tipografías y gráficos, tu navegador se conecta con Google Fonts y jsDelivr. Más detalles en la <a href="/privacidad.html#cookies">Política de Privacidad</a>.</p>' +
      '<div class="senda-cookies-acc"><button type="button" class="senda-cookies-btn">Entendido</button></div>';
    document.body.appendChild(b);
    b.querySelector('button').addEventListener('click', function () { guardar(); b.remove(); });
  }
  function enlaces() {
    var destino = document.querySelector('.footer') || document.querySelector('.legal-foot') || document.querySelector('.auth-shell');
    if (!destino || destino.querySelector('.senda-legal-links')) return;
    var nav = document.createElement('nav');
    nav.className = 'senda-legal-links';
    nav.setAttribute('aria-label', 'Información legal');
    nav.innerHTML = '<a href="/privacidad.html">Privacidad</a><a href="/terminos.html">Términos y Condiciones</a><a href="/licencias.html">Licencias de código abierto</a><a href="/baja.html">Baja y gestión de datos</a><button type="button" class="senda-linklike">Aviso de cookies</button>';
    nav.querySelector('button').addEventListener('click', mostrarAviso);
    destino.appendChild(nav);
  }
  function iniciar() { enlaces(); if (!leer()) mostrarAviso(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
