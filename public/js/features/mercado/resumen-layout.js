(() => {
  // Resumen: tasa BCV bajo "Mi cuenta", últimas 5 compras y sentimiento del mercado abajo a la derecha
  const hero = document.getElementById('heroCard');
  if (!hero) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet'; lk.href = 'css/views/resumen-layout.css';
  document.head.appendChild(lk);

  const TZ = 'America/Caracas';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const usd = (n) => '$' + Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const acc = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  const fecha = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return d + '/' + m + '/' + y; };

  async function api(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar la información.');
    return d;
  }

  // ---------- 1) Columna izquierda: "Mi cuenta" + tasa oficial BCV debajo ----------
  const user = hero.querySelector('.hero-user');
  const fx = document.querySelector('.fx-row');
  if (user) {
    const izq = el('div', 'rl-left');
    hero.insertBefore(izq, user);
    izq.appendChild(user);
    if (fx) izq.appendChild(fx);
  }

  // ---------- 2) Columna derecha de abajo: últimas 5 compras + sentimiento ----------
  const sent = document.querySelector('.sent-card');
  let sub, lista;
  if (sent && sent.parentElement) {
    const col = el('div', 'rl-right');
    sent.parentElement.insertBefore(col, sent);

    const card = el('section', 'card rl-compras');
    card.innerHTML = `
      <div class="card-head">
        <div><h2>Últimas 5 compras</h2><div class="muted small" id="rlSub">De tu portafolio</div></div>
      </div>
      <div class="rl-list" id="rlList" aria-live="polite"></div>`;
    col.appendChild(card);
    col.appendChild(sent);
    sub = card.querySelector('#rlSub');
    lista = card.querySelector('#rlList');
  }

  function mensaje(titulo, texto) {
    if (!lista) return;
    lista.innerHTML = '';
    const v = el('div', 'rl-vacio');
    v.appendChild(el('div', 'rl-vacio-t', titulo));
    v.appendChild(el('div', 'rl-vacio-p', texto));
    lista.appendChild(v);
  }

    let seq = 0, ultimoId = null, ultimaVez = 0;
  async function resolverId() {
    for (let i = 0; i < 12; i++) {
      const S = window.TEG_SEL;
      if (S && S.id) return S.id;
      await new Promise((ok) => setTimeout(ok, 250));
    }
    try {
      const d = await api('/api/portafolios-lista');
      const p = (d.portafolios || []).find((x) => x.lotes > 0) || (d.portafolios || [])[0];
      return p ? p.id : null;
    } catch (_) { return null; }
  }
  async function cargar(forzar) {
    if (!lista) return;
    const id = await resolverId();
    const S = window.TEG_SEL;
    if (!id) { ultimoId = null; sub.textContent = 'De tu portafolio'; mensaje('Aún no tienes compras registradas', 'Cuando guardes un portafolio, aquí verás tus últimas 5 compras.'); return; }
    if (!forzar && id === ultimoId && Date.now() - ultimaVez < 4000) return;
    const tok = ++seq;
    ultimoId = id; ultimaVez = Date.now();
    const item = S && S.lista.find((p) => p.id === id);
    sub.textContent = item ? S.etiqueta(item) : 'De tu portafolio';
    try {
      const d = await api('/api/portafolios/' + id + '/ultimas-compras');
      if (tok !== seq) return;
      if (!d.items.length) { mensaje('Sin compras registradas', 'Este portafolio no tiene compras guardadas. Ábrelo en Portafolio y completa el detalle de compras.'); return; }
      lista.innerHTML = '';
      d.items.forEach((c) => {
        const row = el('div', 'rl-row');
        row.title = 'Precio unitario: ' + usd(c.precio) + ' · Lote #' + c.lote;
        row.appendChild(el('div', 'rl-tk', c.simbolo));
        const mid = el('div', 'rl-mid');
        mid.appendChild(el('div', 'rl-nombre', c.nombre));
        mid.appendChild(el('div', 'rl-fecha', fecha(c.fecha)));
        row.appendChild(mid);
        const val = el('div', 'rl-val');
        val.appendChild(el('div', 'rl-costo', usd(c.monto)));
        val.appendChild(el('div', 'rl-cant', acc(c.cantidad) + (Number(c.cantidad) === 1 ? ' acción' : ' acciones')));
        row.appendChild(val);
        lista.appendChild(row);
      });
    } catch (e) {
      if (tok !== seq) return;
      mensaje('No se pudieron cargar las compras', e.message);
    }
  }

  document.addEventListener('teg:portafolio', () => cargar(true));
  document.addEventListener('teg:lista', () => cargar(false));
  const tabResumen = document.querySelector('.tab[data-tab="resumen"]');
  if (tabResumen) tabResumen.addEventListener('click', () => cargar(true));
  mensaje('Cargando compras…', 'Un momento.');
  cargar(true);
})();
