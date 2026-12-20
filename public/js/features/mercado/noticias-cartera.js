(() => {
  // Pestaña "Noticias": noticias recientes de las acciones de tu portafolio, separadas por acción
  const panel = document.getElementById('panel-noticias');
  if (!panel) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'css/views/noticias-cartera.css';
  document.head.appendChild(lk);

  const TZ = 'America/Caracas';
  const fFecha = new Intl.DateTimeFormat('es-VE', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
  const fHora = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true });
  const limpiar = (s) => s.replace(/[\u202f\u00a0\s]+/g, ' ').replace(/\./g, '');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function hace(iso) {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'hace instantes';
    if (s < 3600) return 'hace ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'hace ' + Math.floor(s / 3600) + ' h';
    return 'hace ' + Math.floor(s / 86400) + ' d';
  }

  async function api(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar la información.');
    return d;
  }

  // El contenido anterior (noticias de ejemplo de AAPL) se oculta, no se borra
  Array.from(panel.children).forEach((c) => { c.style.display = 'none'; });

  const raiz = el('div', 'nc-wrap');
  raiz.innerHTML = `
    <div class="card nc-head">
      <div>
        <h2>Noticias de tu portafolio</h2>
        <div class="muted small" id="ncSub">Las 12 noticias más recientes de cada acción que agregaste</div>
      </div>
      <div class="nc-live">
        <span class="nc-dot"></span><span class="nc-live-t" id="ncEstadoTxt">Conectando…</span>
        <button type="button" class="nc-refresh" id="ncRefresh">Actualizar</button>
      </div>
    </div>
    <div class="nc-chips" id="ncChips" role="tablist" aria-label="Filtrar por acción"></div>
    <div class="card nc-estado" id="ncEstado" hidden></div>
    <div id="ncSecciones"></div>`;
  panel.appendChild(raiz);
  const $ = (id) => raiz.querySelector('#' + id);

  const st = { id: null, datos: null, filtro: 'todas', cargando: false, ultimo: 0 };

  function estado(titulo, texto, accion) {
    const e = $('ncEstado'); e.hidden = false; e.innerHTML = '';
    $('ncSecciones').innerHTML = ''; $('ncChips').innerHTML = '';
    e.appendChild(el('div', 'nc-estado-t', titulo));
    e.appendChild(el('div', 'nc-estado-p', texto));
    if (accion) { const b = el('button', 'nc-btn', accion.texto); b.type = 'button'; b.addEventListener('click', accion.fn); e.appendChild(b); }
  }

  function chips() {
    const cont = $('ncChips'); cont.innerHTML = '';
    const grupos = st.datos.grupos;
    const total = grupos.reduce((a, g) => a + g.items.length, 0);
    const mk = (id, texto, n) => {
      const b = el('button', 'nc-chip' + (st.filtro === id ? ' active' : ''));
      b.type = 'button'; b.setAttribute('role', 'tab'); b.append(texto);
      b.appendChild(el('span', 'nc-count', String(n)));
      b.addEventListener('click', () => { st.filtro = id; chips(); secciones(); });
      cont.appendChild(b);
    };
    mk('todas', 'Todas', total);
    grupos.forEach((g) => mk(g.simbolo, g.simbolo, g.items.length));
  }

  function tarjeta(it) {
    const a = el('a', 'nc-item'); a.href = it.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    const top = el('div', 'nc-top');
    top.appendChild(el('span', 'nc-medio', it.medio));
    top.appendChild(el('span', 'nc-lang', it.idioma === 'es' ? 'ES' : 'EN'));
    top.appendChild(el('span', 'nc-hace', hace(it.fecha)));
    a.appendChild(top);
    a.appendChild(el('div', 'nc-titulo', it.titulo));
    a.appendChild(el('div', 'nc-fecha', limpiar(fFecha.format(new Date(it.fecha)))));
    return a;
  }

  function secciones() {
    const cont = $('ncSecciones'); cont.innerHTML = '';
    const grupos = st.datos.grupos.filter((g) => st.filtro === 'todas' || g.simbolo === st.filtro);
    grupos.forEach((g) => {
      const sec = el('section', 'card nc-seccion');
      const head = el('div', 'nc-sec-head');
      const id = el('div', 'nc-sec-id');
      id.appendChild(el('span', 'nc-badge', g.simbolo));
      const t = el('div');
      t.appendChild(el('h3', 'nc-sec-t', 'Noticias de ' + g.nombre));
      t.appendChild(el('div', 'muted small', g.items.length + (g.items.length === 1 ? ' noticia reciente' : ' noticias recientes')));
      id.appendChild(t);
      head.appendChild(id);
      sec.appendChild(head);
      if (g.error) sec.appendChild(el('div', 'nc-vacio nc-bad', 'No se pudieron obtener las noticias de ' + g.nombre + ' en este momento. Se reintentará automáticamente.'));
      else if (!g.items.length) sec.appendChild(el('div', 'nc-vacio', 'No hay noticias recientes de ' + g.nombre + ' en los últimos 30 días.'));
      else {
        const grid = el('div', 'nc-grid');
        g.items.forEach((it) => grid.appendChild(tarjeta(it)));
        sec.appendChild(grid);
      }
      cont.appendChild(sec);
    });
  }

  async function elegirId() {
    const s = document.querySelector('.pt-select');
    if (s && s.value) return Number(s.value);
    const d = await api('/api/mis-portafolios');
    const p = (d.portafolios || []).find((x) => x.activos > 0);
    return p ? p.id : null;
  }

  async function cargar(forzar, silencioso) {
    if (st.cargando) return;
    if (!forzar && Date.now() - st.ultimo < 60000) return;
    st.cargando = true;
    const btn = $('ncRefresh'); btn.disabled = true;
    try {
      if (!silencioso || !st.datos) { $('ncEstadoTxt').textContent = 'Actualizando…'; }
      const id = await elegirId();
      if (!id) {
        st.datos = null;
        $('ncEstadoTxt').textContent = 'Sin portafolio';
        estado('Aún no tienes acciones en tu portafolio', 'Crea un portafolio y agrega tus acciones para ver aquí sus noticias más recientes.',
          { texto: '+ Crear portafolio', fn: () => document.dispatchEvent(new CustomEvent('portfolio:create')) });
        return;
      }
      const cambio = id !== st.id;
      st.id = id;
      const d = await api('/api/portafolios/' + id + '/noticias');
      st.datos = d; st.ultimo = Date.now();
      if (cambio || !d.grupos.some((g) => g.simbolo === st.filtro)) st.filtro = 'todas';
      if (!d.grupos.length) { estado('Este portafolio no tiene acciones', 'Agrega acciones para ver sus noticias.'); return; }
      $('ncEstado').hidden = true;
      chips(); secciones();
      $('ncEstadoTxt').textContent = 'En vivo · Actualizado ' + fHora.format(new Date(d.actualizado)).replace(/[\u202f\u00a0\s]+/g, '');
      $('ncSub').textContent = 'Las ' + d.porAccion + ' noticias más recientes de cada acción de tu portafolio · ' + d.fuentes;
    } catch (e) {
      $('ncEstadoTxt').textContent = st.datos ? 'Sin conexión · mostrando las últimas noticias' : 'No se pudo conectar';
      if (!st.datos) estado('No se pudieron cargar las noticias', e.message, { texto: 'Reintentar', fn: () => cargar(true) });
    } finally { btn.disabled = false; st.cargando = false; }
  }

  $('ncRefresh').addEventListener('click', () => cargar(true));
  const tab = document.querySelector('.tab[data-tab="noticias"]');
  if (tab) tab.addEventListener('click', () => cargar(false));
  document.addEventListener('change', (e) => { if (e.target && e.target.matches && e.target.matches('.pt-select') && panel.classList.contains('active')) cargar(true); });
  document.addEventListener('portfolio:create', () => { st.ultimo = 0; });
  // Se actualizan solas cada 5 minutos mientras estás viendo la pestaña
  setInterval(() => { if (!document.hidden && panel.classList.contains('active')) cargar(true, true); }, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && panel.classList.contains('active')) cargar(false, true); });
  if (panel.classList.contains('active')) cargar(true);
})();
