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
    const esOscuro = root.classList.toggle('dark');
    guardarTema(esOscuro ? 'dark' : 'light');
    actualizarBotonesTema();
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

  /* ---------- Panel contextual animado en acceso (login.html) ---------- */
  function iniciarAccesoStitch() {
    const stage = document.getElementById('authStage');
    const overlayBtn = document.getElementById('overlaySwitchBtn');
    const overlayTitle = document.getElementById('overlayTitle');
    const overlayDesc = document.getElementById('overlayDesc');
    const overlayLabel = document.getElementById('overlaySwitchLabel');
    if (!stage || !overlayBtn || !overlayTitle || !overlayDesc || !overlayLabel) return;

    function sincronizarOverlay() {
      const registroVisible = !document
        .getElementById('view-register')
        ?.classList.contains('hidden');
      stage.classList.toggle('is-register', registroVisible);
      if (registroVisible) {
        overlayTitle.textContent = 'Bienvenido de nuevo';
        overlayDesc.textContent =
          'Inicia sesión para retomar el seguimiento de tu portafolio y sus alertas por tolerancia.';
        overlayLabel.textContent = 'Iniciar sesión';
      } else {
        overlayTitle.textContent = '¿Nuevo aquí?';
        overlayDesc.textContent =
          'Crea tu cuenta en segundos para registrar tu portafolio y comparar tu rendimiento real.';
        overlayLabel.textContent = 'Crear cuenta';
      }
    }

    overlayBtn.addEventListener('click', () => {
      const irARegistro = !stage.classList.contains('is-register');
      const destino = irARegistro
        ? document.querySelector('#view-login [data-go="register"]')
        : document.querySelector('#view-register [data-go="login"]');
      if (destino) destino.click();
    });

    document.querySelectorAll('#authStage [data-go]').forEach((enlace) => {
      enlace.addEventListener('click', () => setTimeout(sincronizarOverlay, 0));
    });

    const observador = new MutationObserver(sincronizarOverlay);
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
