(() => {
  const main = document.querySelector('main');
  const panels = document.querySelectorAll('.tab-panel');
  if (!main || !panels.length) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'crear-portafolio.css';
  document.head.appendChild(lk);

  const PERIODOS = { '3-5': 'De 3 a 5 años', '5-7': 'De 5 a 7 años', '7-10': 'De 7 a 10 años' };
  const RIESGOS = [[15, 'Más cautelosa'], [20, 'Intermedia'], [25, 'Más tolerante']];
  const MAX_ACTIVOS = 50;
  const state = { id: null, motivo: '', periodo: '', riesgo: null, modo: null, activos: [], activosSinGuardar: false, vista: 'perfil' };

  const ICON_SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  const panel = document.createElement('section');
  panel.className = 'tab-panel';
  panel.id = 'panel-nuevo-portafolio';
  panel.setAttribute('role', 'tabpanel');
  panel.innerHTML = `
    <div class="cp-wrap">
      <div class="cp-stepper" aria-label="Pasos">
        <div class="cp-step is-active" data-step="1"><span class="cp-step-n">1</span><span>Perfil del portafolio</span></div>
        <div class="cp-step-line"></div>
        <div class="cp-step" data-step="2"><span class="cp-step-n">2</span><span>Elige tu modo</span></div>
        <div class="cp-step-line"></div>
        <div class="cp-step" data-step="3"><span class="cp-step-n">3</span><span id="cpStep3Label">Activos</span></div>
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
        <div class="cp-ok" id="cpOkB1" hidden></div>

        <div class="cp-actions">
          <button type="button" class="cp-btn cp-btn-ghost" id="cpAtrasB1">← Atrás</button>
          <button type="button" class="cp-btn cp-btn-primary" id="cpGuardarActivos" disabled>Guardar activos</button>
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

  // ---------- Vistas ----------
  const VISTAS = { perfil: 'cpPaso1', modo: 'cpPaso2', a1: 'cpPasoA1', b1: 'cpPasoB1' };
  function mostrar(v) {
    state.vista = v;
    Object.keys(VISTAS).forEach((k) => { $(VISTAS[k]).hidden = k !== v; });
    const n = v === 'perfil' ? 1 : v === 'modo' ? 2 : 3;
    $('cpStep3Label').textContent = v === 'a1' ? 'Modo A1' : v === 'b1' ? 'Añadir activos' : 'Activos';
    panel.querySelectorAll('.cp-step').forEach((s) => {
      const k = Number(s.dataset.step);
      s.classList.toggle('is-active', k === n);
      s.classList.toggle('is-done', k < n);
    });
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
    chip('Estado', 'Guardado');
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

    const abrir = () => { box.hidden = false; input.setAttribute('aria-expanded', 'true'); };
    const cerrar = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); activo = -1; };
    const mensaje = (t) => { box.innerHTML = ''; box.appendChild(el('div', 'cp-res-msg', t)); abrir(); };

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
      abrir();
    }

    function elegir(i) {
      const it = items[i];
      if (!it || opciones.yaAgregado(it.simbolo)) return;
      opciones.alElegir(it);
      input.value = ''; items = []; ultima = '';
      cerrar();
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
      if (!q) { if (ctrl) ctrl.abort(); items = []; ultima = ''; cerrar(); return; }
      if (q === ultima) return;
      ultima = q;
      timer = setTimeout(() => buscar(q), 250);
    });
    input.addEventListener('keydown', (e) => {
      if (box.hidden || !items.length) { if (e.key === 'Escape') cerrar(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); activo = (activo + 1) % items.length; pintar(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activo = (activo - 1 + items.length) % items.length; pintar(); }
      else if (e.key === 'Enter') { e.preventDefault(); elegir(activo); }
      else if (e.key === 'Escape') { cerrar(); }
    });
    box.addEventListener('mousedown', (e) => {
      const row = e.target.closest('.cp-res');
      if (!row) return;
      e.preventDefault();
      elegir(Number(row.dataset.i));
    });
    input.addEventListener('focus', () => { if (items.length) pintar(); });
    document.addEventListener('click', (e) => { if (!host.contains(e.target)) cerrar(); });
    return { limpiar: () => { input.value = ''; items = []; ultima = ''; cerrar(); } };
  }

  // ---------- MODO B1: lista de activos ----------
  const buscadorB1 = crearBuscador($('cpBuscadorHost'), {
    yaAgregado: (s) => state.activos.some((a) => a.simbolo === s),
    alElegir: (it) => {
      if (state.activos.length >= MAX_ACTIVOS) { mostrarErrorB1('Máximo ' + MAX_ACTIVOS + ' activos por portafolio.'); return; }
      state.activos.push({ simbolo: it.simbolo, nombre: it.nombre, bolsa: it.bolsa, moneda: it.moneda });
      state.activosSinGuardar = true;
      $('cpOkB1').hidden = true; $('cpErrorB1').hidden = true;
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
        $('cpOkB1').hidden = true;
        pintarActivos();
      });
      card.appendChild(rm);
      cont.appendChild(card);
    });
    const n = state.activos.length;
    $('cpActivosCount').textContent = n + (n === 1 ? ' activo' : ' activos');
    $('cpActivosVacio').hidden = n > 0;
    $('cpGuardarActivos').disabled = n === 0 || !state.activosSinGuardar;
  }

  async function guardarActivos() {
    const btn = $('cpGuardarActivos');
    $('cpErrorB1').hidden = true; $('cpOkB1').hidden = true;
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      const d = await api('/api/portafolios/' + state.id + '/activos', 'PUT', { activos: state.activos });
      state.activosSinGuardar = false;
      const ok = $('cpOkB1');
      ok.textContent = 'Portafolio guardado con ' + d.total + (d.total === 1 ? ' activo.' : ' activos.');
      ok.hidden = false;
    } catch (e) {
      mostrarErrorB1(e.message);
      state.activosSinGuardar = true;
    } finally { btn.textContent = 'Guardar activos'; pintarActivos(); }
  }
  $('cpGuardarActivos').addEventListener('click', guardarActivos);

  // ---------- Abrir el flujo ----------
  function abrir() {
    state.id = null; state.modo = null; state.activos = []; state.activosSinGuardar = false;
    $('cpMotivo').value = ''; $('cpPeriodo').value = '';
    riskBox.querySelectorAll('input').forEach((i) => { i.checked = false; });
    ['cpError', 'cpErrorModo', 'cpErrorB1', 'cpOkB1'].forEach((id) => { $(id).hidden = true; });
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
    haySinGuardar() {
      if (!panel.classList.contains('active')) return false;
      if (state.vista === 'perfil') {
        return state.motivo.trim().length > 0 || !!state.periodo || state.riesgo !== null;
      }
      if (state.vista === 'b1') return state.activos.length > 0 && state.activosSinGuardar;
      return false;
    }
  };

  pintarActivos();
  actualizar();
})();
