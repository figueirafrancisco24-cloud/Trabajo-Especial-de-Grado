(() => {
  // Resumen: "Ver portafolio" / "Crear otro portafolio".
  // Portafolio → sub-pestaña "Información": todo lo guardado, nombre editable y eliminar portafolio.
  const panelP = document.getElementById('panel-portafolio');
  const tabs = panelP && panelP.querySelector('.ptabs');
  if (!panelP || !tabs) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet'; lk.href = 'ver-portafolio.css';
  document.head.appendChild(lk);

  const TZ = 'America/Caracas';
  const PERIODOS = { '3-5': 'De 3 a 5 años', '5-7': 'De 5 a 7 años', '7-10': 'De 7 a 10 años' };
  const btn = document.getElementById('btnCrearPortafolio');
  const SEL = () => window.TEG_SEL;
  const st = { tiene: false, cargando: false, sucio: true };

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const usd = (n) => '$' + Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const acc = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-VE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
  const fechaCorta = (iso) => { if (!iso) return '—'; const s = String(iso).slice(0, 10).split('-'); return s[2] + '/' + s[1] + '/' + s[0]; };

  async function api(url, method, body) {
    const r = await fetch(url, {
      method: method || 'GET', credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo completar la acción.');
    return d;
  }

  // ---------- Sub-pestaña "Información" (primera, a la izquierda de "Gráficos") ----------
  const bGraf = tabs.querySelector('[data-v="graficos"]');
  const bComp = tabs.querySelector('[data-v="composicion"]');
  const vGraf = document.getElementById('ptGraficos');
  const vComp = document.getElementById('ptComposicion');
  if (!bGraf || !bComp || !vGraf || !vComp) return;

  const bInfo = el('button', 'ptab', 'Información');
  bInfo.type = 'button'; bInfo.dataset.v = 'informacion';
  tabs.insertBefore(bInfo, tabs.firstChild);
  const vInfo = el('div', 'pt-view');
  vInfo.id = 'ptInformacion';
  panelP.insertBefore(vInfo, vGraf);

  function mostrarInfo(cargar) {
    [bGraf, bComp].forEach((b) => b.classList.remove('active'));
    bInfo.classList.add('active');
    vGraf.hidden = true; vComp.hidden = true; vInfo.hidden = false;
    if (cargar) cargarInfo();
  }
  bInfo.addEventListener('click', () => mostrarInfo(true));
  [bGraf, bComp].forEach((b) => b.addEventListener('click', () => { bInfo.classList.remove('active'); vInfo.hidden = true; }));
  mostrarInfo(false); // "Información" es la sub-pestaña que se abre primero

  function irAInformacion() {
    const t = document.querySelector('.tab[data-tab="portafolio"]');
    if (t) t.click();
    mostrarInfo(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const irAResumen = () => { const t = document.querySelector('.tab[data-tab="resumen"]'); if (t) t.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // ---------- Contenido de "Información" ----------
  function tile(label, valor, extra) {
    const t = el('div', 'vp-tile' + (extra ? ' ' + extra : ''));
    t.appendChild(el('div', 'vp-tile-l', label));
    t.appendChild(el('div', 'vp-tile-v', valor));
    return t;
  }

  const ICO_LAPIZ = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';

  // Título con lapicito para cambiar el nombre
  function dibujarTitulo(tit, item) {
    tit.innerHTML = '';
    const row = el('div', 'vp-titlerow');
    row.appendChild(el('h1', 'vp-title', SEL().etiqueta(item)));
    const pen = el('button', 'vp-pen'); pen.type = 'button'; pen.title = 'Cambiar nombre';
    pen.setAttribute('aria-label', 'Cambiar nombre del portafolio'); pen.innerHTML = ICO_LAPIZ;
    pen.addEventListener('click', () => dibujarEdicion(tit, item));
    row.appendChild(pen); tit.appendChild(row);
  }
  function dibujarEdicion(tit, item) {
    tit.innerHTML = '';
    const row = el('div', 'vp-titlerow');
    const input = el('input', 'vp-name-input'); input.type = 'text'; input.maxLength = 40;
    input.value = SEL().etiqueta(item); input.placeholder = 'Portafolio ' + item.numero;
    input.setAttribute('aria-label', 'Nombre del portafolio');
    const ok = el('button', 'vp-name-ok', '✓'); ok.type = 'button'; ok.title = 'Guardar nombre'; ok.setAttribute('aria-label', 'Guardar nombre');
    const no = el('button', 'vp-name-no', '✕'); no.type = 'button'; no.title = 'Cancelar'; no.setAttribute('aria-label', 'Cancelar');
    row.appendChild(input); row.appendChild(ok); row.appendChild(no);
    const msg = el('div', 'vp-name-msg'); msg.hidden = true;
    tit.appendChild(row); tit.appendChild(msg);
    input.focus(); input.select();
    const volver = () => dibujarTitulo(tit, SEL().lista.find((p) => p.id === item.id) || item);
    async function guardar() {
      let v = input.value.trim();
      if (v === 'Portafolio ' + item.numero) v = '';
      ok.disabled = true; msg.hidden = true;
      try {
        const d = await api('/api/portafolios/' + item.id + '/nombre', 'PUT', { nombre: v });
        SEL().setNombre(item.id, d.nombre);
        volver();
      } catch (e) { msg.textContent = e.message; msg.hidden = false; ok.disabled = false; }
    }
    ok.addEventListener('click', guardar);
    no.addEventListener('click', volver);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); guardar(); } else if (e.key === 'Escape') volver(); });
  }


  function pintarInfo(d, item) {
    vInfo.innerHTML = '';
    const wrap = el('div', 'vp-info');
    const p = d.portafolio;

    const head = el('div', 'vp-card vp-head');
    head.appendChild(el('div', 'vp-eyebrow', 'Mi portafolio'));
    const tit = el('div', 'vp-tit');
    dibujarTitulo(tit, item);
    head.appendChild(tit);
    head.appendChild(el('div', 'vp-sub', 'Creado el ' + fecha(p.creado_en) + ' · Última actualización ' + fecha(p.actualizado_en)));
    wrap.appendChild(head);

    // Lo que respondiste al crearlo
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
    modo.appendChild(mv); g.appendChild(modo);
    perfil.appendChild(g); wrap.appendChild(perfil);

    // Activos y compras
    const lotes = d.lotes || [];
    const porSim = {};
    lotes.forEach((l) => { (porSim[l.simbolo] = porSim[l.simbolo] || []).push(l); });
    const total = lotes.reduce((a, l) => a + Number(l.monto), 0);
    const act = el('div', 'vp-card');
    act.appendChild(el('h2', 'vp-h2', 'Activos y compras'));
    const res = el('div', 'vp-resumen');
    res.appendChild(tile('Activos', String(d.activos.length)));
    res.appendChild(tile('Lotes de compra', String(new Set(lotes.map((l) => String(l.fecha_compra).slice(0, 10))).size)));
    res.appendChild(tile('Total invertido', usd(total)));
    act.appendChild(res);
    if (!d.activos.length) {
      act.appendChild(el('div', 'vp-vacio', p.modo === 'A1'
        ? 'Borrador de investigación A1. Todavía no hay compras registradas. Puedes continuar investigando.'
        : 'Este portafolio todavía no tiene activos guardados.'));
    }
    d.activos.forEach((a) => {
      const ls = (porSim[a.simbolo] || []).slice().sort((x, y) => x.lote - y.lote);
      const inv = ls.reduce((s, l) => s + Number(l.monto), 0);
      const cant = ls.reduce((s, l) => s + Number(l.cantidad), 0);
      const card = el('div', 'vp-tk');
      const th = el('div', 'vp-tk-head');
      const idd = el('div', 'vp-tk-id');
      idd.appendChild(el('span', 'vp-tk-badge', a.simbolo));
      const nm = el('div');
      nm.appendChild(el('div', 'vp-tk-name', a.nombre || a.simbolo));
      if (!ls.length) nm.appendChild(el('div', 'vp-tk-sum', 'Sin compras registradas'));
      idd.appendChild(nm); th.appendChild(idd);
      if (a.bolsa) th.appendChild(el('span', 'vp-tag', a.bolsa));
      card.appendChild(th);
      if (ls.length) {
        const cab = el('div', 'vp-lote vp-lote-cab');
        ['Lote', 'Fecha de compra', 'Precio unitario', 'Dinero invertido', 'Acciones'].forEach((t) => cab.appendChild(el('span', null, t)));
        card.appendChild(cab);
        ls.forEach((l) => {
          const r = el('div', 'vp-lote');
          const c = (rot, v, k) => { const x = el('div', 'vp-lf'); x.appendChild(el('span', 'vp-lf-l', rot)); x.appendChild(el('span', 'vp-lf-v' + (k ? ' ' + k : ''), v)); return x; };
          r.appendChild(c('Lote', '#' + l.lote, 'vp-n'));
          r.appendChild(c('Fecha de compra', fechaCorta(l.fecha_compra)));
          r.appendChild(c('Precio unitario', usd(l.precio)));
          r.appendChild(c('Dinero invertido', usd(l.monto)));
          r.appendChild(c('Acciones', acc(l.cantidad), 'vp-acc'));
          card.appendChild(r);
        });
      }
      act.appendChild(card);
    });
    wrap.appendChild(act);

    // Acciones: [+ Crear otro portafolio] [Eliminar portafolio] ........ [Ver gráficos y análisis]
    // LUMEN_ALTA_MULTIPLE_V2
    const agregar = el('button', 'vp-btn vp-btn-primary', '+ Agregar activos');
    agregar.type = 'button';
    agregar.addEventListener('click', async () => {
      agregar.disabled = true;
      try {
        if (typeof window.TEG_ALTA?.abrir !== 'function') {
          throw new Error('No se cargo la pantalla de agregar activos. Recarga la pagina.');
        }
        await window.TEG_ALTA.abrir(Number(p.id), SEL().etiqueta(item));
      } catch (error) { window.alert(error.message); }
      finally { agregar.disabled = false; }
    });
    act.append(agregar);

    const pie = el('div', 'vp-actions');
    const izq = el('div', 'vp-actions-l');
    const nuevo = el('button', 'vp-btn vp-btn-ghost', '+ Crear otro portafolio'); nuevo.type = 'button';
    nuevo.addEventListener('click', abrirAviso);
    const borrar = el('button', 'vp-btn vp-btn-danger', 'Inactivar portafolio'); borrar.type = 'button';
    borrar.addEventListener('click', abrirEliminar);
    izq.appendChild(nuevo); izq.appendChild(borrar);
    const esBorrador = lotes.length === 0;

    const graf = el(
      'button',
      'vp-btn vp-btn-primary',
      esBorrador
        ? p.modo === 'A1'
          ? 'Continuar investigación'
          : 'Continuar registro'
        : 'Ver gráficos y análisis'
    );

    graf.type = 'button';

    const avisoContinuar = el('p', 'vp-name-msg');
    avisoContinuar.hidden = true;
    avisoContinuar.setAttribute('role', 'alert');

    graf.addEventListener('click', async () => {
      if (!esBorrador) {
        bGraf.click();
        return;
      }

      graf.disabled = true;
      avisoContinuar.hidden = true;

      try {
        if (
          typeof window.TEG_CP?.continuarBorrador !== 'function'
        ) {
          throw new Error(
            'No se cargó la función para continuar el borrador.'
          );
        }

        await window.TEG_CP.continuarBorrador(p.id);
      } catch (error) {
        avisoContinuar.textContent = error.message;
        avisoContinuar.hidden = false;
      } finally {
        graf.disabled = false;
      }
    });

    pie.appendChild(izq);
    pie.appendChild(graf);
    wrap.appendChild(avisoContinuar);
    wrap.appendChild(pie);
    vInfo.appendChild(wrap);
  }

  function vacioInfo() {
    vInfo.innerHTML = '';
    const c = el('div', 'vp-card vp-cargando');
    c.appendChild(el('div', 'vp-error-t', 'Aún no tienes un portafolio'));
    c.appendChild(el('div', 'vp-sub', 'Crea tu primer portafolio y aquí verás toda su información.'));
    const b = el('button', 'vp-btn vp-btn-primary', '+ Crear portafolio'); b.type = 'button';
    b.addEventListener('click', () => document.dispatchEvent(new CustomEvent('portfolio:create')));
    c.appendChild(b); vInfo.appendChild(c);
  }

  async function cargarInfo() {
    if (st.cargando) return;
    const S = SEL();
    const id = S && S.id;
    if (!id) { vacioInfo(); return; }
    st.cargando = true;
    vInfo.innerHTML = '';
    vInfo.appendChild(el('div', 'vp-card vp-cargando', 'Cargando tu portafolio…'));
    try {
      const d = await api('/api/portafolios/' + id);
      const item = S.lista.find(p => Number(p.id) === Number(id));
      if (S.id === id && item) { pintarInfo(d, item); st.sucio = false; }
    } catch (e) {
      vInfo.innerHTML = '';
      const c = el('div', 'vp-card vp-error');
      c.appendChild(el('div', 'vp-error-t', 'No se pudo cargar el portafolio'));
      c.appendChild(el('div', 'vp-sub', e.message));
      const b = el('button', 'vp-btn vp-btn-primary', 'Reintentar'); b.type = 'button';
      b.addEventListener('click', cargarInfo);
      c.appendChild(b); vInfo.appendChild(c);
    } finally {
      st.cargando = false;
      if (S && S.id && S.id !== id && !vInfo.hidden) cargarInfo(); // cambió el portafolio mientras cargaba
    }
  }

  document.addEventListener('teg:portafolio', () => { st.sucio = true; if (!vInfo.hidden && panelP.classList.contains('active')) cargarInfo(); });
  const tabP = document.querySelector('.tab[data-tab="portafolio"]');
  if (tabP) tabP.addEventListener('click', () => { if (!vInfo.hidden) cargarInfo(); });

  // ---------- Resumen: botón principal y botón secundario ----------
  const otro = el('button', 'btn-portfolio btn-portfolio-ghost', '+ Crear un Nuevo Portafolio');
  otro.type = 'button'; otro.hidden = true; otro.id = 'btnCrearOtroPortafolio';
  if (btn) btn.insertAdjacentElement('afterend', otro);

  function aplicarEstado() {
    if (btn) btn.textContent = st.tiene ? 'Ver Portafolios' : '+ Crear un Nuevo Portafolio';
    otro.hidden = !st.tiene;
  }
  document.addEventListener('teg:lista', (e) => { st.tiene = (e.detail.lista || []).length > 0; aplicarEstado(); });
  if (SEL() && SEL().lista.length) { st.tiene = true; aplicarEstado(); }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#btnCrearPortafolio');
    if (!b || !st.tiene) return;
    e.stopImmediatePropagation(); e.preventDefault();
    irAInformacion();
  }, true);
  otro.addEventListener('click', abrirAviso);

  // ---------- Aviso: "A continuación vas a crear un nuevo portafolio" ----------
  const aviso = el('div', 'vp-modal'); aviso.hidden = true;
  aviso.setAttribute('role', 'dialog'); aviso.setAttribute('aria-modal', 'true'); aviso.setAttribute('aria-labelledby', 'vpModalT');
  aviso.innerHTML = `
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
  document.body.appendChild(aviso);
  const cerrarAviso = () => { aviso.hidden = true; };
  function abrirAviso() {
    const n = SEL() ? SEL().lista.length : 1;
    aviso.querySelector('#vpModalP').textContent = n > 1
      ? 'Ya tienes ' + n + ' portafolios creados anteriormente. ¿Quieres acceder a ellos?'
      : 'Ya tienes uno anteriormente. ¿Quieres acceder a él?';
    aviso.hidden = false;
    aviso.querySelector('#vpIr').focus();
  }
  aviso.querySelector('#vpIr').addEventListener('click', () => { cerrarAviso(); irAInformacion(); });
  aviso.querySelector('#vpNuevo').addEventListener('click', () => { cerrarAviso(); document.dispatchEvent(new CustomEvent('portfolio:create')); });
  aviso.querySelector('#vpCerrar').addEventListener('click', cerrarAviso);
  aviso.addEventListener('click', (e) => { if (e.target === aviso) cerrarAviso(); });

  // ---------- Eliminar portafolio (confirmación con espera de 5 segundos) ----------
  const del = el('div', 'vp-modal'); del.hidden = true;
  del.setAttribute('role', 'alertdialog'); del.setAttribute('aria-modal', 'true'); del.setAttribute('aria-labelledby', 'vpDelT');
  del.innerHTML = `
    <div class="vp-mcard">
      <div class="vp-micon vp-micon-bad" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
      </div>
      <h3 id="vpDelT">¿Estás seguro de que quieres inactivar este portafolio?</h3>
      <p id="vpDelP"></p>
      <div class="vp-error vp-del-err" id="vpDelErr" hidden></div>
      <div class="vp-mrow">
        <button type="button" class="vp-btn vp-btn-danger" id="vpDelNo">Cancelar</button>
        <button type="button" class="vp-btn vp-btn-primary" id="vpDelOk" disabled>Aceptar (5)</button>
      </div>
    </div>`;
  document.body.appendChild(del);
  let timer = null;
  const okBtn = del.querySelector('#vpDelOk'), noBtn = del.querySelector('#vpDelNo'), errBox = del.querySelector('#vpDelErr');
  function cerrarEliminar() { clearInterval(timer); del.hidden = true; }
  function abrirEliminar() {
    const S = SEL(); const item = S && S.actual;
    if (!item) return;
        del.querySelector('#vpDelP').textContent = 'Se inactivará «' + S.etiqueta(item) + '». No se borra: quedará en la lista «Portafolio inactivado» y podrás activarlo cuando quieras.';
    errBox.hidden = true;
    let n = 5;
    okBtn.disabled = true; okBtn.textContent = 'Aceptar (' + n + ')';
    clearInterval(timer);
    timer = setInterval(() => {
      n -= 1;
      if (n <= 0) { clearInterval(timer); okBtn.disabled = false; okBtn.textContent = 'Aceptar'; }
      else okBtn.textContent = 'Aceptar (' + n + ')';
    }, 1000);
    del.hidden = false;
    noBtn.focus();
  }
  noBtn.addEventListener('click', cerrarEliminar);
  del.addEventListener('click', (e) => { if (e.target === del) cerrarEliminar(); });
  okBtn.addEventListener('click', async () => {
    const S = SEL(); const item = S && S.actual;
    if (!item) { cerrarEliminar(); return; }
    okBtn.disabled = true; okBtn.textContent = 'Inactivando…'; errBox.hidden = true;
    try {
          await api('/api/portafolios/' + item.id + '/inactivar', 'PUT');
    if (window.TEG_INACTIVOS) window.TEG_INACTIVOS.refrescar();
      cerrarEliminar();
      await S.refrescar();
      if (!S.lista.length) { vacioInfo(); irAResumen(); } else { st.sucio = true; cargarInfo(); }
    } catch (e) {
      errBox.textContent = e.message; errBox.hidden = false;
      okBtn.disabled = false; okBtn.textContent = 'Aceptar';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!aviso.hidden) cerrarAviso();
    if (!del.hidden) cerrarEliminar();
  });

  window.TEG_INFO = { irAInformacion, mostrar: () => mostrarInfo(true) };
})();
