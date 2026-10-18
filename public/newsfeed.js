(() => {
  const list = document.getElementById('signalList');
  if (!list) return;
  const card = list.closest('.card');
  if (!card) return;

  const h2 = card.querySelector('.card-head h2');
  const hint = card.querySelector('.card-head .muted');
  if (h2) h2.textContent = 'Noticias del Mercado';
  if (hint) hint.remove();
  list.style.display = 'none';

  const TZ = 'America/Caracas';
  const fDia = new Intl.DateTimeFormat('es-VE', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
  const fHora = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true });
  const fHoraSeg = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  const sinEsp = (s) => s.replace(/[\u202f\u00a0\s]+/g, '');
  const fmtFecha = (d) => `${fDia.format(d).replace('.', '')}, ${sinEsp(fHora.format(d))}`;

  const CATS = [['todas', 'Todas'], ['mercado', 'Mercado'], ['acciones', 'Acciones'], ['inversiones', 'Inversiones'], ['venezuela', 'Venezuela']];
  const ETIQ = { mercado: 'MERCADO', acciones: 'ACCIONES', inversiones: 'INVERSIONES', venezuela: 'VENEZUELA' };

  const root = document.createElement('div');
  root.className = 'nf';
  root.innerHTML = `
    <div class="nf-bar">
      <div class="nf-live"><span class="nf-dot"></span><span class="nf-live-text" id="nfStatus">Conectando…</span></div>
      <button type="button" class="nf-refresh" id="nfRefresh" aria-label="Actualizar noticias">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
        Actualizar
      </button>
    </div>
    <div class="nf-filters" id="nfFilters" role="tablist"></div>
    <div class="nf-list" id="nfList" aria-live="polite"></div>`;
  card.appendChild(root);

  const $ = (id) => root.querySelector('#' + id);
  const state = { cat: 'todas', data: null, loading: false };

  const el = (tagName, cls, text) => { const e = document.createElement(tagName); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function renderFilters() {
    const cont = $('nfFilters'); cont.innerHTML = '';
    CATS.forEach(([id, nombre]) => {
      const n = state.data ? (id === 'todas' ? state.data.items.length : state.data.items.filter((i) => i.categoria === id).length) : 0;
      const b = el('button', 'nf-chip' + (state.cat === id ? ' active' : ''));
      b.type = 'button'; b.append(nombre);
      if (state.data) b.append(el('span', 'nf-count', String(n)));
      b.addEventListener('click', () => { state.cat = id; renderFilters(); renderList(); });
      cont.appendChild(b);
    });
  }

  function hace(d) {
    const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (s < 60) return 'hace instantes';
    if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
    if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
    return `hace ${Math.floor(s / 86400)} d`;
  }

  const pin = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';
  const clock = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
  const build = tpl => { const t = document.createElement('template'); t.innerHTML = tpl; return t.content; };

  function renderList() {
    const cont = $('nfList'); cont.innerHTML = '';
    if (!state.data) return;
    const items = state.data.items.filter((i) => state.cat === 'todas' || i.categoria === state.cat);
    if (!items.length) { cont.appendChild(el('div', 'nf-empty', 'No hay noticias recientes en esta categoría por ahora.')); return; }
    items.forEach((n) => {
      const d = new Date(n.fecha);
      const a = el('a', 'nf-item'); a.href = n.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      const top = el('div', 'nf-top');
      top.appendChild(el('span', 'nf-tag nf-tag-' + n.categoria, ETIQ[n.categoria] || n.categoria.toUpperCase()));
      n.empresas.forEach((e) => top.appendChild(el('span', 'nf-co', e)));
      a.appendChild(top);
      a.appendChild(el('div', 'nf-title', n.titulo));
      const meta = el('div', 'nf-meta');
      meta.appendChild(el('span', 'nf-src', n.medio));
      const lug = el('span', 'nf-chipmeta'); lug.appendChild(build(pin)); lug.append(n.lugar); meta.appendChild(lug);
      const fe = el('span', 'nf-chipmeta'); fe.appendChild(build(clock)); fe.append(`${fmtFecha(d)} · ${hace(d)}`); meta.appendChild(fe);
      a.appendChild(meta);
      cont.appendChild(a);
    });
  }

  function skeleton() {
    const cont = $('nfList'); cont.innerHTML = '';
    for (let i = 0; i < 4; i++) cont.appendChild(el('div', 'nf-skel'));
  }

  async function cargar(manual) {
    if (state.loading) return; state.loading = true;
    const btn = $('nfRefresh'); btn.disabled = true;
    if (!state.data) skeleton();
    try {
      const r = await fetch('/api/news', { credentials: 'same-origin' });
      if (r.status === 401) { window.location.replace('/login'); return; }
      if (!r.ok) throw new Error('fallo');
      state.data = await r.json();
      $('nfStatus').textContent = `En vivo · Actualizado ${sinEsp(fHoraSeg.format(new Date()))}`;
      root.classList.remove('nf-error');
      renderFilters(); renderList();
    } catch (_) {
      $('nfStatus').textContent = state.data ? 'Sin conexión · mostrando últimas noticias' : 'No se pudo conectar con las fuentes';
      root.classList.add('nf-error');
      if (!state.data) {
        const cont = $('nfList'); cont.innerHTML = '';
        cont.appendChild(el('div', 'nf-empty', 'No pudimos obtener las noticias en este momento. Pulsa "Actualizar" para reintentar.'));
      }
    } finally { state.loading = false; btn.disabled = false; }
  }

  $('nfRefresh').addEventListener('click', () => cargar(true));
  renderFilters();
  cargar();
  setInterval(() => { if (!document.hidden) cargar(); }, 60000);
  setInterval(() => { if (state.data && !document.hidden) renderList(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
})();
