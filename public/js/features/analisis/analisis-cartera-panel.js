(() => {
  'use strict';
  // LUMEN_CARTERA_IA  LUMEN_CARTERA_IA2
  const panel = document.getElementById('panel-tecnico');
  if (!panel) return;
  const lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'css/modals/analisis-cartera.css'; document.head.appendChild(lk);
  const el = (t, c, s) => { const n = document.createElement(t); if (c) n.className = c; if (s != null) n.textContent = s; return n; };
  const ETQ = { favorable: 'Favorable', mixta: 'Mixta', desfavorable: 'Desfavorable', insuficiente: 'Sin datos' };
  const NOMBRE = { concentracion: 'Concentración', diversificacion: 'Diversificación', riesgo: 'Riesgo', salud: 'Salud de las empresas', desempeno: 'Desempeño frente a la inflación', asignacion: 'Asignación' };
  const PRIO = { alta: 'Prioridad alta', media: 'Prioridad media', baja: 'Prioridad baja' };
  const ORDEN = { alta: 0, media: 1, baja: 2 };
  const INTRO = 'Pulsa «Analizar portafolio»: el servidor calcula las métricas con tus datos y Gemini explica el veredicto en palabras sencillas. No ejecuta operaciones ni cambia el veredicto. El resultado se guarda 24 horas.';
  let token = 0;

  const card = el('section', 'card tec-card ac-card'); card.id = 'tecCarteraCard';
  const head = el('div', 'card-head');
  const tit = el('div'); tit.append(el('h2', '', 'Análisis de cartera'),
    el('div', 'muted small', 'Concentración, diversificación, riesgo, salud y desempeño del portafolio completo'));
  const btn = el('button', 'ac-btn', 'Analizar portafolio'); btn.type = 'button';
  head.append(tit, btn);
  const cuerpo = el('div', 'ac-body');
  cuerpo.append(el('p', 'muted small', INTRO));
  card.append(head, cuerpo);
  panel.append(card);

  const idActual = () => (window.TEG_SEL && window.TEG_SEL.id) || null;
  function reiniciar() { token++; btn.disabled = false; btn.textContent = 'Analizar portafolio'; cuerpo.replaceChildren(el('p', 'muted small', INTRO)); }
  document.addEventListener('teg:portafolio', reiniciar);

  const listaSugerencias = (recs, porque) => {
    const ul = el('ul');
    recs.slice().sort((a, b) => (ORDEN[a.prioridad] ?? 3) - (ORDEN[b.prioridad] ?? 3)).forEach((r) => {
      const li = el('li'); li.append(el('strong', '', r.titulo), el('span', '', ' — ' + ((porque && porque[r.codigo]) || r.detalle)), el('span', 'ac-ia-pr', PRIO[r.prioridad] || ''));
      ul.append(li);
    });
    return ul;
  };
  const listaLimitaciones = (lim) => { const ul = el('ul', 'ac-ia-lim'); (lim || []).forEach((t) => ul.append(el('li', '', t))); return ul; };

  // Con redaccion: justificacion + sugerencias + limitaciones dentro del bloque de IA
  function bloqueIA(data) {
    const caja = el('div', 'ac-ia');
    const n = data.narrativa;
    if (!n) {
      caja.append(el('div', 'ac-ia-t', 'Explicación con IA no disponible'));
      caja.append(el('p', 'muted small', data.narrativaError || (data.narrativa === undefined ? 'El servidor respondió con una versión anterior del análisis, sin redacción. Reinícialo (Control + C y arrancar de nuevo).' : 'No se generó la redacción.')));
      return caja;
    }
    const a = data.analisis;
    const porque = {}; (n.narrativa.sugerencias || []).forEach((s) => { porque[s.codigo] = s.porque; });
    caja.append(el('div', 'ac-ia-t', 'Por qué este veredicto (explicado con Gemini)'));
    caja.append(el('p', 'ac-ia-resumen', n.narrativa.justificacion));
    if (a.recomendaciones && a.recomendaciones.length) { caja.append(el('h4', '', 'Qué conviene estudiar')); caja.append(listaSugerencias(a.recomendaciones, porque)); }
    if (a.limitaciones && a.limitaciones.length) { caja.append(el('h4', '', 'Limitaciones')); caja.append(listaLimitaciones(a.limitaciones)); }
    caja.append(el('p', 'muted small', n.validacion + ' Generado ' + new Date(n.generadoEn).toLocaleString('es-VE', { timeZone: 'America/Caracas' }) + '.'));
    return caja;
  }

  function pintar(data) {
    const a = data.analisis, v = a.veredicto;
    const caja = el('div', 'ac-veredicto ac-' + v.estado);
    caja.append(el('div', 'ac-ver-t', v.titulo));
    if (v.texto) caja.append(el('div', 'ac-ver-p', v.texto));
    const filas = el('div', 'ac-filtros');
    for (const [k, f] of Object.entries(a.filtros || {})) {
      const fila = el('div', 'ac-filtro');
      const cab = el('div', 'ac-filtro-cab'); cab.append(el('span', 'ac-filtro-n', NOMBRE[k] || k), el('span', 'ac-badge ac-b-' + f.estado, ETQ[f.estado] || f.estado));
      fila.append(cab, el('div', 'ac-filtro-m', f.motivo));
      filas.append(fila);
    }
    const nodos = [caja, bloqueIA(data)];
    if (a.posiciones && a.posiciones.length) {
      const tb = el('table', 'ac-tabla'); const th = el('tr'); ['Acción', 'Industria', 'Peso', 'Rend.'].forEach((t) => th.append(el('th', '', t))); tb.append(th);
      a.posiciones.forEach((x) => { const tr = el('tr'); tr.append(el('td', '', x.simbolo), el('td', '', x.industria || '—'), el('td', '', x.peso + ' %'), el('td', x.rendimiento < 0 ? 'neg' : 'pos', (x.rendimiento > 0 ? '+' : '') + x.rendimiento + ' %')); tb.append(tr); });
      nodos.push(tb);
    }
    nodos.push(filas);
    // Si no hay redaccion, sugerencias y limitaciones se muestran abajo para no perder esa informacion
    if (!data.narrativa) {
      if (a.recomendaciones && a.recomendaciones.length) {
        nodos.push(el('h3', 'ac-h', 'Sugerencias para estudiar'));
        a.recomendaciones.forEach((r) => { const d = el('div', 'ac-rec ac-p-' + r.prioridad); d.append(el('div', 'ac-rec-t', r.titulo), el('div', 'ac-rec-p', r.detalle), el('div', 'ac-rec-pr', PRIO[r.prioridad] || '')); nodos.push(d); });
      }
      const lim = el('div', 'ac-lim'); lim.append(el('h4', '', 'Limitaciones')); lim.append(listaLimitaciones(a.limitaciones)); nodos.push(lim);
    }
    const edad = data.desdeCache ? ' Resultado guardado hace ' + (data.guardadoHaceMin || 0) + ' min (se conserva 24 h).' : '';
    nodos.push(el('p', 'muted small', 'Calculado ' + new Date(data.generado).toLocaleString('es-VE', { timeZone: 'America/Caracas' }) + '.' + edad + ' Fuentes: ' + data.fuentes.precios + '; ' + data.fuentes.industria + '. Evaluación orientativa: no es una orden ni una asesoría personalizada.'));
    cuerpo.replaceChildren(...nodos);
  }

  async function analizar(refrescar) {
    const id = idActual();
    if (!id) { cuerpo.replaceChildren(el('p', 'muted small', 'Elige un portafolio primero.')); return; }
    const mi = ++token; btn.disabled = true; btn.textContent = 'Analizando…';
    cuerpo.replaceChildren(el('p', 'muted small', 'Calculando métricas y redactando la explicación (puede tardar hasta un minuto)…'));
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 170000);
    try {
      const r = await fetch('/api/portafolios/' + id + '/analisis-cartera' + (refrescar ? '?refrescar=1' : ''), { credentials: 'same-origin', signal: ctrl.signal });
      if (r.status === 401) { location.replace('/login'); return; }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((d.error || 'No se pudo completar el análisis.') + ' [HTTP ' + r.status + ']');
      if (mi !== token || idActual() !== id || d.portafolioId !== id) return;
      if (d.sinCompras) { cuerpo.replaceChildren(el('p', 'muted small', 'Este portafolio aún no tiene compras guardadas.')); return; }
      pintar(d);
    } catch (e) {
      if (mi === token) cuerpo.replaceChildren(el('p', 'ac-error', e.name === 'AbortError' ? 'La espera terminó; el servidor podría seguir trabajando. Inténtalo de nuevo en un momento.' : e.message));
    } finally { clearTimeout(timer); if (mi === token) { btn.disabled = false; btn.textContent = 'Volver a analizar'; } }
  }
  btn.addEventListener('click', () => analizar(btn.textContent === 'Volver a analizar'));
})();
