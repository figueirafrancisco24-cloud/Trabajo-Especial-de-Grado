(() => {
  // ---------- Título de noticias en MAYÚSCULA ----------
  const nh = document.querySelector('#signalList');
  const newsTitle = nh && nh.closest('.card') && nh.closest('.card').querySelector('.card-head h2');
  if (newsTitle) {
    newsTitle.style.textTransform = 'uppercase';
    newsTitle.style.letterSpacing = '0.1em';
    newsTitle.style.fontSize = '14px';
    newsTitle.style.fontWeight = '700';
  }

  // ---------- Sentimiento del mercado ----------
  const anchor = document.querySelector('.upside-note');
  if (!anchor) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'sentimiento.css';
  document.head.appendChild(lk);

  const box = document.createElement('div');
  box.className = 'sent-box';
  box.innerHTML = `
    <div class="sent-head">
      <span class="sent-title">Sentimiento del mercado</span>
      <span class="muted tiny" id="sentMeta">Cargando…</span>
    </div>
    <div class="sent-main">
      <div class="sent-score" id="sentScore">—</div>
      <div class="sent-info">
        <span class="sent-pill sent-neutral" id="sentPill">—</span>
        <div class="muted small" id="sentDetail">Obteniendo datos…</div>
      </div>
    </div>
    <div class="sent-meter">
      <div class="sent-track"><span class="sent-marker" id="sentMarker"></span></div>
      <div class="sent-scale"><span>Bearish</span><span>Neutral</span><span>Bullish</span></div>
    </div>
    <div class="sent-hist" id="sentHist"></div>`;
  anchor.insertAdjacentElement('afterend', box);

  // El contenido anterior del cuadro (Consenso de analistas) se OCULTA, no se borra:
  // app.js sigue usando sus elementos internos.
  const card = anchor.closest('.card');
  if (card) {
    card.classList.add('sent-card');
    Array.from(card.children).forEach((c) => { if (c !== box) c.style.display = 'none'; });
  }

  const $ = (id) => box.querySelector('#' + id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const TONOS = { bullish: 'Bullish', neutral: 'Neutral', bearish: 'Bearish' };
  const RATING = { 'extreme fear': 'Miedo extremo', 'fear': 'Miedo', 'neutral': 'Neutral', 'greed': 'Codicia', 'extreme greed': 'Codicia extrema' };
  const tonoDe = (s) => (s < 45 ? 'bearish' : s <= 55 ? 'neutral' : 'bullish');

  const hora = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Caracas', hour: 'numeric', minute: '2-digit', hour12: true });

  function render(d) {
    const t = d.tono || tonoDe(d.score);
    $('sentScore').textContent = d.score;
    $('sentScore').className = 'sent-score sent-' + t;
    $('sentPill').textContent = TONOS[t];
    $('sentPill').className = 'sent-pill sent-' + t;
    const detalle = RATING[d.rating] || '';
    $('sentDetail').textContent = (t === 'bullish' ? 'El mercado muestra apetito por comprar' : t === 'bearish' ? 'El mercado muestra presión de venta' : 'El mercado se mantiene equilibrado') + (detalle ? ' · ' + detalle : '');
    $('sentMarker').style.left = Math.max(2, Math.min(98, d.score)) + '%';
    $('sentMeta').textContent = (d.desactualizado ? 'Datos anteriores · ' : '') + 'Fuente: CNN · ' + hora.format(new Date(d.consultado)).replace(/[\u202f\u00a0\s]+/g, '');

    const hist = $('sentHist'); hist.innerHTML = '';
    [['Cierre previo', d.cierrePrevio], ['Hace 1 semana', d.semana], ['Hace 1 mes', d.mes]].forEach(([label, v]) => {
      const c = el('div');
      c.appendChild(el('div', 'h-label', label));
      c.appendChild(el('div', 'h-val' + (v == null ? '' : ' sent-' + tonoDe(v)), v == null ? '—' : String(v)));
      hist.appendChild(c);
    });
  }

  async function cargar() {
    try {
      const r = await fetch('/api/mercado/sentimiento', { credentials: 'same-origin' });
      if (r.status === 401) { window.location.replace('/login'); return; }
      if (!r.ok) throw new Error('fallo');
      render(await r.json());
    } catch (_) {
      if ($('sentScore').textContent === '—') $('sentDetail').textContent = 'No se pudo obtener el sentimiento ahora. Se reintentará automáticamente.';
      $('sentMeta').textContent = 'Sin conexión';
    }
  }

  cargar();
  setInterval(() => { if (!document.hidden) cargar(); }, 10 * 60 * 1000);
})();
