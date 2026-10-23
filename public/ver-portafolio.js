(() => {
  // Resumen: si ya tienes un portafolio, el botón pasa a "Ver portafolio" y se puede consultar todo lo guardado.
  const btn = document.getElementById('btnCrearPortafolio');
  const panels = document.querySelectorAll('.tab-panel');
  if (!btn || !panels.length) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'ver-portafolio.css';
  document.head.appendChild(lk);

  const TZ = 'America/Caracas';
  const PERIODOS = { '3-5': 'De 3 a 5 años', '5-7': 'De 5 a 7 años', '7-10': 'De 7 a 10 años' };
  const st = { lista: [], tiene: false, id: null, cargando: false };

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const usd = (n) => '$' + Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const acc = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-VE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');

  async function api(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar la información.');
    return d;
  }

  // ---------- Botones de Resumen ----------
  const otro = el('button', 'btn-portfolio btn-portfolio-ghost', '+ Crear otro portafolio');
  otro.type = 'button'; otro.hidden = true; otro.id = 'btnCrearOtroPortafolio';
  btn.insertAdjacentElement('afterend', otro);

  function aplicarEstado() {
    btn.textContent = st.tiene ? 'Ver portafolio' : '+ Crear portafolio';
    otro.hidden = !st.tiene;
  }

  // Un portafolio se considera creado si ya tiene activos o ya se eligió un modo (los borradores a medias no cuentan)
  async function refrescar() {
    if (st.cargando) return;
    st.cargando = true;
    try {
      const d = await api('/api/mis-portafolios');
      st.lista = (d.portafolios || []).filter((p) => p.activos > 0 || p.modo);
      st.tiene = st.lista.length > 0;
    } catch (_) { /* si falla, el botón conserva su estado anterior */ }
    finally { st.cargando = false; aplicarEstado(); }
  }

  // ---------- Vista "Ver portafolio" ----------
  const panel = el('section', 'tab-panel');
  panel.id = 'panel-ver-portafolio';
  panel.setAttribute('role', 'tabpanel');
  panel.innerHTML = `
    <div class="vp-wrap">
      <div class="vp-top">
        <button type="button" class="vp-back" id="vpVolver">← Volver al inicio</button>
        <div class="vp-selwrap" id="vpSelWrap" hidden>
          <span class="vp-sel-label">Portafolio</span>
          <select class="vp-select" id="vpSelect" aria-label="Elegir portafolio"></select>
        </div>
      </div>
      <div id="vpContenido"></div>
    </div>`;
  panels[panels.length - 1].insertAdjacentElement('afterend', panel);
  const $ = (id) => panel.querySelector('#' + id);

  function mostrarPanel() {
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    document.querySelectorAll('.tab').forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
    panel.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const irAResumen = () => { const t = document.querySelector('.tab[data-tab="resumen"]'); if (t) t.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  function tile(label, valor, extra) {
    const t = el('div', 'vp-tile' + (extra ? ' ' + extra : ''));
    t.appendChild(el('div', 'vp-tile-l', label));
    t.appendChild(el('div', 'vp-tile-v', valor));
    return t;
  }

  function renderDetalle(d, ordinal) {
    const cont = $('vpContenido'); cont.innerHTML = '';
    const p = d.portafolio;

    // Encabezado
    const head = el('div', 'vp-card vp-head');
    head.appendChild(el('div', 'vp-eyebrow', 'Mi portafolio'));
    head.appendChild(el('h1', 'vp-title', 'Portafolio ' + ordinal));
    head.appendChild(el('div', 'vp-sub', 'Creado el ' + fecha(p.creado_en) + ' · Última actualización ' + fecha(p.actualizado_en)));
    cont.appendChild(head);

    // Perfil: lo que respondiste al crearlo
    const perfil = el('div', 'vp-card');
    perfil.appendChild(el('h2', 'vp-h2', 'Perfil del portafolio'));
    const g = el('div', 'vp-tiles');
    g.appendChild(tile('Motivo por el cual creaste este portafolio', p.motivo, 'wide'));
    g.appendChild(tile('Periodo de tiempo (horizonte de inversión)', PERIODOS[p.periodo] || p.periodo));
    g.appendChild(tile('Riesgo a tolerar por acción', p.riesgo + '%'));
    const modo = el('div', 'vp-tile');
    modo.appendChild(el('div', 'vp-tile-l', 'Modo en el que ingresaste'));
    const mv = el('div', 'vp-tile-v');
    if (p.modo === 'A1') { mv.appendChild(el('span', 'vp-modo vp-a1', 'A1')); mv.appendChild(document.createTextNode(' Modo IA')); }
    else if (p.modo === 'B1') { mv.appendChild(el('span', 'vp-modo vp-b1', 'B1')); mv.appendChild(document.createTextNode(' Añadir activos')); }
    else mv.textContent = '—';
    modo.appendChild(mv);
    g.appendChild(modo);
    perfil.appendChild(g);
    cont.appendChild(perfil);

    // Activos y compras
    const lotes = d.lotes || [];
    const porSim = {};
    lotes.forEach((l) => { (porSim[l.simbolo] = porSim[l.simbolo] || []).push(l); });
    const totalInvertido = lotes.reduce((a, l) => a + Number(l.monto), 0);

    const act = el('div', 'vp-card');
    act.appendChild(el('h2', 'vp-h2', 'Activos y compras'));
    const res = el('div', 'vp-resumen');
    res.appendChild(tile('Activos', String(d.activos.length)));
    res.appendChild(tile('Lotes de compra', String(lotes.length)));
    res.appendChild(tile('Total invertido', usd(totalInvertido)));
    act.appendChild(res);

    if (!d.activos.length) {
      act.appendChild(el('div', 'vp-vacio', p.modo === 'A1'
        ? 'Elegiste el Modo IA (A1). Esta sección está en construcción: aún no hay activos guardados.'
        : 'Este portafolio todavía no tiene activos guardados.'));
    }

    d.activos.forEach((a) => {
      const ls = (porSim[a.simbolo] || []).slice().sort((x, y) => x.lote - y.lote);
      const inv = ls.reduce((s, l) => s + Number(l.monto), 0);
      const cant = ls.reduce((s, l) => s + Number(l.cantidad), 0);
      const card = el('div', 'vp-tk');
      const th = el('div', 'vp-tk-head');
      const id = el('div', 'vp-tk-id');
      id.appendChild(el('span', 'vp-tk-badge', a.simbolo));
      const nm = el('div');
      nm.appendChild(el('div', 'vp-tk-name', a.nombre || a.simbolo));
      nm.appendChild(el('div', 'vp-tk-sum', ls.length ? (ls.length + (ls.length === 1 ? ' lote' : ' lotes') + ' · ' + usd(inv) + ' invertidos · ' + acc(cant) + ' acciones' + (cant > 0 ? ' · precio promedio ' + usd(inv / cant) : '')) : 'Sin compras registradas'));
      id.appendChild(nm);
      th.appendChild(id);
      if (a.bolsa) th.appendChild(el('span', 'vp-tag', a.bolsa));
      card.appendChild(th);

      if (ls.length) {
        const cab = el('div', 'vp-lote vp-lote-cab');
        ['Lote', 'Fecha de compra', 'Precio unitario', 'Dinero invertido', 'Acciones'].forEach((t) => cab.appendChild(el('span', null, t)));
        card.appendChild(cab);
        ls.forEach((l) => {
          const r = el('div', 'vp-lote');
          const c = (rot, v, cls) => { const x = el('div', 'vp-lf'); x.appendChild(el('span', 'vp-lf-l', rot)); x.appendChild(el('span', 'vp-lf-v' + (cls ? ' ' + cls : ''), v)); return x; };
          r.appendChild(c('Lote', '#' + l.lote, 'vp-n'));
          r.appendChild(c('Fecha de compra', fecha(l.fecha_compra)));
          r.appendChild(c('Precio unitario', usd(l.precio)));
          r.appendChild(c('Dinero invertido', usd(l.monto)));
          r.appendChild(c('Acciones', acc(l.cantidad), 'vp-acc'));
          card.appendChild(r);
        });
      }
      act.appendChild(card);
    });
    cont.appendChild(act);

    // Accesos
    const pie = el('div', 'vp-actions');
    const graf = el('button', 'vp-btn vp-btn-primary', 'Ver gráficos y análisis'); graf.type = 'button';
    graf.addEventListener('click', () => { const t = document.querySelector('.tab[data-tab="portafolio"]'); if (t) t.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    const nuevo = el('button', 'vp-btn vp-btn-ghost', '+ Crear otro portafolio'); nuevo.type = 'button';
    nuevo.addEventListener('click', () => abrirAviso());
    pie.appendChild(nuevo); pie.appendChild(graf);
    cont.appendChild(pie);
  }

  async function cargarDetalle(id) {
    const cont = $('vpContenido');
    cont.innerHTML = '';
    cont.appendChild(el('div', 'vp-card vp-cargando', 'Cargando tu portafolio…'));
    try {
      const d = await api('/api/portafolios/' + id);
      const idx = st.lista.findIndex((p) => p.id === id);
      renderDetalle(d, st.lista.length - (idx < 0 ? 0 : idx));
    } catch (e) {
      cont.innerHTML = '';
      const c = el('div', 'vp-card vp-error');
      c.appendChild(el('div', 'vp-error-t', 'No se pudo cargar el portafolio'));
      c.appendChild(el('div', 'vp-sub', e.message));
      const b = el('button', 'vp-btn vp-btn-primary', 'Reintentar'); b.type = 'button';
      b.addEventListener('click', () => cargarDetalle(id));
      c.appendChild(b); cont.appendChild(c);
    }
  }

  async function abrirVer() {
    mostrarPanel();
    await refrescar();
    if (!st.lista.length) { irAResumen(); return; }
    const sel = $('vpSelect'); sel.innerHTML = '';
    st.lista.forEach((p, i) => {
      const o = el('option', null, 'Portafolio ' + (st.lista.length - i) + ' · ' + fecha(p.creado_en));
      o.value = String(p.id); sel.appendChild(o);
    });
    if (!st.id || !st.lista.some((p) => p.id === st.id)) st.id = st.lista[0].id;
    sel.value = String(st.id);
    $('vpSelWrap').hidden = st.lista.length < 2;
    cargarDetalle(st.id);
  }

  $('vpSelect').addEventListener('change', (e) => { st.id = Number(e.target.value); cargarDetalle(st.id); });
  $('vpVolver').addEventListener('click', irAResumen);

  // ---------- Aviso al crear otro portafolio ----------
  const modal = el('div', 'vp-modal');
  modal.hidden = true;
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'vpModalT');
  modal.innerHTML = `
    <div class="vp-mcard">
      <div class="vp-micon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
      </div>
      <h3 id="vpModalT">A continuación vas a crear un nuevo portafolio</h3>
      <p id="vpModalP"></p>
      <div class="vp-mactions">
        <button type="button" class="vp-btn vp-btn-primary" id="vpIr">Acceder a mi portafolio</button>
        <button type="button" class="vp-btn vp-btn-ghost" id="vpNuevo">Crear nuevo portafolio</button>
      </div>
      <button type="button" class="vp-mcerrar" id="vpCerrar">Cancelar</button>
    </div>`;
  document.body.appendChild(modal);

  const cerrarAviso = () => { modal.hidden = true; };
  function abrirAviso() {
    const n = st.lista.length;
    modal.querySelector('#vpModalP').textContent = n > 1
      ? 'Ya tienes ' + n + ' portafolios creados anteriormente. ¿Quieres acceder a ellos?'
      : 'Ya tienes uno anteriormente. ¿Quieres acceder a él?';
    modal.hidden = false;
    modal.querySelector('#vpIr').focus();
  }
  modal.querySelector('#vpIr').addEventListener('click', () => { cerrarAviso(); abrirVer(); });
  modal.querySelector('#vpNuevo').addEventListener('click', () => { cerrarAviso(); document.dispatchEvent(new CustomEvent('portfolio:create')); });
  modal.querySelector('#vpCerrar').addEventListener('click', cerrarAviso);
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrarAviso(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrarAviso(); });

  // ---------- Conexión con los botones ----------
  // Si ya hay portafolio, el botón principal abre "Ver portafolio" en lugar de crear uno nuevo
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#btnCrearPortafolio');
    if (!b || !st.tiene) return;
    e.stopImmediatePropagation(); e.preventDefault();
    abrirVer();
  }, true);
  otro.addEventListener('click', abrirAviso);

  // Se actualiza al volver a Resumen (por ejemplo, justo después de guardar un portafolio)
  const tabResumen = document.querySelector('.tab[data-tab="resumen"]');
  if (tabResumen) tabResumen.addEventListener('click', () => setTimeout(refrescar, 300));
  refrescar();
})();
