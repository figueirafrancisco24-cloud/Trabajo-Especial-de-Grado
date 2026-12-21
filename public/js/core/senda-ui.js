(() => {
  'use strict';

  const STORAGE_KEY = 'senda_theme';
  const root = document.documentElement;

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4.2"/>' +
    '<path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>' +
    '</svg>';

  const MOON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>' +
    '</svg>';

  function leerTemaGuardado() {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado === 'light' || guardado === 'dark') return guardado;
    } catch (_) {}
    return root.classList.contains('dark') ? 'dark' : 'light';
  }

  function guardarTema(tema) {
    try {
      localStorage.setItem(STORAGE_KEY, tema);
    } catch (_) {}
  }

  function actualizarBotonesTema() {
    const esOscuro = root.classList.contains('dark');
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      const icono = themeToggle.querySelector('[data-theme-icon]');
      const etiqueta = themeToggle.querySelector('[data-theme-label]');
      if (icono) icono.innerHTML = esOscuro ? SUN_SVG : MOON_SVG;
      if (etiqueta) etiqueta.textContent = esOscuro ? 'Modo claro' : 'Modo oscuro';
      themeToggle.setAttribute(
        'aria-label',
        esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
      );
      themeToggle.setAttribute(
        'title',
        esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
      );
    }

    const settingsThemeBtn = document.getElementById('settingsThemeBtn');
    if (settingsThemeBtn) {
      settingsThemeBtn.textContent = esOscuro ? 'Modo oscuro' : 'Modo claro';
      settingsThemeBtn.setAttribute('aria-pressed', esOscuro ? 'true' : 'false');
    }
  }

  function alternarTema() {
    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.classList.remove('is-toggling');
      void btn.offsetWidth;
      btn.classList.add('is-toggling');
      setTimeout(() => btn.classList.remove('is-toggling'), 460);
    }
    const esOscuro = root.classList.toggle('dark');
    const tema = esOscuro ? 'dark' : 'light';
    guardarTema(tema);
    actualizarBotonesTema();
    document.dispatchEvent(new CustomEvent('senda:theme', { detail: { theme: tema, dark: esOscuro } }));
  }

  function iniciarTema() {
    const tema = leerTemaGuardado();
    root.classList.toggle('dark', tema === 'dark');
    actualizarBotonesTema();

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) themeToggle.addEventListener('click', alternarTema);

    const settingsThemeBtn = document.getElementById('settingsThemeBtn');
    if (settingsThemeBtn) settingsThemeBtn.addEventListener('click', alternarTema);
  }

  /* ---------- Panel de configuración en dashboard ---------- */
  function hidratarConfig() {
    const nameEl = document.getElementById('cfgUserName');
    const metaEl = document.getElementById('cfgUserMeta');
    const initEl = document.getElementById('cfgUserInitials');
    const portEl = document.getElementById('cfgPortfolioSummary');

    const usuarioDom = (document.getElementById('heroUsername')?.textContent || '').trim();
    const correoDom = (document.getElementById('heroMail')?.textContent || '').trim();

    if (nameEl && usuarioDom && usuarioDom !== '—') {
      nameEl.textContent = usuarioDom;
      if (initEl) {
        initEl.textContent = usuarioDom.slice(0, 2).toUpperCase();
      }
    }
    if (metaEl && correoDom && correoDom !== '—') {
      metaEl.textContent = correoDom + ' · perfil moderado';
    }

    if (portEl) {
      const sel = window.TEG_SEL;
      if (sel && Array.isArray(sel.lista) && sel.lista.length) {
        const activo = sel.lista.find((p) => p.id === sel.id) || sel.lista[0];
        const total = sel.lista.length;
        portEl.textContent =
          (sel.etiqueta ? sel.etiqueta(activo) : 'Portafolio activo') +
          ' · ' +
          total +
          (total === 1 ? ' portafolio registrado' : ' portafolios registrados');
      } else {
        portEl.textContent = 'Aún no tienes portafolios registrados.';
      }
    }
  }

  function iniciarConfig() {
    const btnConfig = document.getElementById('btnConfig');
    const panelConfig = document.getElementById('panelConfig');
    if (!btnConfig || !panelConfig) return;

    function cerrarConfig() {
      panelConfig.hidden = true;
      document.body.classList.remove('is-config-open');
      btnConfig.classList.remove('is-active');
      btnConfig.setAttribute('aria-pressed', 'false');
    }

    function abrirConfig() {
      hidratarConfig();
      panelConfig.hidden = false;
      document.body.classList.add('is-config-open');
      btnConfig.classList.add('is-active');
      btnConfig.setAttribute('aria-pressed', 'true');
      panelConfig.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    btnConfig.addEventListener('click', () => {
      if (panelConfig.hidden) abrirConfig();
      else cerrarConfig();
    });

    const backBtn = document.getElementById('cfgBackBtn');
    if (backBtn) backBtn.addEventListener('click', cerrarConfig);

    const openPortBtn = document.getElementById('cfgOpenPortafolioBtn');
    if (openPortBtn) {
      openPortBtn.addEventListener('click', () => {
        cerrarConfig();
        const tabP = document.querySelector('.side .tab[data-tab="portafolio"]');
        if (tabP) tabP.click();
      });
    }

    const cfgLogoutBtn = document.getElementById('cfgLogoutBtn');
    if (cfgLogoutBtn) {
      cfgLogoutBtn.addEventListener('click', () => {
        const logoutBtn = document.getElementById('btnLogout');
        if (logoutBtn) logoutBtn.click();
      });
    }

    document.querySelectorAll('.side .tab[data-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        if (!panelConfig.hidden) cerrarConfig();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panelConfig.hidden) cerrarConfig();
    });

    document.addEventListener('teg:lista', hidratarConfig);
    document.addEventListener('teg:portafolio', hidratarConfig);
  }

  /* ---------- Cortina diagonal exacta a LOGIN.mp4 (login.html) ---------- */
  function iniciarAccesoStitch() {
    const stage = document.getElementById('authStage');
    const overlayBtn = document.getElementById('overlaySwitchBtn');
    const overlayTitle = document.getElementById('overlayTitle');
    const overlayDesc = document.getElementById('overlayDesc');
    const overlayLabel = document.getElementById('overlaySwitchLabel');
    const overlayBadgeText = document.getElementById('overlayBadgeText');
    const overlayFootLeft = document.getElementById('overlayFootLeft');
    const overlayFootRight = document.getElementById('overlayFootRight');
    if (!stage || !overlayBtn || !overlayTitle || !overlayDesc || !overlayLabel) return;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = () => window.innerWidth <= 840;
    let sweeping = false;

    function aplicarTextosOverlay(esRegistro) {
      stage.classList.toggle('is-register', esRegistro);
      if (esRegistro) {
        overlayTitle.textContent = 'Bienvenido de nuevo';
        overlayDesc.textContent =
          'Inicia sesión con tu cuenta para retomar el seguimiento de tu portafolio donde lo dejaste.';
        overlayLabel.textContent = 'Iniciar sesión';
        if (overlayBadgeText) overlayBadgeText.textContent = 'ACCESO · 02';
        if (overlayFootLeft) overlayFootLeft.textContent = 'Registro rápido';
        if (overlayFootRight) overlayFootRight.textContent = 'Sin complicaciones';
      } else {
        overlayTitle.textContent = '¿Nuevo aquí?';
        overlayDesc.textContent =
          'Crea tu cuenta en segundos y mantén tu portafolio organizado en un solo lugar.';
        overlayLabel.textContent = 'Crear cuenta';
        if (overlayBadgeText) overlayBadgeText.textContent = 'ACCESO · 01';
        if (overlayFootLeft) overlayFootLeft.textContent = 'Sesión cifrada';
        if (overlayFootRight) overlayFootRight.textContent = 'Orientación académica';
      }
    }

    function sincronizarOverlay() {
      const registroVisible = !document
        .getElementById('view-register')
        ?.classList.contains('hidden');
      aplicarTextosOverlay(registroVisible);
    }

    function ejecutarCortina(irARegistro, accionCambio) {
      if (sweeping) return;
      if (reduceMotion || isMobile()) {
        accionCambio();
        aplicarTextosOverlay(irARegistro);
        return;
      }

      sweeping = true;
      // Fase 1: el panel diagonal se expande cubriendo el 100% de la tarjeta
      stage.classList.add('is-sweeping');

      // Mitad del recorrido: intercambiar vista y lado bajo la cortina sólida
      setTimeout(() => {
        accionCambio();
        aplicarTextosOverlay(irARegistro);

        // Fase 2: un frame después se repliega al lado opuesto con ángulo invertido
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            stage.classList.remove('is-sweeping');
          });
        });
      }, 420);

      setTimeout(() => {
        sweeping = false;
      }, 880);
    }

    overlayBtn.addEventListener('click', () => {
      const irARegistro = !stage.classList.contains('is-register');
      const destino = irARegistro
        ? document.querySelector('#view-login [data-go="register"]')
        : document.querySelector('#view-register [data-go="login"]');
      if (!destino) return;
      ejecutarCortina(irARegistro, () => {
        destino.dataset.curtainInternal = '1';
        destino.click();
        delete destino.dataset.curtainInternal;
      });
    });

    // Interceptar en captura los enlaces "Crear cuenta" / "Iniciar sesión" para animar siempre con cortina
    document.querySelectorAll('#authStage [data-go="register"], #authStage [data-go="login"]').forEach((enlace) => {
      enlace.addEventListener(
        'click',
        (e) => {
          if (enlace.dataset.curtainInternal === '1') return;
          const irARegistro = enlace.dataset.go === 'register';
          const desdeLogin = !document.getElementById('view-login')?.classList.contains('hidden');
          const desdeRegistro = !document.getElementById('view-register')?.classList.contains('hidden');
          const yaEsta = (irARegistro && desdeRegistro) || (!irARegistro && desdeLogin);
          if (yaEsta) return;
          if (!desdeLogin && !desdeRegistro) return;
          if (reduceMotion || isMobile()) return;

          e.preventDefault();
          e.stopImmediatePropagation();
          ejecutarCortina(irARegistro, () => {
            enlace.dataset.curtainInternal = '1';
            enlace.click();
            delete enlace.dataset.curtainInternal;
          });
        },
        true
      );
    });

    // Respaldo para vistas verify / forgot / reset
    const observador = new MutationObserver(() => {
      if (!sweeping) sincronizarOverlay();
    });
    document.querySelectorAll('#authStage .view').forEach((vista) => {
      observador.observe(vista, { attributes: true, attributeFilter: ['class'] });
    });

    sincronizarOverlay();
  }

  iniciarTema();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      iniciarConfig();
      iniciarAccesoStitch();
    });
  } else {
    iniciarConfig();
    iniciarAccesoStitch();
  }
})();
