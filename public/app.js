/* ============================================
   LumenCapital · AAPL MVP — App logic
   ============================================ */

(function () {
  const data = window.AAPL_DATA;
  if (!data) {
    console.error('AAPL_DATA not loaded');
    return;
  }

  // ------------ Helpers ------------
  const fmtMoney = (n, d = 2) => '$' + Number(n).toLocaleString('es-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtPct = (n, d = 2) => (n >= 0 ? '+' : '') + Number(n).toFixed(d) + '%';
  const fmtNum = (n, d = 2) => Number(n).toLocaleString('es-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtBigUSD = (n) => {
    n = Number(n);
    if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    return '$' + fmtNum(n);
  };

  // ------------ Hydrate header ------------
  document.getElementById('asof').textContent = 'Corte: ' + data.as_of;

  const q = data.quote;
  const t = data.technical;
  const f = data.fundamentals;
  const a = data.analyst.consensus;

  const change = parseFloat(q.change);
  const changePct = parseFloat(q.changesPercentage);
  document.getElementById('price').textContent = fmtMoney(q.price);
  const pc = document.getElementById('priceChange');
  pc.textContent = (change >= 0 ? '+' : '') + fmtMoney(change) + ' (' + fmtPct(changePct) + ')';
  if (change < 0) pc.classList.add('neg');

  document.getElementById('ytd').textContent = fmtPct(t.ytd_return_pct);
  document.getElementById('upside').textContent = fmtPct(data.analyst.upside_to_avg_target_pct);
  document.getElementById('rsi').textContent = t.rsi14.toFixed(2);
  document.getElementById('weight').textContent = data.portfolio.aapl_weight_pct.toFixed(2) + '%';

  // KPI strip
  document.getElementById('kpi-pe').textContent = parseFloat(q.pe).toFixed(1);
  document.getElementById('kpi-eps').textContent = fmtMoney(f.latest_income.income_statement_diluted_eps);
  document.getElementById('kpi-mcap').textContent = fmtBigUSD(q.marketCap);
  document.getElementById('kpi-gm').textContent = (parseFloat(f.latest_income.ratio_gross_profit_margin) * 100).toFixed(2) + '%';
  document.getElementById('kpi-om').textContent = (parseFloat(f.latest_income.ratio_operating_margin) * 100).toFixed(2) + '%';
  document.getElementById('kpi-fcf').textContent = fmtBigUSD(f.latest_ratios.calculated_fcf);
  document.getElementById('kpi-bb').textContent = fmtBigUSD(Math.abs(parseFloat(f.latest_cash_flow.cash_flow_statement_repurchases_of_common_shares)));
  document.getElementById('kpi-relv').textContent = t.relative_volume_20.toFixed(2) + '×';

  document.getElementById('analystCount').textContent = a.total_ratings + ' firmas';

  // ------------ Signals (combine technical + fundamental + portfolio) ------------
  const signals = [
    // Fundamental positive
    { type: 'positive', label: 'Fundamentales', detail: 'Q2 FY2026: ingresos $111.184B, EPS $2.01, margen bruto 49.27%. Servicios + iPhone/China + recompra empujan.' },
    // Technical positive
    { type: 'positive', label: 'Técnica', detail: 'Precio > EMA 20 ($291.39), EMA 50 ($278.42) y EMA 200 ($258.40). Tendencia alcista de fondo intacta.' },
    // Risk
    { type: 'warn', label: 'Riesgo', detail: 'RSI 78.38 (sobrecompra). Valuación P/E 37.3 exigente. Upside +4.06% es estrecho.' },
    // Volume confirmation
    { type: 'warn', label: 'Volumen', detail: 'Volumen relativo 0.90× no confirma la ruptura al máximo YTD. La subida carece de participación clara.' },
    // Portfolio concentration
    { type: 'info', label: 'Portafolio', detail: 'Exposición tech-like cerca de 40% (39.98%). Sumar AAPL aumenta concentración del bloque tecnológico.' },
  ];
  const signalList = document.getElementById('signalList');
  signalList.innerHTML = signals.map(s => `
    <div class="signal">
      <span class="signal-pill signal-${s.type}">${s.label}</span>
      <div class="signal-body">
        <div class="lbl">${s.detail}</div>
      </div>
      <div class="signal-arrow">›</div>
    </div>
  `).join('');

  // ------------ Price chart ------------
  const chartData = data.chart;
  const labels = chartData.map(d => d.date);
  const closes = chartData.map(d => d.close);
  const ema20 = chartData.map(d => d.ema20);
  const ema50 = chartData.map(d => d.ema50);
  const ema200 = chartData.map(d => d.ema200);

  // Build chart on first reveal of tab if needed; we'll create eagerly when canvas visible
  let chartInstance = null;
  function buildChart() {
    if (chartInstance) return;
    const ctx = document.getElementById('priceChart');
    if (!ctx) return;

    // gradient under close line
    const c = ctx.getContext('2d');
    const grad = c.createLinearGradient(0, 0, 0, 380);
    grad.addColorStop(0, 'rgba(0, 217, 163, 0.25)');
    grad.addColorStop(1, 'rgba(0, 217, 163, 0.00)');

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Cierre',
            data: closes,
            borderColor: '#00d9a3',
            backgroundColor: grad,
            borderWidth: 2,
            fill: true,
            tension: 0.18,
            pointRadius: 0,
            pointHoverRadius: 4,
            pointHoverBackgroundColor: '#00d9a3',
            pointHoverBorderColor: '#07090c',
            pointHoverBorderWidth: 2,
          },
          {
            label: 'EMA 20',
            data: ema20,
            borderColor: '#5aa9ff',
            borderWidth: 1.5,
            borderDash: [],
            fill: false,
            tension: 0.2,
            pointRadius: 0,
          },
          {
            label: 'EMA 50',
            data: ema50,
            borderColor: '#ffb547',
            borderWidth: 1.5,
            fill: false,
            tension: 0.2,
            pointRadius: 0,
          },
          {
            label: 'EMA 200',
            data: ema200,
            borderColor: '#b18cff',
            borderWidth: 1.5,
            borderDash: [4, 4],
            fill: false,
            tension: 0.2,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0d1117',
            borderColor: '#2a3441',
            borderWidth: 1,
            titleColor: '#e7ecf2',
            bodyColor: '#8a94a3',
            padding: 10,
            cornerRadius: 6,
            displayColors: true,
            callbacks: {
              label: function (ctx) {
                return ' ' + ctx.dataset.label + ': $' + ctx.parsed.y.toFixed(2);
              },
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: '#5b6472',
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: 8,
              font: { family: 'JetBrains Mono', size: 11 },
            },
            grid: { color: 'rgba(255,255,255,0.03)', drawTicks: false },
            border: { color: '#1f2733' },
          },
          y: {
            ticks: {
              color: '#5b6472',
              callback: v => '$' + v,
              font: { family: 'JetBrains Mono', size: 11 },
            },
            grid: { color: 'rgba(255,255,255,0.04)' },
            border: { color: '#1f2733' },
          },
        },
      },
    });
  }

  // ------------ News ------------
  const news = [
    {
      impact: 'alto',
      sentiment: 'positive',
      source: 'Apple Newsroom',
      title: 'Apple reporta resultados del Q2 FY2026',
      desc: 'Resultados oficiales del trimestre: ingresos récord, márgenes saludables y guía de recompra. Catalizador estructural positivo.',
      url: 'https://www.apple.com/newsroom/2026/04/apple-reports-second-quarter-results/',
    },
    {
      impact: 'alto',
      sentiment: 'positive',
      source: 'Yahoo Finance',
      title: 'AAPL sube tras Q2 con fuerza en iPhone y China',
      desc: 'La acción reacciona al alza tras superar estimaciones en EPS e ingresos, impulsada por ventas de iPhone y demanda en China.',
      url: 'https://finance.yahoo.com/news/apple-stock-rises-after-q2-earnings-top-estimates-on-strong-iphone-china-sales-174442778.html',
    },
    {
      impact: 'medio',
      sentiment: 'positive',
      source: 'MarketBeat',
      title: 'Servicios será el motor de la siguiente fase de crecimiento',
      desc: 'Análisis señala que Servicios (App Store, iCloud, Apple Music) tomará el relevo del iPhone como motor de re-rating de valuación.',
      url: 'https://www.marketbeat.com/originals/aapl-forget-the-iphone-services-will-drive-apples-next-phase-of-growth/',
    },
    {
      impact: 'medio',
      sentiment: 'negative',
      source: 'TIKR',
      title: 'UBS sube target pero mantiene rating Neutral',
      desc: 'UBS eleva precio objetivo antes de earnings pero conserva visión cauta: flagged riesgos por innovación y demanda.',
      url: 'https://www.tikr.com/blog/ubs-raises-apple-nasdaq-aapl-stock-price-target-ahead-of-earnings',
    },
    {
      impact: 'medio',
      sentiment: 'negative',
      source: '9to5Mac',
      title: 'UBS mantiene Neutral pese a subida de target',
      desc: 'Cobertura adicional: target sube de $287 a $296, sin upgrade. Persisten dudas sobre el ritmo de innovación.',
      url: 'https://9to5mac.com/2026/04/28/ubs-raises-apple-price-target-ahead-of-earnings-keeps-neutral-rating/',
    },
    {
      impact: 'bajo',
      sentiment: 'neutral',
      source: 'Ruido de ecosistema',
      title: 'Notas generales sobre productos y ecosistema',
      desc: 'Noticias secundarias sobre apps, accesorios y rumores del ecosistema. No accionables a corto plazo sobre la cotización.',
      url: '#',
    },
  ];

  const newsGrid = document.getElementById('newsGrid');
  function renderNews(filter) {
    const items = filter === 'todos' ? news : news.filter(n => n.impact === filter);
    newsGrid.innerHTML = items.map(n => {
      const impactPillClass =
        n.impact === 'alto' ? (n.sentiment === 'positive' ? 'signal-positive' : 'signal-negative')
        : n.impact === 'medio' ? (n.sentiment === 'positive' ? 'signal-info' : 'signal-warn')
        : 'signal-neutral';
      const impactLabel =
        n.impact === 'alto' ? (n.sentiment === 'positive' ? 'Impacto alto · positivo' : 'Impacto alto · negativo')
        : n.impact === 'medio' ? (n.sentiment === 'positive' ? 'Impacto medio · positivo' : 'Impacto medio · alerta')
        : 'Bajo · no accionable';
      const href = n.url && n.url !== '#' ? n.url : null;
      const tag = href ? 'a' : 'div';
      const attrs = href ? `href="${n.url}" target="_blank" rel="noopener"` : '';
      return `
        <${tag} class="news-card" ${attrs}>
          <div class="news-meta">
            <span class="news-source">${n.source}</span>
            <span class="signal-pill ${impactPillClass}">${impactLabel}</span>
          </div>
          <div class="news-title">${n.title}</div>
          <div class="news-desc">${n.desc}</div>
        </${tag}>
      `;
    }).join('');
  }
  renderNews('todos');

  // Chips
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      renderNews(chip.dataset.filter);
    });
  });

  // ------------ Portfolio table ------------
  const positions = data.portfolio.positions.slice().sort((a, b) => b.weight - a.weight);
  const maxWeight = Math.max(...positions.map(p => p.weight));
  const tbody = document.getElementById('portfolioBody');
  tbody.innerHTML = positions.map(p => {
    const isAapl = p.ticker === 'AAPL';
    const w = (p.weight / maxWeight * 100).toFixed(1);
    return `
      <tr class="${isAapl ? 'is-aapl' : ''}">
        <td><span class="tk">${p.ticker}</span></td>
        <td><span class="cat">${p.category}</span></td>
        <td class="num">${p.weight.toFixed(2)}%</td>
        <td class="num"><span class="weight-bar"><span class="weight-fill ${isAapl ? 'is-aapl' : ''}" style="width:${w}%"></span></span></td>
      </tr>
    `;
  }).join('');

  // ------------ Tabs ------------
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.tab;
      document.querySelectorAll('.tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      document.getElementById('panel-' + id).classList.add('active');
      // Build chart lazily when tab opens
      if (id === 'tecnico') {
        setTimeout(buildChart, 30);
      }
    });
  });

  // Build chart proactively too (in case user opens technical first via URL)
  // Build after a short tick once layout settles
  setTimeout(() => {
    // only build if technical panel becomes visible at any point; safe to pre-build
    buildChart();
  }, 100);

  // ------------ Tooltip on KPI hover ------------
  const tip = document.getElementById('tooltip');
  let tipShowEl = null;
  document.querySelectorAll('[data-tip]').forEach(el => {
    el.addEventListener('mouseenter', (e) => {
      tipShowEl = el;
      tip.textContent = el.getAttribute('data-tip');
      tip.hidden = false;
      requestAnimationFrame(() => tip.setAttribute('aria-visible', 'true'));
    });
    el.addEventListener('mousemove', (e) => {
      if (tipShowEl !== el) return;
      const x = Math.min(e.clientX + 14, window.innerWidth - 300);
      const y = Math.min(e.clientY + 14, window.innerHeight - 80);
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
    });
    el.addEventListener('mouseleave', () => {
      tipShowEl = null;
      tip.setAttribute('aria-visible', 'false');
      setTimeout(() => { if (!tipShowEl) tip.hidden = true; }, 160);
    });
  });

})();
