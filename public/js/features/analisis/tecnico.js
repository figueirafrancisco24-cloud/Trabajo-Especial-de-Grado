(() => {
  const panel = document.getElementById('panel-tecnico');
  if (!panel) return;

  // Estilos propios de esta pestaña
  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'css/views/tecnico.css';
  document.head.appendChild(lk);

  // Se oculta (no se borra) la gráfica gigante original de AAPL
  const big = document.getElementById('priceChart');
  const bigCard = big && big.closest('.card');
  if (bigCard) bigCard.style.display = 'none';

  // ---------- Paleta ----------
  const FISHER_COLOR = '#ff8a3d';
  const COLORS = ['#00d9a3', '#5aa9ff', '#b18cff', '#ff7ab6', '#2fd4ff', '#a3e635', '#e879f9', '#7dd3fc', '#fda4af', '#c4b5fd', '#34d399'];
  const MONO = 'JetBrains Mono';

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmtPct = (n, d = 2) => (n >= 0 ? '+' : '') + Number(n).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
  const fisher = (nominal, inflacion) => (1 + nominal) / (1 + inflacion) - 1; // valores en decimal (0.10 = 10%)

  const ICON_CHART = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/></svg>';
  const ICON_LIST = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>';
  const ICON_CAL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';

  const empty = (ico, title, hint) =>
    `<div class="tec-empty"><span class="tec-empty-ico">${ico}</span><div class="tec-empty-title">${title}</div><div class="tec-empty-hint">${hint}</div></div>`;

  const grid = document.createElement('section');
  grid.className = 'tec-grid';
  grid.innerHTML = `
    <div class="card tec-card" id="tecChartCard">
      <div class="card-head">
        <div><h2>Acciones vs. Fisher</h2><div class="muted small">Rendimiento acumulado (%) · Fisher en naranja</div></div>
        <span class="tec-badge" hidden>Datos de ejemplo</span>
      </div>
      <div class="tec-body" hidden><div class="tec-canvas"><canvas id="tecChart"></canvas></div></div>
      ${empty(ICON_CHART, 'Aún no hay acciones en tu portafolio', 'Cuando agregues acciones, aquí verás el rendimiento de cada una frente a la fórmula de Fisher.')}
    </div>

    <div class="card tec-card" id="tecRebalCard">
      <div class="card-head">
        <div><h2>Rebalanceo</h2><div class="muted small">Seguimiento de pérdida</div></div>
        <span class="tec-count" hidden></span>
      </div>
      <div class="tec-body" hidden><div class="rebal-list"></div></div>
      ${empty(ICON_LIST, 'Sin posiciones en vigilancia', 'Al alcanzar la mitad de tu tolerancia, la posición entra en vigilancia. Esto no implica vender ni redistribuir automáticamente.')}
    </div>

    <div class="card tec-card" id="tecRealCard">
      <div class="card-head">
        <div><h2>Rendimiento real vs. Fisher</h2><div class="muted small">Rendimiento total del portafolio frente a la inflación</div></div>
        <span class="tec-badge" hidden>Datos de ejemplo</span>
      </div>
      <div class="tec-body" hidden>
        <div class="real-tiles">
          <div class="real-tile"><div class="real-tile-label">Rendimiento total</div><div class="real-tile-val" data-k="nominal">—</div></div>
          <div class="real-tile"><div class="real-tile-label">Rendimiento real</div><div class="real-tile-val" data-k="real">—</div></div>
          <div class="real-tile is-fisher"><div class="real-tile-label">Fisher (inflación)</div><div class="real-tile-val" data-k="fisher">—</div></div>
        </div>
        <div class="tec-canvas sm"><canvas id="tecRealChart"></canvas></div>
      </div>
      ${empty(ICON_CHART, 'Sin datos de rendimiento todavía', 'Se calculará con las acciones que agregues a tu portafolio.')}
    </div>

    <div class="card tec-card" id="tecEarnCard">
      <div class="card-head">
        <div><h2>Calendario de resultados</h2><div class="muted small">Próximos reportes de resultados</div></div>
        <span class="tec-badge" hidden>Datos de ejemplo</span>
      </div>
      <div class="tec-body" hidden><div class="earn-list"></div></div>
      ${empty(ICON_CAL, 'Sin reportes próximos', 'Verás aquí las fechas de resultados de las acciones que agregues.')}
    </div>`;
  panel.prepend(grid);

  
  // Se ocultan (no se borran) el resto de elementos antiguos de la pestaña Técnico:
  // tarjetas YTD / mínimo / máximo / RSI e "Indicadores en plata gruesa".
  Array.from(panel.children).forEach((c) => { if (c !== grid) c.style.display = 'none'; });

  const $c = (id) => document.getElementById(id);
  function setState(card, hasData, demo) {
    card.querySelector('.tec-body').hidden = !hasData;
    card.querySelector('.tec-empty').hidden = hasData;
    const b = card.querySelector('.tec-badge');
    if (b) b.hidden = !(hasData && demo);
  }

  // ---------- Opciones de gráfica (mismo estilo del gráfico original) ----------
  const tooltip = {
    backgroundColor: '#0d1117', borderColor: '#2a3441', borderWidth: 1,
    titleColor: '#e7ecf2', bodyColor: '#8a94a3', padding: 10, cornerRadius: 6, displayColors: true,
    callbacks: { label: (c) => ' ' + c.dataset.label + ': ' + fmtPct(c.parsed.y) }
  };
  const scales = () => ({
    x: { ticks: { color: '#5b6472', maxRotation: 0, autoSkip: true, maxTicksLimit: 8, font: { family: MONO, size: 11 } },
         grid: { color: 'rgba(255,255,255,0.03)', drawTicks: false }, border: { color: '#1f2733' } },
    y: { ticks: { color: '#5b6472', callback: (v) => v + '%', font: { family: MONO, size: 11 } },
         grid: { color: 'rgba(255,255,255,0.04)' }, border: { color: '#1f2733' } }
  });
  const charts = {};
  const draw = (id, config) => {
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart($c(id), config);
  };

  // ---------- 1) Acciones vs Fisher ----------
  // datos = { labels:['2026-01-02',...], series:[{ticker:'AAPL', data:[0, 1.2, ...]}], fisher:[0, 0.03, ...] }  (valores en %)
  function renderChart(datos, demo) {
    const card = $c('tecChartCard');
    if (!datos || !datos.series || !datos.series.length) { setState(card, false); return; }
    setState(card, true, demo);
    const datasets = datos.series.map((s, i) => ({
      label: s.ticker, data: s.data, borderColor: COLORS[i % COLORS.length], backgroundColor: COLORS[i % COLORS.length],
      borderWidth: 1.8, tension: 0.2, pointRadius: 3, pointHoverRadius: 4, fill: false
    }));
    datasets.push({
      label: 'Fisher', data: datos.fisher, borderColor: FISHER_COLOR, backgroundColor: FISHER_COLOR,
      borderWidth: 3, borderDash: [6, 4], tension: 0.2, pointRadius: 3, pointHoverRadius: 4, fill: false, order: 0
    });
    draw('tecChart', {
      type: 'line', data: { labels: datos.labels, datasets },
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', align: 'start', labels: { color: '#8a94a3', usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 14, font: { family: 'Inter', size: 11 } } },
          tooltip
        },
        scales: scales()
      }
    });
  }

  // ---------- 2) Rebalanceo ----------
  // items = [{ ticker:'TSLA', pct:-14.2, motivo:'...', destino:'SPY' (opcional) }]
  function renderRebalanceo(items) {
    const card = $c('tecRebalCard');
    const list = card.querySelector('.rebal-list');
    const count = card.querySelector('.tec-count');
    const sub = card.querySelector('.card-head .muted');
    if (sub) sub.textContent = 'Seguimiento de pérdida · no son órdenes ni destinos automáticos';
    list.replaceChildren();
    if (!items || !items.length) { setState(card, false); count.hidden=true; return; }
    setState(card,true); count.hidden=false;
    count.textContent=items.length+(items.length===1?' posición':' posiciones');
    items.forEach(it=>{
      const row=el('div','rebal-item');
      const top=el('div','rebal-top');
      top.appendChild(el('span','rebal-tk',it.ticker));
      const valor=typeof it.pct==='number' && Number.isFinite(it.pct)?fmtPct(it.pct):'No evaluable';
      top.appendChild(el('span','rebal-pct'+(typeof it.pct==='number' && it.pct<0?' neg':''),valor));
      row.appendChild(top);
      const titulo={critica:'Tolerancia alcanzada o excedida',vigilancia:'En vigilancia',no_evaluable:'Datos insuficientes'}[it.estado];
      if(titulo) row.appendChild(el('div','rebal-why',titulo));
      row.appendChild(el('div','rebal-why',it.motivo || ''));
      list.appendChild(row);
    });
  }

  // ---------- 3) Rendimiento real vs Fisher ----------
  // datos = { nominal:8.4, real:3.1, fisher:5.1, labels:[...], portafolio:[...], fisherSerie:[...] }  (en %)
  function renderReal(datos, demo) {
    const card = $c('tecRealCard');
    if (!datos) { setState(card, false); return; }
    setState(card, true, demo);
    const set = (k, v) => {
      const n = card.querySelector('[data-k="' + k + '"]');
      n.textContent = fmtPct(v);
      n.className = 'real-tile-val' + (k === 'fisher' ? '' : (v >= 0 ? ' pos' : ' neg'));
    };
    set('nominal', datos.nominal); set('real', datos.real); set('fisher', datos.fisher);
    const ctx = $c('tecRealChart').getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 210);
    grad.addColorStop(0, 'rgba(0, 217, 163, 0.25)');
    grad.addColorStop(1, 'rgba(0, 217, 163, 0.00)');
    draw('tecRealChart', {
      type: 'line',
      data: {
        labels: datos.labels,
        datasets: [
          { label: 'Portafolio', data: datos.portafolio, borderColor: '#00d9a3', backgroundColor: grad, borderWidth: 2, fill: true, tension: 0.18, pointRadius: 3, pointHoverRadius: 4 },
          { label: 'Fisher', data: datos.fisherSerie, borderColor: FISHER_COLOR, borderWidth: 2.5, borderDash: [6, 4], fill: false, tension: 0.18, pointRadius: 3, pointHoverRadius: 4 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', align: 'end', labels: { color: '#8a94a3', usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 14, font: { family: 'Inter', size: 11 } } },
          tooltip
        },
        scales: scales()
      }
    });
  }

  // ---------- 4) Earnings ----------
  // items = [{ ticker:'AAPL', fecha:'2026-10-29', momento:'Después del cierre', epsEst:1.85 }]
  function renderEarnings(items, demo) {
    const card = $c('tecEarnCard');
    const list = card.querySelector('.earn-list');
    list.innerHTML = '';
    if (!items || !items.length) { setState(card, false); return; }
    setState(card, true, demo);
    const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    items.slice().sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((it) => {
      const d = new Date(it.fecha + 'T12:00:00');
      const dias = Math.round((d - hoy) / 86400000);
      const row = el('div', 'earn-item');
      const date = el('div', 'earn-date');
      date.appendChild(el('div', 'earn-day', String(d.getDate())));
      date.appendChild(el('div', 'earn-mon', MES[d.getMonth()]));
      row.appendChild(date);
      const mid = el('div');
      mid.appendChild(el('div', 'earn-tk', it.ticker));
      mid.appendChild(el('div', 'earn-sub', (it.momento || 'Horario por confirmar') + ' · ' + (dias <= 0 ? 'hoy' : dias === 1 ? 'mañana' : 'en ' + dias + ' días')));
      row.appendChild(mid);
      const eps = el('div', 'earn-eps');
      eps.appendChild(el('span', null, 'EPS est.'));
      eps.appendChild(el('b', dias <= 3 ? 'earn-soon' : null, it.epsEst == null ? '—' : '$' + Number(it.epsEst).toFixed(2)));
      row.appendChild(eps);
      list.appendChild(row);
    });
  }

  // ---------- Vista previa con datos de ejemplo (solo para ver el diseño) ----------
  function demo() {
    const n = 120, labels = [];
    const d0 = new Date(); d0.setDate(d0.getDate() - n);
    for (let i = 0; i < n; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); labels.push(d.toISOString().slice(0, 10)); }
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const defs = [['SPY', 0.0004, 0.010], ['QQQ', 0.0006, 0.013], ['GLD', 0.0003, 0.008], ['NVDA', 0.0012, 0.022], ['MSFT', 0.0005, 0.012], ['AAPL', 0.0007, 0.013], ['TSLA', -0.0015, 0.024], ['META', -0.0008, 0.018]];
    const series = defs.map(([ticker, drift, vol]) => {
      let v = 1; const data = [];
      for (let i = 0; i < n; i++) { v *= 1 + drift + (rnd() - 0.5) * vol; data.push(+((v - 1) * 100).toFixed(2)); }
      return { ticker, data };
    });
    const fis = labels.map((_, i) => +((Math.pow(1.0004, i) - 1) * 100).toFixed(2));
    renderChart({ labels, series, fisher: fis }, true);

    const fin = (s) => s.data[s.data.length - 1];
    const fF = fis[fis.length - 1];
    const perd = series.filter((s) => fin(s) < 0).sort((a, b) => fin(a) - fin(b));
    const mejor = series.slice().sort((a, b) => fin(b) - fin(a))[0];
    renderRebalanceo(perd.map((s) => ({
      ticker: s.ticker, pct: fin(s), destino: mejor.ticker,
      motivo: 'Cae ' + Math.abs(fin(s)).toFixed(1).replace('.', ',') + '% mientras la inflación (Fisher) avanza ' + fF.toFixed(1).replace('.', ',') + '%: pierde poder adquisitivo y resta al rendimiento real del portafolio.'
    })), true);

    const port = labels.map((_, i) => +(series.reduce((a, s) => a + s.data[i], 0) / series.length).toFixed(2));
    const nominal = port[port.length - 1];
    renderReal({ nominal, fisher: fF, real: (fisher(nominal / 100, fF / 100)) * 100, labels, portafolio: port, fisherSerie: fis }, true);

    const hoy = new Date();
    const f = (k) => { const d = new Date(hoy); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
    renderEarnings([
      { ticker: 'NVDA', fecha: f(2), momento: 'Después del cierre', epsEst: 1.12 },
      { ticker: 'MSFT', fecha: f(5), momento: 'Después del cierre', epsEst: 3.34 },
      { ticker: 'AAPL', fecha: f(9), momento: 'Después del cierre', epsEst: 1.85 },
      { ticker: 'TSLA', fecha: f(13), momento: 'Después del cierre', epsEst: 0.62 }
    ], true);
  }

  function clear() { renderChart(null); renderRebalanceo(null); renderReal(null); renderEarnings(null); }

  window.TEG_TECNICO = { renderChart, renderRebalanceo, renderReal, renderEarnings, fisher, demo, clear };
})();
