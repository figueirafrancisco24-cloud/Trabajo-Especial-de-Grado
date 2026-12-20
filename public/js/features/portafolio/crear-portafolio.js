(() => {
  const main = document.querySelector('main');
  const panels = document.querySelectorAll('.tab-panel');
  if (!main || !panels.length) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'css/modals/crear-portafolio.css';
  document.head.appendChild(lk);

  const PERIODOS = { '3-5': 'De 3 a 5 años', '5-7': 'De 5 a 7 años', '7-10': 'De 7 a 10 años' };
  const RIESGOS = [[15, 'Más cautelosa'], [20, 'Intermedia'], [25, 'Más tolerante']];
  const MAX_ACTIVOS = 50;
  const MAX_LOTES = 100;
  const MAX_LOTES_ACTIVO = 20;
  const state = {
    id: null, motivo: '', periodo: '', riesgo: null, modo: null,
    activos: [], activosSinGuardar: false,
    lotes: {}, lotesSinGuardar: false,
    vista: 'perfil'
  };

  const ICON_SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  const panel = document.createElement('section');
  panel.className = 'tab-panel';
  panel.id = 'panel-nuevo-portafolio';
  panel.setAttribute('role', 'tabpanel');
  panel.innerHTML = `
    <div class="cp-wrap">
      <div class="cp-stepper" aria-label="Pasos">
        <div class="cp-step is-active" data-step="1"><span class="cp-step-n">1</span><span>Perfil</span></div>
        <div class="cp-step-line"></div>
        <div class="cp-step" data-step="2"><span class="cp-step-n">2</span><span>Modo</span></div>
        <div class="cp-step-line"></div>
        <div class="cp-step" data-step="3"><span class="cp-step-n">3</span><span id="cpStep3Label">Activos</span></div>
        <div class="cp-step-line"></div>
        <div class="cp-step" data-step="4"><span class="cp-step-n">4</span><span>Compras</span></div>
      </div>

      <!-- PASO 1: perfil -->
      <div class="cp-card" id="cpPaso1">
        <div class="cp-eyebrow">Nuevo portafolio</div>
        <h1 class="cp-title">Cuéntanos sobre tu portafolio</h1>
        <p class="cp-sub">Completa los tres campos para continuar. Todos son obligatorios.</p>

        <div class="cp-field" data-f="motivo">
          <div class="cp-field-head"><span class="cp-num">1</span><label class="cp-label" for="cpMotivo">Motivo por el cual creas este portafolio<span class="cp-req">*</span></label></div>
          <p class="cp-hint">Escríbelo con tus propias palabras. Por ejemplo: proteger tus ahorros de la inflación o construir patrimonio a largo plazo.</p>
          <textarea class="cp-input" id="cpMotivo" maxlength="500" placeholder="Escribe aquí el motivo de tu portafolio…"></textarea>
          <div class="cp-count"><span id="cpCount">0</span>/500</div>
        </div>

        <div class="cp-field" data-f="periodo">
          <div class="cp-field-head"><span class="cp-num">2</span><label class="cp-label" for="cpPeriodo">Periodo de tiempo (horizonte de inversión)<span class="cp-req">*</span></label></div>
          <p class="cp-hint">¿Por cuánto tiempo planeas mantener esta inversión?</p>
          <select class="cp-select" id="cpPeriodo">
            <option value="" selected disabled>Selecciona un periodo</option>
            <option value="3-5">De 3 a 5 años</option>
            <option value="5-7">De 5 a 7 años</option>
            <option value="7-10">De 7 a 10 años</option>
          </select>
        </div>

        <div class="cp-field" data-f="riesgo">
          <div class="cp-field-head"><span class="cp-num">3</span><span class="cp-label" id="cpRiesgoLbl">Riesgo a tolerar por acción<span class="cp-req">*</span></span></div>
          <p class="cp-hint">Pérdida que estás dispuesto a asumir en cada ticker de tu portafolio.</p>
          <div class="cp-risk" role="radiogroup" aria-labelledby="cpRiesgoLbl" id="cpRiesgo"></div>
        </div>

        <div class="cp-error" id="cpError" hidden></div>

        <div class="cp-actions">
          <button type="button" class="cp-btn cp-btn-ghost" id="cpCancelar">Cancelar</button>
          <span class="cp-missing" id="cpFalta">Completa los tres campos para continuar.</span>
          <button type="button" class="cp-btn cp-btn-primary cp-next" id="cpSiguiente" hidden>Siguiente →</button>
        </div>
      </div>

      <!-- PASO 2: elegir modo -->
      <div class="cp-card" id="cpPaso2" hidden>
        <div class="cp-eyebrow">Paso 2</div>
        <h1 class="cp-title">¿Cómo quieres empezar?</h1>
        <p class="cp-sub">Elige el modo que mejor se ajusta a tu situación.</p>
        <div class="cp-summary" id="cpResumen"></div>

        <div class="cp-modes">
          <div class="cp-mcard is-a1">
            <span class="cp-mbadge">A1</span>
            <h2 class="cp-mtitle">Modo IA</h2>
            <p class="cp-mdesc">La inteligencia artificial te sugiere activos según tu motivo, tu periodo de tiempo y el riesgo que quieres tolerar.</p>
            <button type="button" class="cp-btn cp-mbtn" id="cpModoA1">No he comprado activos, quisiera crear un portafolio</button>
          </div>
          <div class="cp-mcard is-b1">
            <span class="cp-mbadge">B1</span>
            <h2 class="cp-mtitle">Añadir activos</h2>
            <p class="cp-mdesc">Busca las acciones que ya tienes y agrégalas a tu portafolio.</p>
            <button type="button" class="cp-btn cp-mbtn" id="cpModoB1">Ya tengo activos, voy a añadirlos al portafolio</button>
          </div>
        </div>

        <div class="cp-error" id="cpErrorModo" hidden></div>
        <div class="cp-actions">
          <button type="button" class="cp-btn cp-btn-ghost" id="cpAtrasModo">← Atrás</button>
        </div>
      </div>

      <!-- MODO A1 (IA): pendiente -->
      <div class="cp-card" id="cpPasoA1" hidden>
        <div class="cp-eyebrow">Modo A1 · IA</div>
        <h1 class="cp-title">Modo A1</h1>
        <p class="cp-sub">Sugerencias de la inteligencia artificial para tu portafolio</p>
        <div class="cp-mode"><span class="cp-mode-badge">MODO A1</span><p>Esta sección está en construcción.</p></div>
        <div class="cp-actions">
          <button type="button" class="cp-btn cp-btn-ghost" id="cpAtrasA1">← Atrás</button>
        </div>
      </div>

      <!-- MODO B1: añadir activos -->
      <div class="cp-card" id="cpPasoB1" hidden>
        <div class="cp-eyebrow">Modo B1</div>
        <h1 class="cp-title">Añadir activos</h1>
        <p class="cp-sub">Busca cada acción por su nombre o su ticker y agrégala a tu portafolio.</p>

        <div id="cpBuscadorHost"></div>
        <p class="cp-note">Por ahora solo se muestran acciones.</p>

        <div class="cp-assets-head">
          <span class="cp-assets-title">Activos de tu portafolio</span>
          <span class="cp-assets-count" id="cpActivosCount">0 activos</span>
        </div>
        <div class="cp-assets" id="cpActivos"></div>
        <div class="cp-assets-empty" id="cpActivosVacio">Aún no has agregado activos. Usa el buscador para comenzar.</div>

        <div class="cp-error" id="cpErrorB1" hidden></div>

        <div class="cp-actions">
          <button type="button" class="cp-btn cp-btn-ghost" id="cpAtrasB1">← Atrás</button>
          <button type="button" class="cp-btn cp-btn-primary" id="cpSiguienteB1" disabled>Siguiente →</button>
        </div>
      </div>

      <!-- PASO 4: detalle de compras por lote -->
      <div class="cp-card" id="cpPasoL" hidden>
        <div class="cp-eyebrow">Paso 4 · Modo B1</div>
        <h1 class="cp-title">Detalle de compras por lote</h1>
        <p class="cp-sub">Para cada activo indica la fecha de compra y el dinero invertido. El precio unitario y la cantidad de acciones se calculan automáticamente.</p>

        <div class="cp-lotes-help">
          <span><b>Lote</b> = cada vez que compraste. Si compraste en dos momentos distintos, son el lote 1 y el lote 2.</span>
        </div>

        <div id="cpLotes"></div>

        <div class="cp-totales" id="cpTotales">
          <div><span class="cp-tot-label">Lotes</span><b id="cpTotLotes">0</b></div>
          <div><span class="cp-tot-label">Total invertido</span><b id="cpTotMonto">$0,00</b></div>
        </div>

        <div class="cp-error" id="cpErrorL" hidden></div>
        <div class="cp-ok" id="cpOkL" hidden></div>

        <div class="cp-actions">
          <button type="button" class="cp-btn cp-btn-ghost" id="cpAtrasL">← Atrás</button>
          <span class="cp-missing" id="cpFaltaL"></span>
          <button type="button" class="cp-btn cp-btn-primary" id="cpGuardarL" disabled>Guardar</button>
        </div>
      </div>
    </div>`;
  panels[panels.length - 1].insertAdjacentElement('afterend', panel);

  const $ = (id) => panel.querySelector('#' + id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  async function api(url, method, body) {
    const r = await fetch(url, {
      method: method || 'GET', credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Ocurrió un error. Inténtalo de nuevo.');
    return d;
  }

  const fmtUSD = (n) => '$' + Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtAcc = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  const fmtFecha = (iso) => { const [y, m, d] = iso.split('-'); return d + '/' + m + '/' + y; };
  const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

  // ---------- Vistas ----------
  const VISTAS = { perfil: 'cpPaso1', modo: 'cpPaso2', a1: 'cpPasoA1', b1: 'cpPasoB1', lotes: 'cpPasoL' };
  function mostrar(v) {
    state.vista = v;
    Object.keys(VISTAS).forEach((k) => { $(VISTAS[k]).hidden = k !== v; });
    const n = v === 'perfil' ? 1 : v === 'modo' ? 2 : v === 'lotes' ? 4 : 3;
    $('cpStep3Label').textContent = v === 'a1' ? 'Modo A1' : 'Activos';
    panel.querySelectorAll('.cp-step').forEach((s) => {
      const k = Number(s.dataset.step);
      s.classList.toggle('is-active', k === n);
      s.classList.toggle('is-done', k < n);
    });

    document.dispatchEvent(new CustomEvent('portafolio:vista', {
      detail: {
        vista: v,
        portafolioId: state.id
      }
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- PASO 1: perfil ----------
  const riskBox = $('cpRiesgo');
  RIESGOS.forEach(([v, tag]) => {
    const id = 'cpR' + v;
    const inp = el('input'); inp.type = 'radio'; inp.name = 'cpRiesgo'; inp.id = id; inp.value = String(v);
    const lab = el('label'); lab.setAttribute('for', id);
    lab.appendChild(el('span', 'cp-risk-val', v + '%'));
    lab.appendChild(el('span', 'cp-risk-tag', tag));
    riskBox.appendChild(inp); riskBox.appendChild(lab);
  });

  function actualizar() {
    state.motivo = $('cpMotivo').value;
    state.periodo = $('cpPeriodo').value;
    const sel = riskBox.querySelector('input:checked');
    state.riesgo = sel ? Number(sel.value) : null;
    $('cpCount').textContent = state.motivo.length;
    const ok = { motivo: state.motivo.trim().length >= 5, periodo: !!state.periodo, riesgo: state.riesgo !== null };
    Object.keys(ok).forEach((k) => panel.querySelector('[data-f="' + k + '"]').classList.toggle('is-done', ok[k]));
    const todo = ok.motivo && ok.periodo && ok.riesgo;
    $('cpSiguiente').hidden = !todo;
    $('cpFalta').hidden = todo;
  }
  $('cpMotivo').addEventListener('input', actualizar);
  $('cpPeriodo').addEventListener('change', actualizar);
  riskBox.addEventListener('change', actualizar);

  function resumen() {
    const box = $('cpResumen'); box.innerHTML = '';
    const chip = (label, val, wide) => {
      const c = el('div', 'cp-chip' + (wide ? ' wide' : ''));
      c.appendChild(el('div', 'cp-chip-label', label));
      c.appendChild(el('div', 'cp-chip-val', val));
      box.appendChild(c);
    };
    chip('Periodo', PERIODOS[state.periodo] || state.periodo);
    chip('Riesgo por acción', state.riesgo + '%');
    chip('Estado', 'Perfil guardado · borrador');
    chip('Motivo', state.motivo.trim(), true);
  }

  async function guardarPerfil() {
    const btn = $('cpSiguiente'), err = $('cpError');
    err.hidden = true; btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      const d = await api(state.id ? '/api/portafolios/' + state.id : '/api/portafolios', state.id ? 'PUT' : 'POST',
        { motivo: state.motivo.trim(), periodo: state.periodo, riesgo: state.riesgo });
      state.id = d.id;
      resumen();
      mostrar('modo');
    } catch (e) {
      err.textContent = e.message; err.hidden = false;
    } finally { btn.disabled = false; btn.textContent = 'Siguiente →'; }
  }
  $('cpSiguiente').addEventListener('click', guardarPerfil);
  $('cpCancelar').addEventListener('click', () => {
    const t = document.querySelector('.tab[data-tab="resumen"]');
    if (t) t.click();
  });

  // ---------- PASO 2: modo ----------
  async function elegirModo(m) {
    const err = $('cpErrorModo'); err.hidden = true;
    const botones = [$('cpModoA1'), $('cpModoB1')];
    botones.forEach((b) => { b.disabled = true; });
    try {
      await api('/api/portafolios/' + state.id + '/modo', 'PUT', { modo: m });
      state.modo = m;
      window.TEG_SEL?.refrescar().catch(() => {});
      mostrar(m === 'A1' ? 'a1' : 'b1');
      if (m === 'B1') setTimeout(() => { const i = panel.querySelector('.cp-search-input'); if (i) i.focus(); }, 250);
    } catch (e) {
      err.textContent = e.message; err.hidden = false;
    } finally { botones.forEach((b) => { b.disabled = false; }); }
  }
  $('cpModoA1').addEventListener('click', () => elegirModo('A1'));
  $('cpModoB1').addEventListener('click', () => elegirModo('B1'));
  $('cpAtrasModo').addEventListener('click', () => mostrar('perfil'));
  $('cpAtrasA1').addEventListener('click', () => mostrar('modo'));
  $('cpAtrasB1').addEventListener('click', () => mostrar('modo'));

  // ---------- Buscador con autocompletado (reutilizable por A1 y B1) ----------
  function crearBuscador(host, opciones) {
    const uid = 'cpRes' + Math.random().toString(36).slice(2, 7);
    host.innerHTML = `
      <div class="cp-search">
        <span class="cp-search-ico">${ICON_SEARCH}</span>
        <input type="text" class="cp-input cp-search-input" role="combobox" aria-autocomplete="list" aria-expanded="false"
               aria-controls="${uid}" autocomplete="off" spellcheck="false" maxlength="40"
               placeholder="Busca una acción por nombre o ticker (ej. Apple, AAPL)">
        <div class="cp-results" id="${uid}" role="listbox" hidden></div>
      </div>`;
    const input = host.querySelector('.cp-search-input');
    const box = host.querySelector('.cp-results');
    let items = [], activo = -1, timer = null, ctrl = null, ultima = '';

    const abrirLista = () => { box.hidden = false; input.setAttribute('aria-expanded', 'true'); };
    const cerrarLista = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); activo = -1; };
    const mensaje = (t) => { box.innerHTML = ''; box.appendChild(el('div', 'cp-res-msg', t)); abrirLista(); };

    function pintar() {
      box.innerHTML = '';
      items.forEach((it, i) => {
        const ya = opciones.yaAgregado(it.simbolo);
        const row = el('div', 'cp-res' + (ya ? ' is-added' : '') + (i === activo ? ' is-active' : ''));
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', i === activo ? 'true' : 'false');
        row.dataset.i = String(i);
        row.appendChild(el('span', 'cp-res-tk', it.simbolo));
        row.appendChild(el('span', 'cp-res-name', it.nombre || ''));
        row.appendChild(el('span', 'cp-res-tag', ya ? 'Añadida' : (it.bolsa || '')));
        box.appendChild(row);
      });
      abrirLista();
    }

    function elegir(i) {
      const it = items[i];
      if (!it || opciones.yaAgregado(it.simbolo)) return;
      opciones.alElegir(it);
      input.value = ''; items = []; ultima = '';
      cerrarLista();
      input.focus();
    }

    async function buscar(q) {
      if (ctrl) ctrl.abort();
      ctrl = new AbortController();
      mensaje('Buscando…');
      try {
        const r = await fetch('/api/activos/buscar?q=' + encodeURIComponent(q), { credentials: 'same-origin', signal: ctrl.signal });
        if (r.status === 401) { window.location.replace('/login'); return; }
        if (!r.ok) throw new Error('fallo');
        const d = await r.json();
        if (q !== input.value.trim()) return;
        items = d.items || [];
        activo = items.length ? 0 : -1;
        if (!items.length) mensaje('No hay acciones que coincidan con «' + q + '».');
        else pintar();
      } catch (e) {
        if (e.name === 'AbortError') return;
        mensaje('No se pudo buscar ahora. Inténtalo de nuevo en un momento.');
      }
    }

    input.addEventListener('input', () => {
      const q = input.value.trim();
      clearTimeout(timer);
      if (!q) { if (ctrl) ctrl.abort(); items = []; ultima = ''; cerrarLista(); return; }
      if (q === ultima) return;
      ultima = q;
      timer = setTimeout(() => buscar(q), 250);
    });
    input.addEventListener('keydown', (e) => {
      if (box.hidden || !items.length) { if (e.key === 'Escape') cerrarLista(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); activo = (activo + 1) % items.length; pintar(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activo = (activo - 1 + items.length) % items.length; pintar(); }
      else if (e.key === 'Enter') { e.preventDefault(); elegir(activo); }
      else if (e.key === 'Escape') { cerrarLista(); }
    });
    box.addEventListener('mousedown', (e) => {
      const row = e.target.closest('.cp-res');
      if (!row) return;
      e.preventDefault();
      elegir(Number(row.dataset.i));
    });
    input.addEventListener('focus', () => { if (items.length) pintar(); });
    document.addEventListener('click', (e) => { if (!host.contains(e.target)) cerrarLista(); });
    return { limpiar: () => { input.value = ''; items = []; ultima = ''; cerrarLista(); } };
  }

  // ---------- MODO B1: lista de activos ----------
  const buscadorB1 = crearBuscador($('cpBuscadorHost'), {
    yaAgregado: (s) => state.activos.some((a) => a.simbolo === s),
    alElegir: (it) => {
      if (state.activos.length >= MAX_ACTIVOS) { mostrarErrorB1('Máximo ' + MAX_ACTIVOS + ' activos por portafolio.'); return; }
      state.activos.push({ simbolo: it.simbolo, nombre: it.nombre, bolsa: it.bolsa, moneda: it.moneda });
      state.activosSinGuardar = true;
      $('cpErrorB1').hidden = true;
      pintarActivos();
    }
  });

  function mostrarErrorB1(t) { const e = $('cpErrorB1'); e.textContent = t; e.hidden = false; }

  function pintarActivos() {
    const cont = $('cpActivos'); cont.innerHTML = '';
    state.activos.forEach((a, i) => {
      const card = el('div', 'cp-asset');
      const info = el('div', 'cp-asset-info');
      info.appendChild(el('div', 'cp-asset-tk', a.simbolo));
      info.appendChild(el('div', 'cp-asset-name', a.nombre || ''));
      card.appendChild(info);
      if (a.bolsa) card.appendChild(el('span', 'cp-res-tag', a.bolsa));
      const rm = el('button', 'cp-asset-rm', '✕');
      rm.type = 'button'; rm.setAttribute('aria-label', 'Quitar ' + a.simbolo);
      rm.addEventListener('click', () => {
        state.activos.splice(i, 1);
        state.activosSinGuardar = true;
        pintarActivos();
      });
      card.appendChild(rm);
      cont.appendChild(card);
    });
    const n = state.activos.length;
    $('cpActivosCount').textContent = n + (n === 1 ? ' activo' : ' activos');
    $('cpActivosVacio').hidden = n > 0;
    $('cpSiguienteB1').disabled = n === 0;
    document.dispatchEvent(new CustomEvent('portafolio:activos'));
  }

  // "Siguiente": guarda la lista de activos y pasa al detalle de compras
  async function siguienteDesdeActivos() {
    const btn = $('cpSiguienteB1');
    $('cpErrorB1').hidden = true;
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      if (state.activosSinGuardar || !state.activosGuardadosUnaVez) {
        await api('/api/portafolios/' + state.id + '/activos', 'PUT', { activos: state.activos });
        state.activosSinGuardar = false;
        state.activosGuardadosUnaVez = true;
      }
      prepararLotes();
      construirLotes();
      mostrar('lotes');
    } catch (e) {
      mostrarErrorB1(e.message);
    } finally { btn.textContent = 'Siguiente →'; pintarActivos(); }
  }
  $('cpSiguienteB1').addEventListener('click', siguienteDesdeActivos);

  // ---------- PASO 4: detalle de compras por lote ----------
  function nuevoLote(simbolo) {
    const arr = state.lotes[simbolo];
    const n = arr.length ? Math.max.apply(null, arr.map((l) => l.lote)) + 1 : 1;
    const l = { lote: n, fecha: hoyISO(), monto: '', precio: null, fechaPrecio: null, moneda: 'USD', estado: 'idle', error: '', tok: 0 };
    arr.push(l);
    return l;
  }

  function prepararLotes() {
    Object.keys(state.lotes).forEach((s) => { if (!state.activos.some((a) => a.simbolo === s)) delete state.lotes[s]; });
    state.activos.forEach((a) => {
      if (!state.lotes[a.simbolo]) state.lotes[a.simbolo] = [];
      if (!state.lotes[a.simbolo].length) nuevoLote(a.simbolo);
    });
  }

  const todosLosLotes = () => state.activos.reduce((acc, a) => acc.concat((state.lotes[a.simbolo] || []).map((l) => ({ s: a.simbolo, l }))), []);
  const montoNum = (l) => { const n = Number(l.monto); return Number.isFinite(n) && n > 0 ? n : 0; };
  const loteValido = (l) => !!l.fecha && montoNum(l) > 0 && l.estado === 'ok' && l.precio > 0;

  async function cargarPrecio(simbolo, l) {
    if (!l.fecha) { l.estado = 'idle'; l.precio = null; refrescarFila(l); return; }
    l.tok += 1; const tok = l.tok;
    l.estado = 'cargando'; l.precio = null; l.error = '';
    refrescarFila(l);
    try {
      const d = await api('/api/activos/precio?simbolo=' + encodeURIComponent(simbolo) + '&fecha=' + encodeURIComponent(l.fecha));
      if (tok !== l.tok) return;
      l.precio = d.precio; l.fechaPrecio = d.fechaPrecio; l.moneda = d.moneda || 'USD'; l.estado = 'ok';
    } catch (e) {
      if (tok !== l.tok) return;
      l.estado = 'error'; l.error = e.message;
    }
    refrescarFila(l);
  }

  function refrescarFila(l) {
    const r = l.refs;
    if (!r) return;
    // precio unitario (solo lectura)
    r.precio.innerHTML = '';
    if (l.estado === 'cargando') { r.precio.appendChild(el('span', 'cp-dim', 'Cargando…')); }
    else if (l.estado === 'ok') {
      r.precio.appendChild(el('span', null, fmtUSD(l.precio)));
      if (l.fechaPrecio && l.fechaPrecio !== l.fecha) r.precio.appendChild(el('small', 'cp-sub-note', 'cierre del ' + fmtFecha(l.fechaPrecio)));
    } else if (l.estado === 'error') { r.precio.appendChild(el('span', 'cp-bad', 'No disponible')); r.precio.title = l.error; }
    else { r.precio.appendChild(el('span', 'cp-dim', '—')); }
    // cantidad de acciones calculada: dinero invertido ÷ precio unitario
    const m = montoNum(l);
    r.acciones.textContent = (l.estado === 'ok' && m > 0) ? fmtAcc(m / l.precio) : '—';
    r.row.classList.toggle('is-error', l.estado === 'error');
    resumenTarjeta(r.simbolo);
    actualizarTotales();
  }

  function resumenTarjeta(simbolo) {
    const card = panel.querySelector('[data-card="' + simbolo + '"]');
    if (!card) return;
    const ls = state.lotes[simbolo] || [];
    const total = ls.reduce((a, l) => a + montoNum(l), 0);
    const acc = ls.reduce((a, l) => a + ((l.estado === 'ok' && montoNum(l) > 0) ? montoNum(l) / l.precio : 0), 0);
    card.querySelector('.cp-tk-sum').textContent = ls.length + (ls.length === 1 ? ' lote' : ' lotes') + ' · ' + fmtUSD(total) + ' · ' + fmtAcc(acc) + ' acc.';
  }

  function actualizarTotales() {
    const todos = todosLosLotes();
    const total = todos.reduce((a, x) => a + montoNum(x.l), 0);
    $('cpTotLotes').textContent = String(todos.length);
    $('cpTotMonto').textContent = fmtUSD(total);
    const incompletos = todos.filter((x) => !loteValido(x.l)).length;
    $('cpGuardarL').disabled = todos.length === 0 || incompletos > 0;
    $('cpFaltaL').textContent = incompletos > 0 ? 'Completa fecha y dinero invertido en ' + incompletos + (incompletos === 1 ? ' lote.' : ' lotes.') : '';
  }

  function construirLotes() {
    const cont = $('cpLotes'); cont.innerHTML = '';
    $('cpErrorL').hidden = true; $('cpOkL').hidden = true;
    state.activos.forEach((a) => {
      const card = el('div', 'cp-tk-card'); card.dataset.card = a.simbolo;
      const head = el('div', 'cp-tk-head');
      const id = el('div', 'cp-tk-id');
      id.appendChild(el('span', 'cp-tk-badge', a.simbolo));
      const nm = el('div');
      nm.appendChild(el('div', 'cp-tk-name', a.nombre || a.simbolo));
      nm.appendChild(el('div', 'cp-tk-sum muted', ''));
      id.appendChild(nm);
      head.appendChild(id);
      if (a.bolsa) head.appendChild(el('span', 'cp-res-tag', a.bolsa));
      card.appendChild(head);

      const cab = el('div', 'cp-lote cp-lote-cab');
      ['Lote', 'Fecha de compra', 'Precio unitario', 'Dinero invertido (USD)', 'Acciones compradas', ''].forEach((t) => cab.appendChild(el('span', null, t)));
      card.appendChild(cab);

      const filas = el('div', 'cp-lote-filas');
      card.appendChild(filas);

      const add = el('button', 'cp-btn cp-btn-ghost cp-add-lote', '+ Agregar lote');
      add.type = 'button';
      add.addEventListener('click', () => {
        if (todosLosLotes().length >= MAX_LOTES) { mostrarErrorL('Máximo ' + MAX_LOTES + ' lotes por portafolio.'); return; }
        if ((state.lotes[a.simbolo] || []).length >= MAX_LOTES_ACTIVO) { mostrarErrorL('Máximo ' + MAX_LOTES_ACTIVO + ' lotes por activo.'); return; }
        const l = nuevoLote(a.simbolo);
        state.lotesSinGuardar = true;
        $('cpOkL').hidden = true;
        filas.appendChild(filaLote(a.simbolo, l, filas));
        cargarPrecio(a.simbolo, l);
        resumenTarjeta(a.simbolo); actualizarTotales();
      });
      card.appendChild(add);

      (state.lotes[a.simbolo] || []).forEach((l) => filas.appendChild(filaLote(a.simbolo, l, filas)));
      cont.appendChild(card);
      resumenTarjeta(a.simbolo);
    });
    // precios iniciales
    todosLosLotes().forEach((x) => { if (x.l.estado !== 'ok') cargarPrecio(x.s, x.l); else refrescarFila(x.l); });
    actualizarTotales();
  }

  function filaLote(simbolo, l, filas) {
    const row = el('div', 'cp-lote');
    const campo = (rot, nodo) => { const c = el('div', 'cp-lf'); c.appendChild(el('span', 'cp-lf-label', rot)); c.appendChild(nodo); return c; };

    const n = el('div', 'cp-lote-n', '#' + l.lote);
    const fecha = el('input', 'cp-input cp-in-sm'); fecha.type = 'date'; fecha.value = l.fecha; fecha.max = hoyISO(); fecha.min = '1990-01-01';
    fecha.setAttribute('aria-label', 'Fecha de compra de ' + simbolo + ', lote ' + l.lote);
    const precio = el('div', 'cp-readonly');
    const monto = el('input', 'cp-input cp-in-sm'); monto.type = 'number'; monto.min = '0'; monto.step = 'any'; monto.inputMode = 'decimal';
    monto.placeholder = '0,00'; monto.value = l.monto;
    monto.setAttribute('aria-label', 'Dinero invertido en ' + simbolo + ', lote ' + l.lote);
    const acciones = el('div', 'cp-readonly cp-shares', '—');
    const rm = el('button', 'cp-asset-rm', '✕'); rm.type = 'button'; rm.setAttribute('aria-label', 'Quitar lote ' + l.lote + ' de ' + simbolo);
    const cRm = el('div', 'cp-lf cp-lf-rm'); cRm.appendChild(rm);

    row.appendChild(campo('Lote', n));
    row.appendChild(campo('Fecha de compra', fecha));
    row.appendChild(campo('Precio unitario', precio));
    row.appendChild(campo('Dinero invertido (USD)', monto));
    row.appendChild(campo('Acciones compradas', acciones));
    row.appendChild(cRm);

    l.refs = { row, precio, acciones, simbolo };

    fecha.addEventListener('change', () => {
      l.fecha = fecha.value; state.lotesSinGuardar = true; $('cpOkL').hidden = true;
      cargarPrecio(simbolo, l);
    });
    monto.addEventListener('input', () => {
      l.monto = monto.value; state.lotesSinGuardar = true; $('cpOkL').hidden = true;
      refrescarFila(l);
    });
    rm.addEventListener('click', () => {
      const arr = state.lotes[simbolo];
      if (arr.length <= 1) { mostrarErrorL('Cada activo necesita al menos un lote.'); return; }
      l.tok += 1;
      arr.splice(arr.indexOf(l), 1);
      state.lotesSinGuardar = true; $('cpOkL').hidden = true; $('cpErrorL').hidden = true;
      row.remove();
      resumenTarjeta(simbolo); actualizarTotales();
    });
    refrescarFila(l);
    return row;
  }

  function mostrarErrorL(t) { const e = $('cpErrorL'); e.textContent = t; e.hidden = false; }

  async function guardarLotes() {
    const btn = $('cpGuardarL');
    $('cpErrorL').hidden = true; $('cpOkL').hidden = true;
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      const lotes = todosLosLotes().map((x) => ({ simbolo: x.s, lote: x.l.lote, fecha: x.l.fecha, monto: montoNum(x.l) }));
      const d = await api('/api/portafolios/' + state.id + '/lotes', 'PUT', { lotes });
      state.lotesSinGuardar = false;
      window.TEG_SEL?.refrescar().catch(() => {});
      const ok = $('cpOkL');
      ok.textContent = 'Compras guardadas: ' + d.total + (d.total === 1 ? ' lote' : ' lotes') + ' en ' + state.activos.length + (state.activos.length === 1 ? ' activo.' : ' activos.');
      ok.hidden = false;
    } catch (e) {
      mostrarErrorL(e.message);
    } finally { btn.textContent = 'Guardar'; actualizarTotales(); }
  }
  $('cpGuardarL').addEventListener('click', guardarLotes);
  $('cpAtrasL').addEventListener('click', () => mostrar(state.modo === 'A1' ? 'a1' : 'b1'));

  // ---------- Abrir el flujo ----------
  async function continuarBorrador(valor) {
    const id = Number(valor);

    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error('Borrador inválido.');
    }

    if (window.TEG_CP?.haySinGuardar()) {
      throw new Error(
        'Tienes cambios sin guardar en el formulario actual. '
        + 'Termina o descarta esos cambios antes de abrir otro borrador.'
      );
    }

    const d = await api('/api/portafolios/' + id);
    const p = d.portafolio;

    if (!p || Number(p.id) !== id) {
      throw new Error('No se recibió el borrador solicitado.');
    }

    if (!Array.isArray(d.lotes) || d.lotes.length > 0) {
      throw new Error(
        'Este registro no es un borrador sin compras.'
      );
    }

    state.id = id;
    state.motivo = p.motivo || '';
    state.periodo = p.periodo;
    state.riesgo = Number(p.riesgo);
    state.modo = p.modo || null;

    state.activos = (d.activos || []).map(a => ({
      simbolo: a.simbolo,
      nombre: a.nombre,
      bolsa: a.bolsa,
      moneda: a.moneda
    }));

    state.activosSinGuardar = false;
    state.activosGuardadosUnaVez = state.activos.length > 0;
    state.lotes = {};
    state.lotesSinGuardar = false;

    $('cpMotivo').value = state.motivo;
    $('cpPeriodo').value = state.periodo;

    riskBox.querySelectorAll('input').forEach(input => {
      input.checked = Number(input.value) === state.riesgo;
    });

    [
      'cpError',
      'cpErrorModo',
      'cpErrorB1',
      'cpErrorL',
      'cpOkL'
    ].forEach(nombre => {
      $(nombre).hidden = true;
    });

    $('cpLotes').innerHTML = '';
    buscadorB1.limpiar();
    pintarActivos();
    actualizar();
    resumen();

    document.querySelectorAll('.tab-panel').forEach(p => {
      p.classList.remove('active');
    });

    document.querySelectorAll('.tab').forEach(t => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });

    panel.classList.add('active');

    mostrar(
      state.modo === 'A1'
        ? 'a1'
        : state.modo === 'B1'
          ? 'b1'
          : 'modo'
    );
  }

  function abrir() {
    state.id = null; state.modo = null; state.activos = []; state.activosSinGuardar = false; state.activosGuardadosUnaVez = false;
    state.lotes = {}; state.lotesSinGuardar = false;
    $('cpMotivo').value = ''; $('cpPeriodo').value = '';
    riskBox.querySelectorAll('input').forEach((i) => { i.checked = false; });
    ['cpError', 'cpErrorModo', 'cpErrorB1', 'cpErrorL', 'cpOkL'].forEach((id) => { $(id).hidden = true; });
    $('cpLotes').innerHTML = '';
    buscadorB1.limpiar();
    pintarActivos();
    actualizar();
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    document.querySelectorAll('.tab').forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
    panel.classList.add('active');
    mostrar('perfil');
  }

  // hero.js emite este evento al pulsar "+ Crear portafolio"
  document.addEventListener('portfolio:create', abrir);

  // Lo consulta logo-inicio.js para saber si hay cambios sin guardar
  window.TEG_CP = {
    crearBuscadorActivos: crearBuscador,
    continuarBorrador,
    haySinGuardar() {
      if (!panel.classList.contains('active')) return false;
      if (state.vista === 'perfil') {
        return state.motivo.trim().length > 0 || !!state.periodo || state.riesgo !== null;
      }
      if (state.vista === 'b1') return state.activos.length > 0 && state.activosSinGuardar;
      if (state.vista === 'lotes') return state.lotesSinGuardar && todosLosLotes().some((x) => montoNum(x.l) > 0);
      return false;
    }
  };

  pintarActivos();
  actualizar();

  // LUMEN_ACTIVOS_BRIDGE_V1
  const copiarActivosCompartidos = () => state.activos.map(a => ({
    simbolo: a.simbolo, nombre: a.nombre || '',
    bolsa: a.bolsa || '', moneda: a.moneda || ''
  }));
  let operacionActivosCompartidos = false;
  function avisarActivosCompartidos() {
    document.dispatchEvent(new CustomEvent('portafolio:activos', {
      detail: { id: state.id, activos: copiarActivosCompartidos(),
        ocupado: operacionActivosCompartidos }
    }));
  }
  async function persistirActivosCompartidos() {
    const id = state.id;
    const activos = copiarActivosCompartidos();
    await api('/api/portafolios/' + id + '/activos', 'PUT', { activos });
    if (state.id === id && JSON.stringify(copiarActivosCompartidos()) === JSON.stringify(activos)) {
      state.activosSinGuardar = false;
      state.activosGuardadosUnaVez = true;
    }
  }
  window.TEG_ACTIVOS = {
    leer() {
      return { id: state.id, modo: state.modo, vista: state.vista,
        activos: copiarActivosCompartidos(), ocupado: operacionActivosCompartidos };
    },
    async agregar(activo, esperado) {
      if (!state.id || state.id !== esperado || state.vista !== 'a1') throw new Error('El portafolio activo cambió.');
      if (operacionActivosCompartidos) throw new Error('Espera a que termine el guardado actual.');
      const simbolo = String(activo.simbolo || '').trim().toUpperCase();
      if (!/^[A-Z][A-Z0-9.-]{0,14}$/.test(simbolo)) throw new Error('Símbolo inválido.');
      if (!state.activos.some(a => a.simbolo === simbolo)) {
        if (state.activos.length >= MAX_ACTIVOS) throw new Error('Máximo ' + MAX_ACTIVOS + ' activos.');
        state.activos.push({ simbolo, nombre: String(activo.nombre || '').slice(0,120),
          bolsa: String(activo.bolsa || '').slice(0,30), moneda: String(activo.moneda || '').slice(0,8) });
        state.activosSinGuardar = true;
      }
      operacionActivosCompartidos = true;
      pintarActivos(); avisarActivosCompartidos();
      try { await persistirActivosCompartidos(); }
      catch (e) { throw new Error('El activo sigue en la lista local, pero no se confirmó su guardado. Pulsa Siguiente para reintentar. ' + e.message); }
      finally { operacionActivosCompartidos = false; avisarActivosCompartidos(); }
    },
    async quitar(simbolo, esperado) {
      if (!state.id || state.id !== esperado || state.vista !== 'a1') throw new Error('El portafolio activo cambió.');
      if (operacionActivosCompartidos) throw new Error('Espera a que termine el guardado actual.');
      if ((state.lotes[simbolo] || []).some(l => Number(l.monto) > 0)) {
        if (!window.confirm('Quitar ' + simbolo + ' también descartará sus entradas al continuar. ¿Deseas quitarlo?')) return;
      }
      state.activos = state.activos.filter(a => a.simbolo !== simbolo);
      state.activosSinGuardar = true;
      operacionActivosCompartidos = true;
      pintarActivos(); avisarActivosCompartidos();
      try { await persistirActivosCompartidos(); }
      catch (e) { throw new Error('El cambio solo está confirmado en la lista local. ' + e.message); }
      finally { operacionActivosCompartidos = false; avisarActivosCompartidos(); }
    },
    async siguiente(esperado) {
      if (state.id !== esperado || !state.id) throw new Error('El portafolio activo cambió.');
      if (operacionActivosCompartidos) throw new Error('Espera a que termine el guardado actual.');
      if (!state.activos.length) throw new Error('Agrega al menos un activo.');
      operacionActivosCompartidos = true; avisarActivosCompartidos();
      try {
        await siguienteDesdeActivos();
        if (state.vista !== 'lotes') throw new Error($('cpErrorB1').textContent || 'No se pudo abrir el paso 4.');
      } finally { operacionActivosCompartidos = false; avisarActivosCompartidos(); }
    }
  };
  document.addEventListener('portafolio:vista', () => {
    const paso = $('cpPasoL');
    const esA1 = state.modo === 'A1';
    paso.querySelector('.cp-eyebrow').textContent = esA1 ? 'Paso 4 · Modo A1' : 'Paso 4 · Modo B1';
    paso.querySelector('.cp-title').textContent = esA1 ? 'Configura tus entradas por activo' : 'Detalle de compras por lote';
    paso.querySelector('.cp-sub').textContent = esA1
      ? 'Indica fecha y monto de referencia para cada entrada. El sistema calcula el precio de referencia y la cantidad. Guardar no ejecuta una compra real.'
      : 'Para cada activo indica la fecha de compra y el dinero invertido. El precio unitario y la cantidad de acciones se calculan automáticamente.';
    paso.querySelector('.cp-lotes-help span').textContent = esA1
      ? 'Cada lote representa una entrada de referencia. Solo se admiten las fechas que permite el formulario actual; no se ejecutan órdenes de inversión.'
      : 'Lote = cada vez que compraste. Si compraste en dos momentos distintos, son el lote 1 y el lote 2.';
    avisarActivosCompartidos();
  });

})();
