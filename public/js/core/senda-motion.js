/* ==========================================================================
   Senda · senda-motion.js (capa puramente visual, sin lógica ni APIs)
   - Configura defaults estéticos y animaciones fluidas en Chart.js
   - Adapta colores de cuadrícula/ejes/tooltips al cambiar modo claro/oscuro
   - Dispara cascada escalonada de entrada al cargar y cambiar de pestaña
   ========================================================================== */
(() => {
  'use strict';

  const reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function palette() {
    const dark = document.documentElement.classList.contains('dark');
    return dark
      ? {
          grid: 'rgba(160, 204, 228, 0.10)',
          tick: '#8ca5b9',
          legend: '#c6dae8',
          tooltipBg: 'rgba(11, 26, 39, 0.94)',
          tooltipBorder: 'rgba(122, 188, 224, 0.36)',
          tooltipTitle: '#eef5fa',
          tooltipBody: '#b6cddc',
          sky: '#7abce0',
          coral: '#dc866f',
          teal: '#6eb8b0',
        }
      : {
          grid: 'rgba(24, 58, 86, 0.09)',
          tick: '#526b80',
          legend: '#284256',
          tooltipBg: 'rgba(255, 255, 255, 0.96)',
          tooltipBorder: 'rgba(31, 104, 141, 0.28)',
          tooltipTitle: '#102232',
          tooltipBody: '#3d566b',
          sky: '#1f6f99',
          coral: '#c96f59',
          teal: '#2f827c',
        };
  }

  function mapFriendlyAccent(color, p) {
    if (typeof color !== 'string') return color;
    const c = color.trim().toLowerCase();
    // Suaviza colores demasiado fluorescentes heredados hacia la paleta calmada
    if (c === '#00d9a3' || c === '#2dd4bf' || c === '#00ffa3') return p.teal;
    if (c === '#ff5d73' || c === '#ff5d6c') return p.coral;
    if (c === '#5aa9ff' || c === '#38bdf8') return p.sky;
    if (c === '#ff8a3d' || c === '#ff9d3d') return p.coral;
    return color;
  }

  function applyChartDefaults() {
    if (!window.Chart) return;
    const p = palette();
    const d = window.Chart.defaults;

    d.font = d.font || {};
    d.font.family = "'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
    d.color = p.tick;

    // Animaciones suaves estilo dashboard.mp4
    d.animation = reduceMotion
      ? false
      : {
          duration: 860,
          easing: 'easeOutQuart',
        };

    // Tooltips con estilo glassmorphic
    if (d.plugins && d.plugins.tooltip) {
      d.plugins.tooltip.backgroundColor = p.tooltipBg;
      d.plugins.tooltip.borderColor = p.tooltipBorder;
      d.plugins.tooltip.borderWidth = 1;
      d.plugins.tooltip.titleColor = p.tooltipTitle;
      d.plugins.tooltip.bodyColor = p.tooltipBody;
      d.plugins.tooltip.cornerRadius = 12;
      d.plugins.tooltip.padding = 12;
      d.plugins.tooltip.displayColors = true;
      d.plugins.tooltip.boxPadding = 5;
      d.plugins.tooltip.usePointStyle = true;
    }

    if (d.plugins && d.plugins.legend && d.plugins.legend.labels) {
      d.plugins.legend.labels.color = p.legend;
      d.plugins.legend.labels.usePointStyle = true;
      d.plugins.legend.labels.padding = 16;
    }

    // Plugin ligero para redondear barras, suavizar colores neón y respetar modo claro/oscuro
    if (!window.__sendaLucentChartPluginRegistered) {
      window.__sendaLucentChartPluginRegistered = true;
      window.Chart.register({
        id: 'sendaLucentTheme',
        beforeInit(chart) {
          const pal = palette();
          const opts = chart.options || {};

          if (opts.plugins && opts.plugins.tooltip) {
            opts.plugins.tooltip.backgroundColor = pal.tooltipBg;
            opts.plugins.tooltip.borderColor = pal.tooltipBorder;
            opts.plugins.tooltip.borderWidth = 1;
            opts.plugins.tooltip.titleColor = pal.tooltipTitle;
            opts.plugins.tooltip.bodyColor = pal.tooltipBody;
            opts.plugins.tooltip.cornerRadius = 12;
            opts.plugins.tooltip.padding = 12;
            opts.plugins.tooltip.usePointStyle = true;
          }

          if (opts.plugins && opts.plugins.legend && opts.plugins.legend.labels) {
            opts.plugins.legend.labels.color = pal.legend;
            opts.plugins.legend.labels.usePointStyle = true;
          }

          if (opts.scales) {
            Object.keys(opts.scales).forEach((key) => {
              const sc = opts.scales[key];
              if (!sc) return;
              if (sc.ticks) sc.ticks.color = pal.tick;
              if (sc.grid) sc.grid.color = pal.grid;
              if (sc.border) sc.border.color = pal.grid;
            });
          }

          // Suavizar datasets visuales sin alterar ningún valor numérico
          const datasets = (chart.data && chart.data.datasets) || [];
          datasets.forEach((ds) => {
            if (!ds) return;
            if (typeof ds.borderColor === 'string') {
              ds.borderColor = mapFriendlyAccent(ds.borderColor, pal);
            }
            if (typeof ds.backgroundColor === 'string') {
              ds.backgroundColor = mapFriendlyAccent(ds.backgroundColor, pal);
            }
            if (Array.isArray(ds.backgroundColor)) {
              ds.backgroundColor = ds.backgroundColor.map((c) => mapFriendlyAccent(c, pal));
            }
            if (chart.config && chart.config.type === 'bar' && ds.borderRadius == null) {
              ds.borderRadius = 8;
            }
            if (chart.config && chart.config.type === 'line') {
              if (ds.pointHoverRadius == null) ds.pointHoverRadius = 6;
              if (ds.pointHoverBorderWidth == null) ds.pointHoverBorderWidth = 2;
            }
          });
        },
      });
    }
  }

  function refreshExistingCharts() {
    if (!window.Chart || !window.Chart.instances) return;
    const pal = palette();
    const list =
      typeof window.Chart.instances.values === 'function'
        ? Array.from(window.Chart.instances.values())
        : Object.values(window.Chart.instances);

    list.forEach((chart) => {
      try {
        const opts = chart.options || {};
        if (opts.plugins && opts.plugins.tooltip) {
          opts.plugins.tooltip.backgroundColor = pal.tooltipBg;
          opts.plugins.tooltip.borderColor = pal.tooltipBorder;
          opts.plugins.tooltip.titleColor = pal.tooltipTitle;
          opts.plugins.tooltip.bodyColor = pal.tooltipBody;
        }
        if (opts.plugins && opts.plugins.legend && opts.plugins.legend.labels) {
          opts.plugins.legend.labels.color = pal.legend;
        }
        if (opts.scales) {
          Object.keys(opts.scales).forEach((k) => {
            const sc = opts.scales[k];
            if (!sc) return;
            if (sc.ticks) sc.ticks.color = pal.tick;
            if (sc.grid) sc.grid.color = pal.grid;
            if (sc.border) sc.border.color = pal.grid;
          });
        }
        chart.update('none');
      } catch (_) {}
    });
  }

  /* ---------- Cascada escalonada de tarjetas (estilo dashboard.mp4) ---------- */
  function staggerContainer(container) {
    if (!container || reduceMotion) return;
    const targets = container.querySelectorAll(
      '.page-head, .hero-user, .hero-leaders, .rl-left > *, .rl-right > *, .resumen-bottom-grid > .card, .tec-card, .pt-card, .nc-head, .nc-chips, #ncSecciones > .card, .cfg-head-row, .cfg-identity, .cfg-card, .cfg-actions-card'
    );
    let idx = 0;
    targets.forEach((el) => {
      if (el.offsetParent === null) return;
      el.classList.remove('lucent-stagger-in');
      el.style.setProperty('--lucent-delay', Math.min(idx * 55, 385) + 'ms');
      void el.offsetWidth;
      el.classList.add('lucent-stagger-in');
      idx++;
    });
  }

  function initMotion() {
    const activePanel = document.querySelector('.tab-panel.active');
    if (activePanel) staggerContainer(activePanel);

    document.querySelectorAll('.side .tab[data-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.tab;
        setTimeout(() => {
          const panel = document.getElementById('panel-' + key);
          if (panel) staggerContainer(panel);
        }, 40);
      });
    });

    const btnConfig = document.getElementById('btnConfig');
    if (btnConfig) {
      btnConfig.addEventListener('click', () => {
        setTimeout(() => {
          const cfg = document.getElementById('panelConfig');
          if (cfg && !cfg.hidden) staggerContainer(cfg);
        }, 30);
      });
    }

    document.addEventListener('senda:theme', refreshExistingCharts);
  }

  applyChartDefaults();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotion);
  } else {
    initMotion();
  }
})();
