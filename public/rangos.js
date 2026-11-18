// rangos.js — Botones de rango (1D, 1S, 1M, 3M, YTD, 1A, 3A)
//  1) Pestaña Técnico: "Acciones vs. Fisher" y "Rendimiento real vs. Fisher" (eje X = botones de rango, eje Y 0-100 %).
//  2) Pestaña Portafolio > Composición: tabla del portafolio + gráfico de precio de la acción elegida.
(() => {
  'use strict';
  const lk = document.createElement('link');
  lk.rel = 'stylesheet'; lk.href = 'rangos.css';
  document.head.appendChild(lk);

  // Para cambiar un rango (por ejemplo 3A -> 5A) edita aquí la etiqueta y la tabla RANGOS de historico-api.js
  const RANGOS = [['1D', 'Hoy'], ['1S', 'Esta semana'], ['1M', 'Último mes'], ['3M', 'Últimos 3 meses'], ['YTD', 'Este año'], ['1A', 'Último año'], ['3A', 'Últimos 3 años']];
  const RANGO_TEC = '1A';
  const RANGO_COMP = '1D';
  const MONO = 'JetBrains Mono';
  const TZ = 'America/Caracas';
  const COL = { pos: '#00d9a3', neg: '#ff5d73', texto: '#8a94a3', faint: '#5b6472' };

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const num = (n, d = 2) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const usd = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : '$' + num(n, 2));
  const acc = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  const sg = (n) => (n < 0 ? '-' : '+');

  async function api(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar la información.');
    return d;
  }
  function fmtFecha(ms, rango) {
    const o = (rango === '1D' || rango === '1S')
      ? { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
      : { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' };
    return new Date(ms).toLocaleString('es-VE', o);
  }
  function barra(activo, alElegir) {
    const b = el('div', 'rg-bar'); b.setAttribute('role', 'tablist');
    RANGOS.forEach(([k]) => {
      const x = el('button', 'rg-btn' + (k === activo ? ' active' : ''), k);
      x.type = 'button'; x.dataset.r = k; x.setAttribute('role', 'tab');
      x.addEventListener('click', () => {
        if (x.classList.contains('active')) return;
        b.querySelectorAll('.rg-btn').forEach((y) => y.classList.toggle('active', y === x));
        alElegir(k);
      });
      b.appendChild(x);
    });
    return b;
  }

  /* ===================== 1) TÉCNICO ===================== */
  const TEC = { id: null };
  document.addEventListener('rebalanceo:datos', (e) => { const p = e.detail && e.detail.portafolio; if (p && p.id) TEC.id = p.id; });

  const cacheRango = new Map();
  function datosRango(id, rango) {
    const k = id + '|' + rango;
    const hit = cacheRango.get(k);
    if (hit && Date.now() - hit.t < 120000) return hit.p;
    const p = api('/api/portafolios/' + id + '/rango?rango=' + encodeURIComponent(rango));
    cacheRango.set(k, { t: Date.now(), p });
    p.catch(() => cacheRango.delete(k));
    return p;
  }

  const CHARTS = {
    tecChart: { card: 'tecChartCard', tipo: 'acciones', rango: RANGO_TEC, seq: 0 },
    tecRealChart: { card: 'tecRealCard', tipo: 'real', rango: RANGO_TEC, seq: 0 }
  };

  function aplicarDatos(chart, d, cfg) {
    const n = d.ts.length;
    const pts = (arr) => arr.map((v, i) => ({ x: i, y: v }));
    chart.data.labels = [];
    chart.data.datasets.forEach((ds) => {
      let arr = null;
      if (ds.label === 'Fisher') arr = d.fisher;
      else if (cfg.tipo === 'acciones') { const s = d.series.find((x) => x.ticker === ds.label); arr = s ? s.data : null; }
      else arr = d.portafolio;
      ds.data = arr ? pts(arr) : [];
      ds.pointRadius = n > 60 ? 0 : 3; ds.pointHoverRadius = 4; ds.spanGaps = false;
    });
    const o = chart.options;
    o.scales.x = {
      type: 'linear', min: 0, max: Math.max(1, n - 1),
      ticks: { display: false }, grid: { color: 'rgba(255,255,255,0.03)', drawTicks: false }, border: { color: '#1f2733' }
    };
    o.scales.y = {
      suggestedMin: 0, suggestedMax: 100,
      ticks: { stepSize: 20, color: COL.faint, callback: (v) => v + '%', font: { family: MONO, size: 11 } },
      grid: { color: 'rgba(255,255,255,0.04)' }, border: { color: '#1f2733' }
    };
    const tt = (o.plugins && o.plugins.tooltip) || {};
    o.plugins.tooltip = Object.assign({}, tt, { callbacks: Object.assign({}, tt.callbacks, {
      title: (items) => (items.length ? fmtFecha(d.ts[Math.round(items[0].parsed.x)], cfg.rango) : '')
    }) });
    chart.update('none');
  }

  async function cargarTec(canvasId) {
    const cfg = CHARTS[canvasId];
    const card = document.getElementById(cfg.card);
    const wrap = card && card.querySelector('.rg-wrap');
    if (!wrap) return;
    const msg = wrap.querySelector('.rg-msg');
    const seq = ++cfg.seq;
    wrap.classList.add('is-loading'); msg.hidden = true;
    const pid = TEC.id || (window.TEG_SEL && window.TEG_SEL.id);
    try {
      if (!pid) throw new Error('Elige un portafolio para ver la gráfica.');
      const d = await datosRango(pid, cfg.rango);
      if (seq !== cfg.seq) return;
      const chart = window.Chart && window.Chart.getChart(canvasId);
      if (!chart) return;
      if (d.sinCompras || d.vacio) { msg.textContent = 'No hay precios disponibles para este periodo.'; msg.hidden = false; return; }
      aplicarDatos(chart, d, cfg);
      if (!d.fisherDisponible) { msg.textContent = 'Fisher no se muestra en este periodo: el BCV aún no publica la inflación de estos meses.'; msg.hidden = false; }
    } catch (e) { if (seq === cfg.seq) { msg.textContent = e.message; msg.hidden = false; } }
    finally { if (seq === cfg.seq) wrap.classList.remove('is-loading'); }
  }

  function montarTec(chart) {
    const id = chart.canvas.id;
    const cfg = CHARTS[id];
    const card = document.getElementById(cfg.card);
    const body = card && card.querySelector('.tec-body');
    if (!body) return;
    if (!body.querySelector('.rg-wrap')) {
      const wrap = el('div', 'rg-wrap');
      wrap.appendChild(barra(cfg.rango, (r) => { cfg.rango = r; cargarTec(id); }));
      const msg = el('div', 'rg-msg'); msg.hidden = true; wrap.appendChild(msg);
      body.appendChild(wrap);
    }
    cargarTec(id);
  }

  // mejoras-v2.js pone el eje "cada 90 días" con EJE.aplicar: aquí se reemplaza solo para estas dos gráficas
  const E = window.TEG_EJE;
  if (E && typeof E.aplicar === 'function') {
    const original = E.aplicar;
    E.aplicar = (chart, datos) => {
      if (chart && chart.canvas && CHARTS[chart.canvas.id]) { try { montarTec(chart); } catch (e) { console.error(e); } return; }
      return original(chart, datos);
    };
  }

  /* ===================== 2) COMPOSICIÓN ===================== */
  const vComp = document.getElementById('ptComposicion');
  const bComp = document.querySelector('.ptab[data-v="composicion"]');
  if (vComp && bComp) {
    const cp = { id: null, items: [], sel: null, rango: RANGO_COMP, seq: 0, chart: null, cargando: false, sucio: true };

    Array.from(vComp.children).forEach((n) => { n.style.display = 'none'; }); // el contenido anterior se conserva, solo se oculta
    const raiz = el('section', 'grid-2 cp-grid'); raiz.id = 'ptCompNueva';
    raiz.innerHTML =
      '<div class="card cp-card">' +
        '<div class="card-head"><div><h2>¿Cuál es la composición del portafolio?</h2><div class="muted small" id="cpSub">Peso de cada acción y precio actual</div></div></div>' +
        '<div class="cp-estado" id="cpEstado" hidden></div>' +
        '<table class="ptable" id="cpTabla" hidden><thead><tr><th>Ticker</th><th class="num">Peso</th><th class="num">Precio actual</th><th class="num">Barra</th></tr></thead><tbody id="cpBody"></tbody></table>' +
      '</div>' +
      '<div class="card cp-card" id="cpDetalle">' +
        '<div class="card-head"><div><h2 id="cpTit">Elige una acción</h2><div class="muted small" id="cpNom">Haz clic en una acción de la tabla para ver su información.</div></div></div>' +
        '<div class="cp-stats" id="cpStats" hidden></div>' +
        '<div class="cp-chart" id="cpChartBox" hidden>' +
          '<div class="cp-precio" id="cpPrecio">—</div>' +
          '<div class="cp-cambio" id="cpCambio"></div>' +
          '<div class="cp-canvas"><canvas id="cpChart"></canvas></div>' +
          '<div class="rg-wrap" id="cpRango"><div class="rg-msg" id="cpMsg" hidden></div></div>' +
        '</div>' +
      '</div>';
    vComp.appendChild(raiz);
    const $ = (id) => raiz.querySelector('#' + id);
    $('cpRango').insertBefore(barra(cp.rango, (r) => { cp.rango = r; if (cp.sel) pintarHistorico(); }), $('cpMsg'));

    function estado(texto) {
      const e = $('cpEstado'); e.textContent = texto; e.hidden = !texto;
      $('cpTabla').hidden = !!texto;
    }

    function pintarTabla() {
      const body = $('cpBody'); body.innerHTML = '';
      const maxPeso = Math.max(...cp.items.map((i) => i.peso), 1);
      cp.items.forEach((i) => {
        const tr = el('tr', 'cp-row' + (cp.sel === i.simbolo ? ' is-aapl' : '')); tr.dataset.s = i.simbolo;
        const td1 = el('td'); td1.appendChild(el('span', 'tk', i.simbolo)); tr.appendChild(td1);
        tr.appendChild(el('td', 'num', num(i.peso, 2) + '%'));
        tr.appendChild(el('td', 'num', usd(i.precio)));
        const td4 = el('td', 'num'); const bar = el('span', 'weight-bar'); const fill = el('span', 'weight-fill' + (cp.sel === i.simbolo ? ' is-aapl' : ''));
        fill.style.width = (i.peso / maxPeso * 100).toFixed(1) + '%'; bar.appendChild(fill); td4.appendChild(bar); tr.appendChild(td4);
        tr.addEventListener('click', () => elegir(i.simbolo));
        body.appendChild(tr);
      });
      $('cpSub').textContent = cp.items.length + (cp.items.length === 1 ? ' posición' : ' posiciones') + ' · peso de cada acción y precio actual';
    }

    function pintarStats(i) {
      const s = $('cpStats'); s.innerHTML = ''; s.hidden = false;
      const t = (rot, val, clase) => { const x = el('div', 'istat'); x.appendChild(el('div', 'muted small', rot)); x.appendChild(el('div', 'big' + (clase ? ' ' + clase : ''), val)); s.appendChild(x); };
      t('Peso en el portafolio', num(i.peso, 2) + '%');
      t('Valor actual', usd(i.valor));
      t('Monto invertido', usd(i.invertido));
      t('Costo promedio', i.cantidad > 0 ? usd(i.invertido / i.cantidad) : '—');
      t('Acciones', acc(i.cantidad));
      if (i.ganancia != null && i.rendimiento != null) {
        const c = i.ganancia < 0 ? 'neg' : 'pos';
        t('Retorno total', sg(i.ganancia) + '$' + num(Math.abs(i.ganancia), 2) + ' (' + sg(i.rendimiento) + num(Math.abs(i.rendimiento), 2) + '%)', c);
      } else t('Retorno total', '—');
    }

    function elegir(sim) {
      cp.sel = sim;
      const i = cp.items.find((x) => x.simbolo === sim); if (!i) return;
      $('cpTit').textContent = i.simbolo;
      $('cpNom').textContent = i.nombre || i.simbolo;
      pintarTabla(); pintarStats(i);
      $('cpChartBox').hidden = false;
      pintarHistorico();
    }

    async function pintarHistorico() {
      const sim = cp.sel, rango = cp.rango, seq = ++cp.seq;
      const caja = $('cpChartBox'), msg = $('cpMsg'), wrap = $('cpRango');
      wrap.classList.add('is-loading'); msg.hidden = true;
      try {
        const d = await api('/api/historico/' + encodeURIComponent(sim) + '?rango=' + encodeURIComponent(rango));
        if (seq !== cp.seq) return;
        const sube = d.cambio >= 0, color = sube ? COL.pos : COL.neg, n = d.c.length;
        caja.classList.toggle('is-neg', !sube);
        $('cpPrecio').textContent = usd(d.ultimo);
        const etq = (RANGOS.find((r) => r[0] === rango) || [])[1] || '';
        const cam = $('cpCambio');
        cam.textContent = sg(d.cambio) + '$' + num(Math.abs(d.cambio), 2) + ' (' + sg(d.cambioPct) + num(Math.abs(d.cambioPct), 2) + '%) ' + etq;
        cam.className = 'cp-cambio ' + (sube ? 'pos' : 'neg');
        if (cp.chart) { cp.chart.destroy(); cp.chart = null; }
        cp.chart = new window.Chart($('cpChart'), {
          type: 'line',
          data: { datasets: [
            { label: sim, data: d.c.map((v, i) => ({ x: i, y: v })), borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.1, fill: false },
            { label: 'Base', data: [{ x: 0, y: d.base }, { x: Math.max(1, n - 1), y: d.base }], borderColor: 'rgba(138,148,163,0.55)', borderDash: [2, 4], borderWidth: 1, pointRadius: 0, pointHoverRadius: 0, fill: false }
          ] },
          options: {
            responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, animation: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                filter: (it) => it.datasetIndex === 0,
                backgroundColor: '#0d1117', borderColor: '#2a3441', borderWidth: 1, titleColor: '#e7ecf2', bodyColor: '#8a94a3', padding: 10, cornerRadius: 6, displayColors: false,
                callbacks: { title: (items) => (items.length ? fmtFecha(d.t[Math.round(items[0].parsed.x)], rango) : ''), label: (c) => ' ' + sim + ': ' + usd(c.parsed.y) }
              }
            },
            scales: { x: { type: 'linear', display: false, min: 0, max: Math.max(1, n - 1) }, y: { display: false, grace: '8%' } }
          }
        });
      } catch (e) {
        if (seq !== cp.seq) return;
        msg.textContent = e.message; msg.hidden = false;
        if (cp.chart) { cp.chart.destroy(); cp.chart = null; }
      } finally { if (seq === cp.seq) wrap.classList.remove('is-loading'); }
    }

    async function cargarComposicion(forzar) {
      if (cp.cargando) return;
      const id = window.TEG_SEL && window.TEG_SEL.id;
      if (!id) { estado('Aún no tienes un portafolio seleccionado.'); return; }
      if (!forzar && !cp.sucio && cp.id === id) return;
      cp.cargando = true;
      estado('Calculando la composición de tu portafolio…');
      try {
        const [an, det] = await Promise.all([api('/api/portafolios/' + id + '/analisis'), api('/api/portafolios/' + id)]);
        if (an.sinCompras || !(an.barras || []).length) { estado('Este portafolio aún no tiene compras guardadas.'); cp.items = []; cp.sel = null; return; }
        const nombres = {}; (det.activos || []).forEach((a) => { nombres[a.simbolo] = a.nombre; });
        const sinPrecio = an.sinPrecio || [];
        const base = an.barras.map((b) => ({ b, v: (b.valor != null ? b.valor : b.invertido) || 0 }));
        const total = base.reduce((a, x) => a + x.v, 0) || 1;
        cp.items = base.map(({ b, v }) => ({
          simbolo: b.simbolo, nombre: nombres[b.simbolo] || b.simbolo, peso: v / total * 100,
          precio: sinPrecio.includes(b.simbolo) ? null : b.precioActual, valor: b.valor, invertido: b.invertido,
          cantidad: b.cantidad, ganancia: b.ganancia, rendimiento: b.rendimiento
        })).sort((a, b) => b.peso - a.peso);
        cp.id = id; cp.sucio = false;
        estado('');
        if (!cp.sel || !cp.items.some((i) => i.simbolo === cp.sel)) cp.sel = cp.items[0].simbolo;
        pintarTabla();
        elegir(cp.sel);
      } catch (e) { estado(e.message); }
      finally { cp.cargando = false; }
    }

    bComp.addEventListener('click', () => cargarComposicion(false));
    document.addEventListener('teg:portafolio', () => { cp.sucio = true; if (!vComp.hidden) cargarComposicion(true); });
  }
})();
