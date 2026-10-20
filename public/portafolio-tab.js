(() => {
  const panel = document.getElementById('panel-portafolio');
  if (!panel) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'portafolio-tab.css';
  document.head.appendChild(lk);

  // ---------- Paleta y utilidades ----------
  const C = {
    bcv: '#b18cff', inflacion: '#ff8a3d', usd: '#00d9a3', bs: '#5aa9ff',
    pos: '#00d9a3', neg: '#ff5d73', texto: '#8a94a3', faint: '#5b6472'
  };
  const MONO = 'JetBrains Mono';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const num = (n, d = 1) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n, d = 1) => (n == null ? '—' : (n > 0 ? '+' : '') + num(n, d) + '%');
  const usd = (n) => (n == null ? '—' : '$' + num(n, 2));
  const fmtFecha = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return d + '/' + m + '/' + y; };
  const cls = (n) => (n == null ? '' : n > 0 ? 'pos' : n < 0 ? 'neg' : '');

  async function api(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar la información.');
    return d;
  }

  // ---------- Estructura: sub-pestañas ----------
  const viejo = Array.from(panel.children);
  const barra = el('div', 'pt-bar');
  const tabs = el('div', 'ptabs');
  tabs.setAttribute('role', 'tablist');
  const bGraf = el('button', 'ptab active', 'Gráficos'); bGraf.type = 'button'; bGraf.dataset.v = 'graficos';
  const bComp = el('button', 'ptab', 'Composición (ejemplo)'); bComp.type = 'button'; bComp.dataset.v = 'composicion';
  tabs.appendChild(bGraf); tabs.appendChild(bComp);
  barra.appendChild(tabs);
  const selWrap = el('div', 'pt-selwrap'); selWrap.hidden = true;
  selWrap.appendChild(el('span', 'pt-sel-label', 'Portafolio'));
  const sel = el('select', 'pt-select'); sel.setAttribute('aria-label', 'Elegir portafolio');
  selWrap.appendChild(sel);
  barra.appendChild(selWrap);

  const vGraf = el('div', 'pt-view'); vGraf.id = 'ptGraficos';
  const vComp = el('div', 'pt-view'); vComp.id = 'ptComposicion'; vComp.hidden = true;
  viejo.forEach((n) => vComp.appendChild(n)); // el contenido anterior se conserva intacto
  panel.appendChild(barra); panel.appendChild(vGraf); panel.appendChild(vComp);

  [bGraf, bComp].forEach((b) => b.addEventListener('click', () => {
    [bGraf, bComp].forEach((x) => x.classList.toggle('active', x === b));
    vGraf.hidden = b.dataset.v !== 'graficos';
    vComp.hidden = b.dataset.v !== 'composicion';
    selWrap.hidden = b.dataset.v !== 'graficos' || state.lista.length < 2;
  }));

  // ---------- Vista Gráficos ----------
  vGraf.innerHTML = `
    <div class="pt-estado card" id="ptEstado"></div>
    <div class="pt-grid" id="ptGrid" hidden>
      <div class="pt-main">
        <div class="card pt-card">
          <div class="card-head">
            <div><h2>BCV vs. inflación vs. portafolio</h2><div class="muted small">Variación acumulada desde el 31/dic/2025 (%)</div></div>
          </div>
          <div class="pt-canvas tall"><canvas id="ptLinea"></canvas></div>
        </div>
        <div class="pt-two">
          <div class="card pt-card">
            <div class="card-head"><div><h2>Crecimiento por acción</h2><div class="muted small">Rendimiento sobre lo invertido (%)</div></div></div>
            <div class="pt-canvas"><canvas id="ptBarras"></canvas></div>
          </div>
          <div class="card pt-card">
            <div class="card-head"><div><h2>Inflación vs. portafolio</h2><div class="muted small" id="ptMensualSub">Variación mensual (%)</div></div></div>
            <div class="pt-canvas"><canvas id="ptMensual"></canvas></div>
          </div>
        </div>
      </div>
      <aside class="card pt-card pt-informe" id="ptInforme" aria-label="Informe del portafolio"></aside>
    </div>`;
  const $ = (id) => vGraf.querySelector('#' + id);

  const state = { lista: [], id: null, cargado: 0, cargando: false, charts: {} };

  // ---------- Estados (cargando / vacío / error) ----------
  function estado(tipo, titulo, texto, accion) {
    const e = $('ptEstado'); e.hidden = false; $('ptGrid').hidden = true; e.innerHTML = '';
    const ico = el('div', 'pt-estado-ico');
    ico.innerHTML = tipo === 'cargando'
      ? '<span class="pt-spin"></span>'
      : '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/></svg>';
    e.appendChild(ico);
    e.appendChild(el('div', 'pt-estado-t', titulo));
    e.appendChild(el('div', 'pt-estado-p', texto));
    if (accion) {
      const b = el('button', 'pt-btn', accion.texto); b.type = 'button';
      b.addEventListener('click', accion.fn);
      e.appendChild(b);
    }
  }

  // ---------- Gráficos (Chart.js) ----------
  const tooltip = {
    backgroundColor: '#0d1117', borderColor: '#2a3441', borderWidth: 1, titleColor: '#e7ecf2', bodyColor: '#8a94a3',
    padding: 10, cornerRadius: 6, displayColors: true,
    callbacks: { label: (c) => ' ' + c.dataset.label + ': ' + (c.parsed.y == null ? '—' : pct(c.parsed.y, 2)) }
  };
  const leyenda = { position: 'top', align: 'start', labels: { color: C.texto, usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 14, font: { family: 'Inter', size: 11 } } };
  const ejeX = { ticks: { color: C.faint, maxRotation: 0, font: { family: MONO, size: 11 } }, grid: { color: 'rgba(255,255,255,0.03)', drawTicks: false }, border: { color: '#1f2733' } };
  const ejeY = (extra) => Object.assign({ ticks: { color: C.faint, callback: (v) => v + '%', font: { family: MONO, size: 11 } }, grid: { color: 'rgba(255,255,255,0.05)' }, border: { color: '#1f2733' } }, extra || {});
  const dibujar = (id, cfg) => { if (state.charts[id]) state.charts[id].destroy(); state.charts[id] = new Chart($(id), cfg); };

  function graficoLinea(g) {
    const ctx = $('ptLinea').getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 340);
    grad.addColorStop(0, 'rgba(0, 217, 163, 0.22)'); grad.addColorStop(1, 'rgba(0, 217, 163, 0)');
    const base = { tension: 0.25, pointRadius: 3, pointHoverRadius: 5, borderWidth: 2.4, spanGaps: false };
    dibujar('ptLinea', {
      type: 'line',
      data: {
        labels: g.labels,
        datasets: [
          Object.assign({ label: 'BCV (devaluación)', data: g.bcv, borderColor: C.bcv, backgroundColor: C.bcv, pointBackgroundColor: C.bcv }, base),
          Object.assign({ label: 'Inflación (INPC-BCV)', data: g.inflacion, borderColor: C.inflacion, backgroundColor: C.inflacion, pointBackgroundColor: C.inflacion, borderDash: [6, 4] }, base),
          Object.assign({ label: 'Portafolio en Bs', data: g.portafolioBs, borderColor: C.bs, backgroundColor: C.bs, pointBackgroundColor: C.bs }, base),
          Object.assign({ label: 'Portafolio en USD (eje derecho)', data: g.portafolioUsd, borderColor: C.usd, backgroundColor: grad, pointBackgroundColor: C.usd, fill: true, yAxisID: 'y1' }, base)
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: leyenda, tooltip },
        scales: {
          x: ejeX,
          y: ejeY(),
          y1: ejeY({ position: 'right', grid: { drawOnChartArea: false }, ticks: { color: C.usd, callback: (v) => v + '%', font: { family: MONO, size: 11 } } })
        }
      }
    });
  }

  function graficoBarras(barras) {
    const validas = barras.filter((b) => b.rendimiento != null);
    dibujar('ptBarras', {
      type: 'bar',
      data: {
        labels: validas.map((b) => b.simbolo),
        datasets: [{
          label: 'Crecimiento',
          data: validas.map((b) => b.rendimiento),
          backgroundColor: validas.map((b) => (b.rendimiento >= 0 ? 'rgba(0,217,163,0.78)' : 'rgba(255,93,115,0.78)')),
          borderColor: validas.map((b) => (b.rendimiento >= 0 ? C.pos : C.neg)),
          borderWidth: 1.5, borderRadius: 6, maxBarThickness: 46
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: Object.assign({}, tooltip, { callbacks: {
            label: (c) => {
              const b = validas[c.dataIndex];
              return [' Rendimiento: ' + pct(b.rendimiento, 2), ' Invertido: ' + usd(b.invertido), ' Valor actual: ' + usd(b.valor)];
            }
          } })
        },
        scales: { x: ejeX, y: ejeY() }
      }
    });
  }

  function graficoMensual(m) {
    $('ptMensualSub').textContent = 'Variación mensual (%)' + (m.parcialUltimo ? ' · * mes en curso' : '');
    const barra = (label, data, color) => ({ label, data, backgroundColor: color + 'cc', borderColor: color, borderWidth: 1.5, borderRadius: 4, maxBarThickness: 18 });
    dibujar('ptMensual', {
      type: 'bar',
      data: {
        labels: m.labels,
        datasets: [
          barra('Inflación (INPC-BCV)', m.inflacion, C.inflacion),
          barra('BCV (devaluación)', m.bcv, C.bcv),
          barra('Portafolio (USD)', m.portafolio, C.usd)
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: leyenda, tooltip }, scales: { x: ejeX, y: ejeY() } }
    });
  }

  // ---------- Informe ----------
  function informe(d) {
    const i = d.informe, box = $('ptInforme');
    box.innerHTML = '';
    const head = el('div', 'card-head');
    const t = el('div');
    t.appendChild(el('h2', null, 'Informe del portafolio'));
    t.appendChild(el('div', 'muted small', 'Portafolio #' + d.portafolio.id));
    head.appendChild(t);
    box.appendChild(head);

    // Veredicto frente a la inflación
    const v = el('div', 'pt-veredicto ' + (i.superaInflacion === null ? 'is-neutral' : i.superaInflacion ? 'is-ok' : 'is-bad'));
    v.appendChild(el('div', 'pt-ver-t', i.superaInflacion === null ? 'Inflación del periodo pendiente' : i.superaInflacion ? 'Supera la inflación' : 'No supera la inflación'));
    v.appendChild(el('div', 'pt-ver-p', i.superaInflacion === null
      ? 'Tus compras son recientes: el BCV aún no publica la inflación del mes en curso.'
      : 'Rendimiento real (Fisher): ' + pct(i.rendimientoReal, 1)));
    box.appendChild(v);

    const lista = el('div', 'pt-rows');
    const fila = (label, valor, clase, sub) => {
      const r = el('div', 'pt-row');
      r.appendChild(el('span', 'pt-row-l', label));
      const vv = el('span', 'pt-row-v ' + (clase || ''), valor);
      if (sub) vv.appendChild(el('small', null, sub));
      r.appendChild(vv); lista.appendChild(r);
    };
    fila('Total invertido', usd(i.invertido));
    fila('Valor actual', usd(i.valorActual));
    fila('Ganancia / pérdida', usd(i.ganancia), cls(i.ganancia), pct(i.rendimientoUsd, 2));
    fila('Rendimiento en Bs (aprox.)', pct(i.rendimientoBs, 1), cls(i.rendimientoBs));
    fila('Devaluación BCV desde tus compras', pct(i.devaluacionDesdeCompras, 1));
    fila('Inflación del periodo', pct(i.inflacionPeriodo, 1));
    fila('Rendimiento real (Fisher)', pct(i.rendimientoReal, 1), cls(i.rendimientoReal));
    box.appendChild(lista);

    const sec = el('div', 'pt-sec');
    sec.appendChild(el('div', 'pt-sec-t', 'Acciones'));
    const lst = el('div', 'pt-rows');
    const f2 = (label, valor, clase) => { const r = el('div', 'pt-row'); r.appendChild(el('span', 'pt-row-l', label)); r.appendChild(el('span', 'pt-row-v ' + (clase || ''), valor)); lst.appendChild(r); };
    if (i.mejor) f2('Mejor', i.mejor.simbolo + '  ' + pct(i.mejor.rendimiento, 1), cls(i.mejor.rendimiento));
    if (i.peor) f2('Peor', i.peor.simbolo + '  ' + pct(i.peor.rendimiento, 1), cls(i.peor.rendimiento));
    f2('Activos · lotes', i.activos + ' · ' + i.lotes);
    f2('Primera compra', fmtFecha(i.primeraCompra));
    sec.appendChild(lst);
    box.appendChild(sec);

    // Alertas según el riesgo elegido por el usuario
    const al = el('div', 'pt-alerta ' + (i.fueraDeLimite.length ? 'is-bad' : 'is-ok'));
    if (i.fueraDeLimite.length) {
      al.appendChild(el('div', 'pt-ver-t', 'Fuera de tu límite de pérdida (−' + i.limiteRiesgo + '%)'));
      al.appendChild(el('div', 'pt-ver-p', i.fueraDeLimite.map((x) => x.simbolo + ' ' + pct(x.rendimiento, 1)).join(' · ')));
    } else {
      al.appendChild(el('div', 'pt-ver-t', 'Dentro de tu límite de pérdida'));
      al.appendChild(el('div', 'pt-ver-p', 'Ninguna acción supera la pérdida de ' + i.limiteRiesgo + '% que elegiste tolerar.'));
    }
    box.appendChild(al);

    const nota = el('div', 'pt-nota');
    nota.appendChild(document.createTextNode('Contexto del año: dólar BCV ' + pct(i.devaluacionAnio, 1) + (i.tasaHoy ? ' (Bs. ' + num(i.tasaHoy, 2) + ')' : '') +
      ' · inflación acumulada hasta ' + (i.mesInflacion || '—') + ' ' + pct(i.inflacionAnio, 1) + '.'));
    nota.appendChild(el('div', 'pt-nota-f', 'Rendimiento real = (1 + rend. en Bs) ÷ (1 + inflación) − 1'));
    if (d.sinPrecio && d.sinPrecio.length) nota.appendChild(el('div', 'pt-nota-w', 'Sin precio actual de: ' + d.sinPrecio.join(', ') + '. Se usó el precio de compra.'));
    nota.appendChild(el('div', 'pt-nota-f', 'Fuentes: ' + d.fuentes.precios + '; ' + d.fuentes.inpc + '; ' + d.fuentes.bcv + '. El valor en Bs usa el dólar BCV interpolado entre cierres de mes.'));
    box.appendChild(nota);
  }

  // ---------- Carga de datos ----------
  async function mostrarPortafolio(id) {
    state.id = id;
    estado('cargando', 'Calculando tu portafolio…', 'Consultando precios y series del BCV.');
    try {
      const d = await api('/api/portafolios/' + id + '/analisis');
      if (d.sinCompras) {
        estado('vacio', 'Este portafolio aún no tiene compras guardadas', 'Completa el detalle de compras por lote para ver los gráficos.', { texto: '+ Crear portafolio', fn: () => document.dispatchEvent(new CustomEvent('portfolio:create')) });
        return;
      }
      $('ptEstado').hidden = true; $('ptGrid').hidden = false;
      graficoLinea(d.grafico); graficoBarras(d.barras); graficoMensual(d.mensual); informe(d);
    } catch (e) {
      estado('error', 'No se pudo cargar el portafolio', e.message, { texto: 'Reintentar', fn: () => mostrarPortafolio(id) });
    }
  }

  async function cargar(forzar) {
    if (state.cargando) return;
    if (!forzar && Date.now() - state.cargado < 20000) return;
    state.cargando = true;
    try {
      estado('cargando', 'Cargando tus portafolios…', 'Un momento.');
      const d = await api('/api/mis-portafolios');
      state.lista = d.portafolios || [];
      state.cargado = Date.now();
      if (!state.lista.length) {
        selWrap.hidden = true;
        estado('vacio', 'Aún no tienes portafolios', 'Crea tu primer portafolio y agrega las acciones en las que invertiste.', { texto: '+ Crear portafolio', fn: () => document.dispatchEvent(new CustomEvent('portfolio:create')) });
        return;
      }
      sel.innerHTML = '';
      state.lista.forEach((p, k) => {
        const o = el('option', null, 'Portafolio ' + (state.lista.length - k) + ' · ' + fmtFecha(String(p.creado_en).slice(0, 10)) + (p.lotes ? '' : ' (sin compras)'));
        o.value = String(p.id); sel.appendChild(o);
      });
      const preferido = state.lista.find((p) => String(p.id) === String(state.id)) || state.lista.find((p) => p.lotes > 0) || state.lista[0];
      sel.value = String(preferido.id);
      selWrap.hidden = state.lista.length < 2 || vGraf.hidden;
      await mostrarPortafolio(preferido.id);
    } catch (e) {
      estado('error', 'No se pudo cargar tu información', e.message, { texto: 'Reintentar', fn: () => cargar(true) });
    } finally { state.cargando = false; }
  }

  sel.addEventListener('change', () => mostrarPortafolio(Number(sel.value)));

  // Al abrir la pestaña "Portafolio" de la página principal se actualizan los datos
  const tabPrincipal = document.querySelector('.tab[data-tab="portafolio"]');
  if (tabPrincipal) tabPrincipal.addEventListener('click', () => cargar(false));
  if (panel.classList.contains('active')) cargar(true);
})();
