(() => {
  'use strict';
  const S = { perfil: null, id: null, vista: null, empresa: null, revision: 0, busqueda: 0, auto: false, proposito: false };
  const gets = new Set();
  const cacheIA = new Map();
  const cacheSim = new Map();
  let host, ui, timer, opciones = [], activo = -1;
  let colaIA = Promise.resolve();
  const $ = id => host.querySelector('#' + id);
  const el = (tag, cls, texto) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = String(texto);
    return n;
  };
  const dinero = n => Number.isFinite(n) ? new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n) : 'No disponible';
  const num = n => Number.isFinite(n) ? n.toLocaleString('es-VE', { maximumFractionDigits: 2 }) : 'No disponible';
  const fecha = f => {
    if (!f) return 'No disponible';
    if (/^\d{4}-\d{2}-\d{2}$/.test(f)) return f.split('-').reverse().join('/');
    const d = new Date(f);
    return Number.isNaN(d.getTime()) ? 'No disponible' : d.toLocaleString('es-VE');
  };
  function cancelarGET() { for (const c of gets) c.abort(); gets.clear(); }
  async function api(url, opciones = {}, tiempo = 60000) {
    const c = new AbortController();
    const esGET = !opciones.method || opciones.method === 'GET';
    if (esGET) gets.add(c);
    const t = setTimeout(() => c.abort(), tiempo);
    try {
      const r = await fetch(url, { ...opciones, credentials: 'same-origin', signal: c.signal });
      if (r.status === 401) { location.replace('/login'); throw new Error('La sesión ha expirado.'); }
      const d = await r.json().catch(() => { throw new Error('El servidor no devolvió JSON válido.'); });
      if (!r.ok) throw new Error(d.error || 'No se pudo completar la consulta.');
      return d;
    } finally { clearTimeout(t); gets.delete(c); }
  }
  function errorTexto(e) { return e.name === 'AbortError' ? 'Consulta cancelada o tiempo de espera agotado.' : e.message; }
  function vigente(v) { return Boolean(v && S.empresa === v && S.vista === 'a1' && host?.isConnected); }
  function clavePerfil(p, incluir) { return JSON.stringify([p.portafolioId, p.perfilObjetivo, p.perfil.horizonte, p.perfil.toleranciaPorAccion, incluir ? p.perfil.proposito : null, incluir]); }
  function guardarLimitado(mapa, clave, valor) {
    if (mapa.size >= 50 && !mapa.has(clave)) mapa.delete(mapa.keys().next().value);
    mapa.set(clave, { fecha: Date.now(), valor });
  }
  function cacheVigente(mapa, clave) { const c = mapa.get(clave); return c && Date.now() - c.fecha < 300000 ? c.valor : null; }
  function montar() {
    if (host) return true;
    const paso = document.getElementById('cpPasoA1');
    if (!paso) return false;
    host = el('div', 'a1v'); host.id = 'a1Panel';
    host.innerHTML = `
      <div class="a1v-perfil" id="a1Perfil"></div>
      <details class="a1v-preferencias"><summary>Análisis automático y privacidad</summary>
        <p>Al activarlo, abrir una ficha enviará a Google Gemini evidencias de la empresa, horizonte, tolerancia y el supuesto de entrada. Puede consumir cuota o generar cargos. No envía identificadores de tu cuenta.</p>
        <label><input type="checkbox" id="a1Auto"> Autorizo el análisis automático al abrir una ficha.</label>
        <label><input type="checkbox" id="a1Proposito"> Incluir mi propósito escrito. No incluyas información personal.</label>
      </details>
      <section id="a1Inicio"><label class="a1v-etiqueta" for="a1Texto">Busca una acción</label>
        <div class="a1v-buscador"><input class="cp-input" id="a1Texto" placeholder="Nombre o ticker: Apple, AAPL…" type="search" autocomplete="off" maxlength="80" disabled role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="a1Sugerencias">
        <div class="a1v-sugerencias" id="a1Sugerencias" role="listbox" hidden></div></div>
        <p id="a1BusquedaEstado" class="a1v-nota" role="status" aria-live="polite"></p>
      </section>
      <section id="a1Detalle" hidden>
        <button type="button" class="cp-btn cp-btn-ghost" id="a1Volver">← Volver al buscador</button>
        <div id="a1Cabecera" class="a1v-cabecera"></div>
        <div class="a1v-tabs" role="tablist" aria-label="Información de empresa">
          <button type="button" role="tab" id="a1TabResumen" aria-controls="a1Resumen" data-tab="Resumen">Resumen</button>
          <button type="button" role="tab" id="a1TabSimulacion" aria-controls="a1Simulacion" data-tab="Simulacion">Simulación</button>
          <button type="button" role="tab" id="a1TabFinancieros" aria-controls="a1Financieros" data-tab="Financieros">Datos financieros</button>
        </div>
        <section role="tabpanel" id="a1Resumen" aria-labelledby="a1TabResumen"><div class="a1v-grid"><div id="a1AnalisisHost"></div><div id="a1SimResumenHost"></div></div></section>
        <section role="tabpanel" id="a1Simulacion" aria-labelledby="a1TabSimulacion" hidden></section>
        <section role="tabpanel" id="a1Financieros" aria-labelledby="a1TabFinancieros" hidden></section>
      </section>`;
    const placeholder = paso.querySelector('.cp-mode');
    if (placeholder) placeholder.replaceWith(host); else paso.querySelector('.cp-actions')?.before(host);
    if (!host.isConnected) paso.append(host);
    const sub = paso.querySelector('.cp-sub'); if (sub) sub.textContent = 'Explora empresas y consulta su análisis.';
    ui = { texto: $('a1Texto'), opciones: $('a1Sugerencias'), estado: $('a1BusquedaEstado'), detalle: $('a1Detalle') };
    ui.texto.addEventListener('input', () => {
      clearTimeout(timer); S.busqueda++; opciones = []; activo = -1; cerrarLista();
      const q = ui.texto.value.trim(); ui.estado.textContent = '';
      if (q.length < 2) return;
      timer = setTimeout(() => buscar(q), 300);
    });
    ui.texto.addEventListener('keydown', e => {
      if (e.key === 'Escape') { cerrarLista(); return; }
      if (!opciones.length || ui.opciones.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); activo = (activo + (e.key === 'ArrowDown' ? 1 : -1) + opciones.length) % opciones.length; pintarOpciones();
      } else if (e.key === 'Enter' && activo >= 0) { e.preventDefault(); abrirFicha(opciones[activo].ticker); }
    });
    document.addEventListener('click', e => { if (!host.querySelector('.a1v-buscador').contains(e.target)) cerrarLista(); });
    $('a1Volver').addEventListener('click', () => { S.revision++; S.empresa = null; cancelarGET(); ui.detalle.hidden = true; $('a1Inicio').hidden = false; ui.texto.focus(); });
    host.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => seleccionarTab(b.dataset.tab)));
    const tabs = [...host.querySelectorAll('[role="tab"]')];
    tabs.forEach((b, i) => b.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault(); const j = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[j].click(); tabs[j].focus();
    }));
    $('a1Auto').addEventListener('change', () => {
      S.auto = $('a1Auto').checked;
      if (vigente(S.empresa)) { if (S.auto) solicitarAnalisis(S.empresa); else S.empresa.estadoIA.textContent = 'Análisis automático desactivado. Una consulta ya enviada podría continuar.'; }
    });
    $('a1Proposito').addEventListener('change', () => {
      S.proposito = $('a1Proposito').checked; S.auto = false; $('a1Auto').checked = false;
      if (S.empresa) { S.empresa.analisis.replaceChildren(); S.empresa.estadoIA.textContent = 'Cambió el contenido a enviar. Activa nuevamente la autorización.'; }
    });
    return true;
  }
  function cerrarLista() { ui.opciones.hidden = true; ui.texto.setAttribute('aria-expanded', 'false'); ui.texto.removeAttribute('aria-activedescendant'); }
  function pintarOpciones() {
    ui.opciones.replaceChildren();
    opciones.forEach((item, i) => {
      const b = el('button', 'a1v-opcion' + (i === activo ? ' activa' : ''));
      b.type = 'button'; b.id = 'a1Opcion' + i; b.tabIndex = -1; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === activo));
      b.append(el('span', '', item.ticker + ' · ' + item.nombre), el('span', 'a1v-ver', 'Ver ficha →'));
      b.addEventListener('click', () => abrirFicha(item.ticker)); ui.opciones.append(b);
    });
    ui.opciones.hidden = false; ui.texto.setAttribute('aria-expanded', 'true');
    if (activo >= 0) { ui.texto.setAttribute('aria-activedescendant', 'a1Opcion' + activo); document.getElementById('a1Opcion' + activo)?.scrollIntoView({ block: 'nearest' }); }
  }
  async function buscar(q) {
    const n = ++S.busqueda, revision = S.revision; ui.estado.textContent = 'Buscando…';
    try {
      const d = await api('/api/a1/buscar?q=' + encodeURIComponent(q));
      if (n !== S.busqueda || revision !== S.revision || q !== ui.texto.value.trim() || S.vista !== 'a1') return;
      opciones = (Array.isArray(d.items) ? d.items : []).filter(x => /^[A-Z][A-Z0-9.-]{0,14}$/.test(x.ticker || ''));
      activo = -1; ui.estado.textContent = opciones.length ? 'Selecciona Ver ficha.' : 'Sin coincidencias.';
      if (opciones.length) pintarOpciones();
    } catch (e) { if (n === S.busqueda && revision === S.revision) ui.estado.textContent = errorTexto(e); }
  }
  function seleccionarTab(nombre) {
    for (const t of ['Resumen', 'Simulacion', 'Financieros']) {
      $('a1' + t).hidden = t !== nombre;
      const b = $('a1Tab' + t); b.setAttribute('aria-selected', String(t === nombre)); b.tabIndex = t === nombre ? 0 : -1;
    }
    if (S.empresa?.simPanel) (nombre === 'Simulacion' ? $('a1Simulacion') : $('a1SimResumenHost')).append(S.empresa.simPanel);
  }
  async function abrirFicha(ticker) {
    cerrarLista(); clearTimeout(timer); S.busqueda++; S.revision++; cancelarGET();
    const rev = S.revision; S.empresa = null; $('a1Inicio').hidden = true; ui.detalle.hidden = false;
    $('a1Cabecera').replaceChildren(el('p', '', 'Cargando ' + ticker + '…'));
    for (const id of ['a1AnalisisHost', 'a1SimResumenHost', 'a1Simulacion', 'a1Financieros']) $(id).replaceChildren();
    seleccionarTab('Resumen');
    try {
      const d = await api('/api/a1/empresa/' + encodeURIComponent(ticker));
      if (rev !== S.revision || S.vista !== 'a1') return;
      const e = d.empresa, c = d.cotizacion;
      if (e?.ticker !== ticker) throw new Error('La ficha no coincide con el ticker solicitado.');
      const cab = $('a1Cabecera'); cab.replaceChildren(el('h2', '', e.nombre + ' · ' + e.ticker), el('p', 'a1v-nota', [e.bolsa, e.industria].filter(Boolean).join(' · ')), el('div', 'a1v-precio', num(c.precio) + ' ' + (e.moneda || '')), el('p', 'a1v-nota', 'Cotización: ' + fecha(c.fechaCotizacion)));
      const v = { ticker, moneda: e.moneda, perfil: structuredClone(S.perfil), peticionesIA: new Set(), tokenIA: null };
      S.empresa = v;
      const permitidos = new Set(['margenBruto', 'margenOperativo', 'margenNeto', 'crecimientoIngresos', 'crecimientoBpa', 'bpa', 'precioBeneficio']);
      const grid = el('dl', 'a1v-financieros');
      for (const f of d.fundamentales?.campos || []) {
        if (!permitidos.has(f.id)) continue;
        const valor = !f.disponible ? 'No disponible' : num(f.valor) + (f.unidad === 'porcentaje' ? '%' : f.unidad === 'veces' ? ' veces' : f.moneda ? ' ' + f.moneda : '');
        const card = el('div', 'a1v-metrica'); card.append(el('dt', '', f.nombre), el('dd', '', valor), el('small', 'a1v-nota', f.periodo)); grid.append(card);
      }
      $('a1Financieros').append(grid);
      if (!grid.children.length) $('a1Financieros').append(el('p', 'a1v-nota', 'Datos financieros no disponibles.'));
      v.estadoIA = el('p', 'a1v-nota', ''); v.estadoIA.setAttribute('role', 'status'); v.estadoIA.setAttribute('aria-live', 'polite');
      v.analisis = el('div'); const analisisPanel = el('section', 'a1v-card'); analisisPanel.append(el('h3', '', 'Análisis'), v.estadoIA, v.analisis); $('a1AnalisisHost').append(analisisPanel);
      montarSimulacion(v);
      if (S.auto) solicitarAnalisis(v); else v.estadoIA.textContent = 'Activa el análisis automático en la opción de privacidad para generar la evaluación.';
    } catch (e) { if (rev === S.revision) $('a1Cabecera').replaceChildren(el('p', 'a1v-error', errorTexto(e))); }
  }
  function montoCentavos(texto) {
    const s = texto.trim().replace(',', '.'); if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(s)) return null;
    const [a, b = ''] = s.split('.'); const n = Number(a) * 100 + Number(b.padEnd(2, '0'));
    return Number.isSafeInteger(n) && n > 0 && n <= 10000000000 ? n : null;
  }
  function grafica(puntos) {
    if (!Array.isArray(puntos) || puntos.length < 2 || puntos.length > 1000 || puntos.some(p => !Number.isFinite(p.valor) || p.valor <= 0)) throw new Error('Serie histórica no válida.');
    const ts = puntos.map(p => Date.parse(p.fecha + 'T00:00:00Z'));
    if (ts.some((t, i) => !Number.isFinite(t) || (i > 0 && t <= ts[i - 1]))) throw new Error('Fechas históricas no válidas.');
    const crear = (tag, attrs, texto) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v)); if (texto) n.textContent = texto; return n; };
    const max = Math.max(...puntos.map(p => p.valor)) * 1.05;
    const x = i => 85 + 445 * (ts[i] - ts[0]) / (ts[ts.length - 1] - ts[0]);
    const y = n => 175 - 150 * n / max;
    const svg = crear('svg', { viewBox: '0 0 550 215', role: 'img', class: 'a1v-grafica' });
    svg.append(crear('title', {}, 'Evolución mensual del capital hipotético; eje vertical desde cero.'));
    for (const f of [0, 0.5, 1]) { const yy = y(max * f); svg.append(crear('line', { x1: 85, x2: 530, y1: yy, y2: yy, stroke: 'currentColor', 'stroke-opacity': 0.18 }), crear('text', { x: 78, y: yy + 4, 'text-anchor': 'end', fill: 'currentColor', 'font-size': 11 }, dinero(max * f))); }
    svg.append(crear('path', { d: puntos.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.valor)}`).join(' '), fill: 'none', stroke: '#00d9a3', 'stroke-width': 2.5 }), crear('text', { x: 85, y: 204, fill: 'currentColor', 'font-size': 11 }, fecha(puntos[0].fecha)), crear('text', { x: 530, y: 204, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'end' }, fecha(puntos[puntos.length - 1].fecha)));
    return svg;
  }
  function montarSimulacion(v) {
    const p = el('section', 'a1v-card a1v-sim'); v.simPanel = p;
    p.innerHTML = `<h3>Simulación histórica</h3><div class="a1v-controles"><label>Monto USD<input class="cp-input" data-monto inputmode="decimal" type="text" maxlength="12" value="1000"></label><label>Periodo<select class="cp-select" data-periodo><option value="1">Un año</option><option value="2">Dos años</option><option value="3" selected>Tres años</option></select></label></div>`;
    const monto = p.querySelector('[data-monto]'), periodo = p.querySelector('[data-periodo]');
    const estado = el('p', 'a1v-nota'); estado.setAttribute('role', 'status'); const salida = el('div'); p.append(estado, salida); $('a1SimResumenHost').append(p);
    let secuencia = 0, espera;
    async function calcular() {
      const n = ++secuencia, centavos = montoCentavos(monto.value), anios = Number(periodo.value); salida.replaceChildren();
      if (centavos === null) { estado.textContent = 'Monto positivo, hasta dos decimales y sin separadores de miles.'; return; }
      estado.textContent = 'Calculando…'; const clave = JSON.stringify([v.ticker, centavos, anios]);
      try {
        const d = cacheVigente(cacheSim, clave) || await api('/api/a1/simulacion/' + v.ticker + '?' + new URLSearchParams({ anios, centavos }));
        if (!vigente(v) || n !== secuencia) return;
        if (d.ticker !== v.ticker || d.moneda !== 'USD' || d.anios !== anios || Math.round(d.capitalInicial * 100) !== centavos || ![d.valorFinal, d.ganancia, d.rendimientoPorcentual].every(Number.isFinite)) throw new Error('Simulación no válida.');
        const g = grafica(d.puntos); guardarLimitado(cacheSim, clave, d);
        const resumen = el('div', 'a1v-sim-totales'); resumen.append(el('div', '', 'Valor final: ' + dinero(d.valorFinal)), el('div', '', (d.ganancia >= 0 ? 'Ganancia: ' : 'Pérdida: ') + dinero(Math.abs(d.ganancia))), el('div', '', num(d.rendimientoPorcentual) + '% acumulado'));
        salida.append(resumen, g, el('p', 'a1v-nota', `${fecha(d.desde)} a ${fecha(d.hasta)} · Observaciones mensuales. Sin comisiones ni impuestos. Histórico, no proyección.`));
        if (d.advertenciaHistorico || d.actualizacionFallida) salida.append(el('p', 'a1v-error', d.advertenciaHistorico || 'Se utiliza una descarga anterior.'));
        estado.textContent = '';
      } catch (e) { if (vigente(v) && n === secuencia) estado.textContent = errorTexto(e); }
    }
    monto.addEventListener('input', () => { secuencia++; clearTimeout(espera); salida.replaceChildren(); estado.textContent = 'Actualizando monto…'; espera = setTimeout(calcular, 650); });
    periodo.addEventListener('change', () => { clearTimeout(espera); calcular(); });
    if (v.moneda === 'USD') calcular(); else { monto.disabled = true; periodo.disabled = true; estado.textContent = 'Simulación disponible solo para empresas identificadas en USD.'; }
  }
  function pintarAnalisis(v, a) {
    const r = a.resultado, e = a.contextoEntrada;
    if (!r || typeof r.resumen !== 'string' || !e || a.permitirAsignacionCapital !== false) throw new Error('Respuesta de análisis no válida.');
    const fragmento = document.createDocumentFragment();
    const conclusion = a.conclusionPublica;
    if (
      !conclusion ||
      ![
        'favorable',
        'esperar',
        'no_favorable',
        'no_evaluable'
      ].includes(conclusion.estado) ||
      typeof conclusion.titulo !== 'string' ||
      typeof conclusion.texto !== 'string'
    ) {
      throw new Error('El análisis no contiene una conclusión pública válida.');
    }

    fragmento.append(
      el('p', 'a1v-conclusion', conclusion.titulo),
      el('p', 'a1v-texto-analisis', conclusion.texto)
    );
    fragmento.append(el('p', 'a1v-entrada', `Entrada hipotética ${dinero(e.precioEntradaHipotetico)} · Tolerancia ${e.toleranciaPorAccion}% · Referencia ${dinero(e.nivelReferenciaTolerancia)}.`), el('p', 'a1v-nota', 'Referencia hipotética, no límite garantizado de pérdida.'));
    fragmento.append(el('p', 'a1v-nota', `Análisis: ${fecha(a.generadoEn)} · Cotización utilizada: ${fecha(e.fechaPrecioEntrada)}.`));
    v.analisis.replaceChildren(fragmento);
  }
  function solicitarAnalisis(v) {
    if (!vigente(v) || !S.auto) return;
    const incluir = S.proposito, clave = v.ticker + ':' + clavePerfil(v.perfil, incluir);
    const previo = cacheVigente(cacheIA, clave);
    if (previo) { pintarAnalisis(v, previo); v.estadoIA.textContent = 'Análisis reutilizado de esta sesión.'; return; }
    if (v.peticionesIA.has(clave)) return;
    v.peticionesIA.add(clave); v.estadoIA.textContent = 'Análisis en espera…';
    colaIA = colaIA.catch(() => {}).then(async () => {
      if (!vigente(v) || !S.auto || S.proposito !== incluir) { v.peticionesIA.delete(clave); return; }
      const token = {}; v.tokenIA = token; v.estadoIA.textContent = 'Analizando datos y contexto…';
      const usuarioAnterior = cacheVigente(cacheIA, clave);
      if (usuarioAnterior) { pintarAnalisis(v, usuarioAnterior); v.estadoIA.textContent = ''; return; }
      try {
        const d = await api('/api/a1/portafolios/' + v.perfil.portafolioId + '/analisis/' + v.ticker, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ solicitudId: crypto.randomUUID(), consentimientoIA: true, incluirProposito: incluir }) }, 330000);
        if (d.portafolioId !== v.perfil.portafolioId || d.analisis?.ticker !== v.ticker) throw new Error('El análisis no corresponde al contexto.');
        guardarLimitado(cacheIA, clave, d.analisis);
        if (vigente(v) && v.tokenIA === token && S.auto && S.proposito === incluir) { pintarAnalisis(v, d.analisis); v.estadoIA.textContent = ''; }
      } catch (e) {
        if (vigente(v) && v.tokenIA === token) v.estadoIA.textContent = errorTexto(e) + ' No se reintentará automáticamente.';
      }
    });
  }
  document.addEventListener('portafolio:vista', async evento => {
    if (!montar()) return;
    S.revision++; S.busqueda++; clearTimeout(timer); cancelarGET(); S.empresa = null; S.vista = evento.detail?.vista;
    if (S.vista !== 'a1') return;
    const id = Number(evento.detail.portafolioId), rev = S.revision;
    S.id = id; S.perfil = null; S.auto = false; S.proposito = false; cacheIA.clear();
    $('a1Auto').checked = false; $('a1Proposito').checked = false; $('a1Inicio').hidden = false; ui.detalle.hidden = true; ui.texto.disabled = true; ui.texto.value = ''; cerrarLista(); $('a1Perfil').textContent = ''; ui.estado.textContent = 'Cargando perfil…';
    try {
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Vuelve al formulario para guardar el perfil.');
      const p = await api('/api/a1/portafolios/' + id + '/contexto');
      if (rev !== S.revision) return;
      S.perfil = p; $('a1Perfil').textContent = `Perfil moderado · Horizonte ${p.perfil.horizonte} años · Tolerancia ${p.perfil.toleranciaPorAccion}% por acción`;
      ui.texto.disabled = false; ui.estado.textContent = 'Escribe para ver sugerencias.';
    } catch (e) { if (rev === S.revision) ui.estado.textContent = errorTexto(e); }
  });
})();
