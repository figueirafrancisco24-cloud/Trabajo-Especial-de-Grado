(() => {
  'use strict';

  const KEY = 'lumen_pestana_activa';
  const VALIDAS = new Set([
    'resumen',
    'tecnico',
    'noticias',
    'portafolio'
  ]);

  function guardarActual() {
    const activa = document.querySelector('.tab.active[data-tab]');
    const id = activa && activa.dataset.tab;

    if (!VALIDAS.has(id)) return;

    try {
      sessionStorage.setItem(KEY, id);
    } catch (_) {}
  }

  function leerGuardada() {
    try {
      const id = sessionStorage.getItem(KEY);
      return VALIDAS.has(id) ? id : null;
    } catch (_) {
      return null;
    }
  }

  function iniciar() {
    const barra = document.querySelector('.tabs');
    if (!barra) return;

    const guardada = leerGuardada();

    // Usa el clic normal para activar también los módulos
    // que cargan datos al entrar a una pestaña.
    if (guardada) {
      const boton = barra.querySelector(
        '.tab[data-tab="' + guardada + '"]'
      );

      if (boton && !boton.classList.contains('active')) {
        boton.click();
      }
    }

    guardarActual();

    // Guarda cambios reales de pestaña, incluso cuando
    // otro módulo navega de forma programática.
    const observador = new MutationObserver(guardarActual);

    observador.observe(barra, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });

    window.addEventListener('pagehide', guardarActual);
  }

  if (document.readyState === 'complete') {
    iniciar();
  } else {
    window.addEventListener('load', iniciar, { once: true });
  }
})();