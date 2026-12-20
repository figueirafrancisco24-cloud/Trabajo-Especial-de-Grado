(() => {
  // Conecta las acciones guardadas en tu portafolio con las 4 tarjetas de la pestaña "Técnico":
  // Acciones vs. Fisher · Rebalanceo · Rendimiento real vs. Fisher · Calendario de Earnings
  const panel = document.getElementById('panel-tecnico');
  if (!panel) return;

  const T = () => window.TEG_TECNICO;
  const IDS = ['tecChartCard', 'tecRebalCard', 'tecRealCard', 'tecEarnCard'];
  const card = (id) => document.getElementById(id);
  const st = { cargando: false, ultimo: 0, id: null };
  const defecto = {};

  async function api(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar la información.');
    return d;
  }

  function guardarTextos() {
    IDS.forEach((id) => {
      const c = card(id);
      if (!c || defecto[id]) return;
      defecto[id] = { t: c.querySelector('.tec-empty-title').textContent, h: c.querySelector('.tec-empty-hint').textContent };
    });
  }
  function mensaje(id, titulo, hint) {
    const c = card(id);
    if (!c) return;
    c.querySelector('.tec-empty-title').textContent = titulo;
    c.querySelector('.tec-empty-hint').textContent = hint;
  }
  function restaurar(id) { if (defecto[id]) mensaje(id, defecto[id].t, defecto[id].h); }
  function vaciarTodo(titulo, hint) {
    T().clear();
    IDS.forEach((id) => { if (titulo) mensaje(id, titulo, hint); else restaurar(id); });
  }

  // Portafolio a mostrar: el elegido en la pestaña "Portafolio" o, si no, el más reciente con compras
  async function elegirId() {
    const s = document.querySelector('.pt-select');
    if (s && s.value) return Number(s.value);
    const d = await api('/api/mis-portafolios');
    const p = (d.portafolios || []).find((x) => x.lotes > 0);
    return p ? p.id : null;
  }

  function ajustarTiles(d) {
    const real = card('tecRealCard');
    if (!real) return;
    [['fisher', d.fisher], ['real', d.real]].forEach(([k, v]) => {
      if (v == null) { const n = real.querySelector('[data-k="' + k + '"]'); if (n) { n.textContent = '—'; n.className = 'real-tile-val'; } }
    });
  }

  async function cargarEarnings(id) {
    mensaje('tecEarnCard', 'Buscando fechas de resultados…', 'Consultando el calendario de los próximos 35 días.');
    T().renderEarnings(null);
    const c = card('tecEarnCard');
    const viejo = c.querySelector('.tec-earn-note'); if (viejo) viejo.remove();
    try {
      const d = await api('/api/portafolios/' + id + '/earnings');
      if (id !== st.id) return;
      if (d.items && d.items.length) {
        T().renderEarnings(d.items);
        if (d.sinFecha && d.sinFecha.length) {
          const n = document.createElement('div');
          n.className = 'tec-earn-note';
          n.style.cssText = 'margin-top:12px;font-size:12px;color:var(--text-muted);line-height:1.5';
          n.textContent = 'Sin fecha confirmada en los próximos ' + d.ventanaDias + ' días: ' + d.sinFecha.join(', ') + '.';
          c.querySelector('.tec-body').appendChild(n);
        }
      } else {
        mensaje('tecEarnCard', 'Sin reportes próximos', 'Ninguna de tus acciones tiene fecha de resultados confirmada en los próximos ' + (d.ventanaDias || 35) + ' días.');
      }
    } catch (e) {
      mensaje('tecEarnCard', 'No se pudo cargar el calendario', e.message);
    }
  }

  async function cargar(forzar) {
    if (!T() || st.cargando) return;
    guardarTextos();
    if (!forzar && Date.now() - st.ultimo < 30000) return;
    st.cargando = true;
    try {
      vaciarTodo('Cargando datos de tu portafolio…', 'Consultando precios y series del BCV.');
      const id = await elegirId();
      if (!id) { vaciarTodo(); return; }
      const d = await api('/api/portafolios/' + id + '/analisis');
      if (d.sinCompras) { vaciarTodo('Este portafolio aún no tiene compras guardadas', 'Completa el detalle de compras por lote para ver estos datos.'); return; }
      st.id = id; st.ultimo = Date.now();
      const t = d.tecnico;
      document.dispatchEvent(new CustomEvent('rebalanceo:datos', { detail: { portafolio: d.portafolio, tecnico: t } }));

      const hayFisher = (t.accionesVsFisher.fisher || []).filter((v) => v != null).length > 1;
      const sub = card('tecChartCard').querySelector('.card-head .muted');
if (sub) sub.textContent = hayFisher
  ? 'Rendimiento en USD acumulado (%) · Fisher (inflación INPC) en naranja'
  : 'Rendimiento en USD acumulado (%) · Fisher aparecerá cuando el BCV publique la inflación del mes de tu compra';
const subReal = card('tecRealCard').querySelector('.card-head .muted');
if (subReal) subReal.textContent = hayFisher
  ? 'Rendimiento total del portafolio frente a la inflación'
  : 'Fisher y rendimiento real se calculan cuando el BCV publique la inflación del mes de tu compra';

      T().renderChart(t.accionesVsFisher);

      if (t.accionesVsFisher.labels.length < 2) {
  const s2 = card('tecChartCard').querySelector('.card-head .muted');
  if (s2) s2.textContent = 'Compras de hoy: por ahora hay un solo punto por acción. Las líneas se dibujan a medida que pasan los días.';
}

      if (t.rebalanceo && t.rebalanceo.length) T().renderRebalanceo(t.rebalanceo);
      else {
        T().renderRebalanceo(null);
        mensaje('tecRebalCard', 'Sin posiciones en vigilancia', 'Ninguna posición evaluable alcanza el umbral de vigilancia (−' + (d.portafolio.riesgo / 2) + '%). Tolerancia máxima: ' + d.portafolio.riesgo + '%.');
      }

      T().renderReal(t.rendimientoReal);
      ajustarTiles(t.rendimientoReal);
      if (t.rendimientoReal.labels.length < 2) {
  const s3 = card('tecRealCard').querySelector('.card-head .muted');
  if (s3) s3.textContent = 'Compras de hoy: las líneas se dibujan a medida que pasan los días.';
}

      cargarEarnings(id);
    } catch (e) {
      vaciarTodo('No se pudo cargar', e.message);
    } finally { st.cargando = false; }
  }

  // Al abrir la pestaña "Técnico" y al cambiar de portafolio se actualizan los datos
  const tab = document.querySelector('.tab[data-tab="tecnico"]');
  if (tab) tab.addEventListener('click', () => cargar(false));
  document.addEventListener('change', (e) => { if (e.target && e.target.matches && e.target.matches('.pt-select')) cargar(true); });
  document.addEventListener('portfolio:create', () => { st.ultimo = 0; });
  if (panel.classList.contains('active')) cargar(true);
})();
