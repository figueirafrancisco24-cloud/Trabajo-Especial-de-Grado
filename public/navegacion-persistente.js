(() => {
  'use strict';
  // LUMEN_RESTAURAR_A1_V2

  const KEY = 'lumen_pestana_activa';
  const KEY_A1 = 'lumen_vista_a1_v2';
  const VALIDAS = new Set([
    'resumen', 'tecnico', 'noticias', 'portafolio'
  ]);

  let usuarioId = null;
  let restaurando = false;
  let navegacionUsuario = false;

  function leer(clave) {
    try { return sessionStorage.getItem(clave); }
    catch { return null; }
  }

  function escribir(clave, valor) {
    try { sessionStorage.setItem(clave, valor); }
    catch {}
  }

  function borrarA1() {
    try { sessionStorage.removeItem(KEY_A1); }
    catch {}
  }

  function guardarActual() {
    if (restaurando || !usuarioId) return;

    const formulario = document.getElementById(
      'panel-nuevo-portafolio'
    );
    const a1 = document.getElementById('cpPasoA1');
    const estado = window.TEG_ACTIVOS?.leer?.();
    const id = Number(estado?.id);

    if (
      formulario?.classList.contains('active')
      && a1 && !a1.hidden
      && estado?.vista === 'a1'
      && Number.isSafeInteger(id) && id > 0
    ) {
      escribir(KEY_A1, JSON.stringify({
        usuarioId,
        portafolioId: id,
        consulta: (
          document.getElementById('a1Texto')?.value || ''
        ).slice(0, 80)
      }));
      return;
    }

    borrarA1();

    const pestaña = document.querySelector(
      '.tabs .tab.active[data-tab]'
    )?.dataset.tab;

    if (VALIDAS.has(pestaña)) escribir(KEY, pestaña);
  }

  function restaurarBusqueda(texto, portafolioId) {
    if (!texto) return;

    const inicio = Date.now();

    const intento = () => {
      if (navegacionUsuario) return;

      const estado = window.TEG_ACTIVOS?.leer?.();

      if (
        Number(estado?.id) !== portafolioId
        || estado?.vista !== 'a1'
      ) return;

      const campo = document.getElementById('a1Texto');

      if (campo && !campo.disabled) {
        if (!campo.value) campo.value = texto;
        return;
      }

      if (Date.now() - inicio < 15000) {
        setTimeout(intento, 150);
      }
    };

    intento();
  }

  async function iniciar() {
    const barra = document.querySelector('.tabs');
    if (!barra) return;

    const pestañaGuardada = leer(KEY);
    let guardada = null;

    try { guardada = JSON.parse(leer(KEY_A1) || 'null'); }
    catch {}

    document.addEventListener('click', evento => {
      if (
        evento.isTrusted
        && evento.target.closest(
          '.tabs .tab, #btnCrearPortafolio, #cpAtrasA1'
        )
      ) {
        navegacionUsuario = true;
      }
    }, true);

    window.addEventListener('pagehide', guardarActual);

    let respuesta;

    try {
      respuesta = await fetch('/api/auth/me', {
        credentials: 'same-origin',
        cache: 'no-store'
      });

      if (respuesta.status === 401) {
        borrarA1();
        location.replace('/login');
        return;
      }

      if (!respuesta.ok) throw new Error('Verificación fallida');

      const usuario = await respuesta.json();
      usuarioId = Number(usuario.id);

      if (!Number.isSafeInteger(usuarioId) || usuarioId <= 0) {
        throw new Error('Usuario inválido');
      }
    } catch {
      console.warn(
        '[Navegación] No se pudo verificar la sesión; '
        + 'no se restauró A1.'
      );
      return;
    }

    const mismoUsuario =
      Number(guardada?.usuarioId) === usuarioId;

    const recarga = performance.getEntriesByType(
      'navigation'
    )[0]?.type === 'reload';

    let restaurada = false;

    if (
      recarga && mismoUsuario && !navegacionUsuario
      && Number.isSafeInteger(guardada.portafolioId)
      && guardada.portafolioId > 0
      && typeof window.TEG_CP?.continuarBorrador === 'function'
    ) {
      restaurando = true;

      try {
        await window.TEG_CP.continuarBorrador(
          guardada.portafolioId
        );

        restaurada = true;

        restaurarBusqueda(
          typeof guardada.consulta === 'string'
            ? guardada.consulta.slice(0, 80)
            : '',
          guardada.portafolioId
        );
      } catch (error) {
        borrarA1();
        console.warn(
          '[Navegación] No se pudo restaurar A1:',
          error.message
        );
      } finally {
        restaurando = false;
      }
    } else {
      borrarA1();
    }

    if (
      !restaurada && !navegacionUsuario
      && VALIDAS.has(pestañaGuardada)
      && (!guardada || mismoUsuario)
    ) {
      const boton = barra.querySelector(
        '.tab[data-tab="' + pestañaGuardada + '"]'
      );

      if (boton && !boton.classList.contains('active')) {
        boton.click();
      }
    }

    const observador = new MutationObserver(guardarActual);

    observador.observe(barra, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
  }

  function revelar() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove(
          'lumen-restaurando-vista'
        );
        window.dispatchEvent(new Event('resize'));
      });
    });
  }

  function arrancar() {
    iniciar()
      .catch(error => {
        console.warn('[Navegación]', error.message);
      })
      .finally(revelar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded', arrancar, { once: true }
    );
  } else {
    arrancar();
  }
})();
