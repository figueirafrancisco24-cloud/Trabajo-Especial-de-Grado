(() => {
  'use strict';
  const lk = document.createElement('link');
  lk.rel = 'stylesheet'; lk.href = 'mejoras-v2.css';
  document.head.appendChild(lk);

  const TZ = 'America/Caracas';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const num = (n, d = 2) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const usd = (n) => '$' + num(n, 2);
  const acc = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  const fechaLocal = (iso) => (iso ? new Date(iso).toLocaleDateString('es-VE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
  const PERIODOS = { '3-5': 'De 3 a 5 años', '5-7': 'De 5 a 7 años', '7-10': 'De 7 a 10 años' };
  const esperar = (cond, fn, intentos = 80, ms = 250) => {
    if (cond()) { fn(); return; }
    let n = 0;
    const t = setInterval(() => { if (cond()) { clearInterval(t); fn(); } else if (++n >= intentos) clearInterval(t); }, ms);
  };
  async function api(url, method) {
    const r = await fetch(url, { method: method || 'GET', credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo completar la acción.');
    return d;
  }

  /* ========== 1) Lista "Portafolios inactivos" (dentro de Portafolio > Información) ========== */
  (() => {
    const st = { lista: [], actual: null };
    let selects = [];
    const etiqueta = (p) => (window.TEG_SEL && window.TEG_SEL.etiqueta
      ? window.TEG_SEL.etiqueta(p)
      : ((p && p.nombre && String(p.nombre).trim()) ? p.nombre : 'Portafolio ' + (p ? p.numero : '')));

    function nuevoSelector(ref) {
      const sel = el('select', 'vp-btn inx-select');
      sel.setAttribute('aria-label', 'Portafolios inactivos');
      if (ref) {
        const cs = window.getComputedStyle(ref);
        sel.style.fontFamily = cs.fontFamily; sel.style.fontSize = cs.fontSize; sel.style.fontWeight = cs.fontWeight;
        sel.style.letterSpacing = cs.letterSpacing; sel.style.lineHeight = cs.lineHeight;
        sel.style.height = cs.height; sel.style.borderRadius = cs.borderRadius;
        sel.style.paddingTop = cs.paddingTop; sel.style.paddingBottom = cs.paddingBottom; sel.style.paddingLeft = cs.paddingLeft;
      }
      sel.addEventListener('change', () => { const id = Number(sel.value); sel.value = ''; if (id) abrir(id); });
      selects = selects.filter((s) => s.isConnected);
      selects.push(sel);
      return sel;
    }
    function pintar() {
      selects = selects.filter((s) => s.isConnected);
      selects.forEach((sel) => {
        sel.innerHTML = '';
        const n = st.lista.length;
        const o0 = el('option', null, 'Portafolios inactivos (' + n + ')'); o0.value = '';
        sel.appendChild(o0);
        st.lista.forEach((p) => { const o = el('option', null, etiqueta(p) + ' · ' + fechaLocal(p.creado_en)); o.value = String(p.id); sel.appendChild(o); });
        sel.disabled = n === 0; sel.value = '';
      });
    }
    function montar() {
      const vInfo = document.getElementById('ptInformacion');
      if (!vInfo) return;
      const izq = vInfo.querySelector('.vp-actions-l');
      if (izq && !izq.querySelector('.inx-select')) {
        izq.appendChild(nuevoSelector(izq.querySelector('button')));
        pintar();
      }
      const vacio = vInfo.querySelector('.vp-cargando .vp-btn');
      if (vacio && !vacio.parentNode.querySelector('.inx-select')) {
        vacio.insertAdjacentElement('afterend', nuevoSelector(vacio));
        pintar();
      }
    }
    async function refrescar() {
      try { const d = await api('/api/portafolios-lista'); st.lista = d.inactivos || []; pintar(); } catch (_) { /* conserva la lista */ }
    }

    const modal = el('div', 'inx-modal'); modal.hidden = true;
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = '<div class="inx-card">' +
      '<span class="inx-badge">Inactivo</span>' +
      '<h2 class="inx-title" id="inxT"></h2>' +
      '<div class="inx-sub" id="inxSub"></div>' +
      '<div class="inx-body" id="inxBody"></div>' +
      '<div class="inx-error" id="inxErr" hidden></div>' +
      '<div class="inx-actions">' +
      '<button type="button" class="inx-btn inx-ghost" id="inxCerrar">Cerrar</button>' +
      '<button type="button" class="inx-btn inx-primary" id="inxActivar">Activar portafolio</button>' +
      '</div></div>';
    document.body.appendChild(modal);
    const $ = (id) => modal.querySelector('#' + id);
    const cerrar = () => { modal.hidden = true; st.actual = null; };
    $('inxCerrar').addEventListener('click', cerrar);
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrar(); });

    function tile(l, v, extra) {
      const t = el('div', 'inx-tile' + (extra ? ' ' + extra : ''));
      t.appendChild(el('div', 'inx-l', l)); t.appendChild(el('div', 'inx-v', v));
      return t;
    }
    function detalle(d) {
      const body = $('inxBody'); body.innerHTML = '';
      const p = d.portafolio, lotes = d.lotes || [];
      const g = el('div', 'inx-tiles');
      g.appendChild(tile('Motivo', p.motivo, 'wide'));
      g.appendChild(tile('Periodo de tiempo', PERIODOS[p.periodo] || p.periodo));
      g.appendChild(tile('Riesgo a tolerar por acción', p.riesgo + '%'));
      g.appendChild(tile('Modo', p.modo === 'A1' ? 'A1 · Modo IA' : p.modo === 'B1' ? 'B1 · Añadir activos' : '—'));
      body.appendChild(g);
      const r = el('div', 'inx-tiles');
      r.appendChild(tile('Activos', String(d.activos.length)));
      r.appendChild(tile('Lotes de compra', String(new Set(lotes.map((l) => String(l.fecha_compra || l.fecha).slice(0, 10))).size)));
      r.appendChild(tile('Total invertido', usd(lotes.reduce((a, l) => a + Number(l.monto), 0))));
      body.appendChild(r);
      d.activos.forEach((a) => {
        const ls = lotes.filter((l) => l.simbolo === a.simbolo);
        const inv = ls.reduce((s, l) => s + Number(l.monto), 0), cant = ls.reduce((s, l) => s + Number(l.cantidad), 0);
        const row = el('div', 'inx-act');
        const izq = el('div'); izq.appendChild(el('span', 'inx-tk', a.simbolo)); izq.appendChild(document.createTextNode(a.nombre || a.simbolo));
        row.appendChild(izq);
        row.appendChild(el('div', 'inx-sub', ls.length ? ls.length + (ls.length === 1 ? ' lote · ' : ' lotes · ') + usd(inv) + ' · ' + acc(cant) + ' acciones' : 'Sin compras registradas'));
        body.appendChild(row);
      });
    }
    async function abrir(id) {
      const p = st.lista.find((x) => x.id === id); if (!p) return;
      st.actual = p;
      $('inxT').textContent = etiqueta(p);
      $('inxSub').textContent = 'Creado el ' + fechaLocal(p.creado_en) + ' · Solo lectura: activa el portafolio para volver a usarlo';
      $('inxBody').innerHTML = ''; $('inxBody').appendChild(el('div', 'inx-load', 'Cargando portafolio…'));
      $('inxErr').hidden = true;
      const b = $('inxActivar'); b.disabled = false; b.textContent = 'Activar portafolio';
      modal.hidden = false; b.focus();
      try { const d = await api('/api/portafolios/' + id); if (st.actual === p) detalle(d); }
      catch (e) { $('inxBody').innerHTML = ''; $('inxBody').appendChild(el('div', 'inx-load', e.message)); }
    }
    $('inxActivar').addEventListener('click', async () => {
      const p = st.actual; if (!p) return;
      const b = $('inxActivar'); b.disabled = true; b.textContent = 'Activando…'; $('inxErr').hidden = true;
      try {
        await api('/api/portafolios/' + p.id + '/activar', 'PUT');
        cerrar();
        const S = window.TEG_SEL;
        if (S) { await S.refrescar(); S.fijar(p.id, 'programatico'); }
        await refrescar();
        if (window.TEG_INFO) window.TEG_INFO.irAInformacion();
      } catch (e) { $('inxErr').textContent = e.message; $('inxErr').hidden = false; b.disabled = false; b.textContent = 'Activar portafolio'; }
    });

    window.TEG_INACTIVOS = { refrescar };
    document.addEventListener('teg:lista', refrescar);
    esperar(() => document.getElementById('ptInformacion'), () => {
      new MutationObserver(montar).observe(document.getElementById('ptInformacion'), { childList: true });
      montar();
    });
    refrescar();
  })();

  /* ========== 2) Eje X cada 90 días (y eje Y a la izquierda en BCV vs. inflación) ========== */
  const EJE = (() => {
    const DIA = 86400000;
    const ms = (iso) => Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z');
    const p2 = (n) => String(n).padStart(2, '0');
    const sumar = (ini, n) => new Date(ms(ini) + n * DIA);
    const corta = (d) => p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1) + '/' + String(d.getUTCFullYear()).slice(2);
    const dias = (ini, f) => Math.round((ms(f) - ms(ini)) / DIA);

    function ajustarEjesY(chart) {
      const cfg = chart.config.options;
      if (cfg.scales.y) cfg.scales.y.display = false;
      if (cfg.scales.y1) {
        cfg.scales.y1.position = 'left';
        cfg.scales.y1.grid = { color: 'rgba(255,255,255,0.05)', drawOnChartArea: true };
      }
      chart.data.datasets.forEach((ds) => {
        if (ds.yAxisID === 'y1') ds.label = 'Portafolio en USD (eje izquierdo)';
      });
    }

    function aplicar(chart, datos) {
      if (!chart || !datos) return;
      const esBcv = chart.canvas && chart.canvas.id === 'ptLinea';
      if (esBcv) ajustarEjesY(chart);
      if (datos.fechas && datos.fechas.length) {
        const inicio = esBcv ? datos.fechas[0] : (datos.inicio || datos.fechas[0]);
        const hoy = datos.hoy || datos.fechas[datos.fechas.length - 1];
        const max = Math.max(1, dias(inicio, hoy));
        chart.data.labels = [];
        chart.data.datasets.forEach((ds) => {
          ds.data = datos.fechas.map((f, i) => { const v = ds.data[i]; const y = (v && typeof v === 'object') ? v.y : v; return { x: dias(inicio, f), y: y == null ? null : y }; });
        });
        const cfg = chart.config.options;
        cfg.scales.x = {
          type: 'linear', min: 0, max,
          grid: { color: 'rgba(255,255,255,0.03)', drawTicks: false }, border: { color: '#1f2733' },
          ticks: { color: '#5b6472', maxRotation: 0, autoSkip: false, stepSize: 90, font: { family: 'JetBrains Mono', size: 11 }, callback: (v) => (v >= max ? 'Hoy' : (v > 0 && max - v < 20 ? '' : corta(sumar(inicio, v)))) }
        };
        const tt = (cfg.plugins && cfg.plugins.tooltip) || {};
        cfg.plugins.tooltip = Object.assign({}, tt, { callbacks: Object.assign({}, tt.callbacks, {
          title: (items) => (items.length ? (items[0].parsed.x >= max ? 'Hoy · ' : '') + corta(sumar(inicio, items[0].parsed.x)) : '')
        }) });
      }
      chart.update('none');
    }
    return { aplicar };
  })();
  window.TEG_EJE = EJE;

  esperar(() => window.TEG_TECNICO && window.Chart, () => {
    const T = window.TEG_TECNICO, rc = T.renderChart, rr = T.renderReal;
    T.renderChart = (d, demo) => { rc(d, demo); if (d && d.series) EJE.aplicar(window.Chart.getChart('tecChart'), d); };
    T.renderReal = (d, demo) => { rr(d, demo); if (d) EJE.aplicar(window.Chart.getChart('tecRealChart'), d); };
  });

  /* ========== 3) Guía con pasos: Rendimiento real vs. Fisher ========== */
  esperar(() => document.getElementById('tecRealCard'), () => {
    const real = document.getElementById('tecRealCard');
    if (document.getElementById('fxCard')) return;
    const card = el('div', 'card tec-card'); card.id = 'fxCard';
    const head = el('div', 'card-head'); const hd = el('div');
    hd.appendChild(el('h2', null, 'Guía de la gráfica'));
    hd.appendChild(el('div', 'muted small', 'Cómo leer Rendimiento real vs. Fisher, paso a paso'));
    head.appendChild(hd); card.appendChild(head);

    const leyenda = el('div', 'fx-legend');
    const item = (clase, titulo, texto) => {
      const r = el('div', 'fx-leg-item');
      r.appendChild(el('span', 'fx-sw ' + clase));
      const t = el('div'); t.appendChild(el('b', null, titulo)); t.appendChild(el('span', null, texto));
      r.appendChild(t); leyenda.appendChild(r);
    };
    item('is-line', 'Línea verde', 'Tu portafolio, medido en bolívares.');
    item('is-dash', 'Línea naranja punteada', 'Fisher: cuánto subieron los precios.');
    item('is-axis', 'Eje horizontal', 'El tiempo, con una marca cada 90 días.');
    item('is-axis', 'Eje vertical', 'Porcentaje acumulado desde tu primera compra.');
    card.appendChild(leyenda);

    const sec = (titulo, textos, fisher) => {
      const s = el('div', 'fx-sec'); const t = el('h3', 'fx-t');
      t.appendChild(el('span', 'fx-dot' + (fisher ? ' is-fisher' : ''))); t.appendChild(document.createTextNode(titulo));
      s.appendChild(t); textos.forEach((x) => s.appendChild(el('p', 'fx-p', x)));
      card.appendChild(s);
    };
    sec('Rendimiento total', [
      'Cuánto creció tu dinero, en bolívares, desde que compraste.',
      'Tiene dos motores: el precio de tus acciones y la subida del dólar (tasa del BCV).'
    ]);
    sec('Fisher (inflación)', [
      'Cuánto subieron los precios en ese mismo tiempo. Es la meta mínima.',
      'Si tu dinero crece menos que esto, compras menos que antes.'
    ], true);
    sec('Rendimiento real', [
      'Lo que ganaste de verdad, ya descontada la inflación.',
      'Fórmula: (1 + total) ÷ (1 + inflación) − 1. Positivo = ganas poder de compra; negativo = lo pierdes.'
    ]);

    const pasos = el('div', 'fx-steps');
    [['Mira dónde termina la línea verde.', 'Ese es tu rendimiento total.'],
     ['Compárala con la naranja.', 'Es lo que subieron los precios.'],
     ['¿Verde arriba o abajo?', 'Arriba: ganas poder de compra. Abajo: lo pierdes.']].forEach((x, i) => {
      const s = el('div', 'fx-step'); s.appendChild(el('span', 'fx-step-n', String(i + 1)));
      const t = el('div'); t.appendChild(el('b', null, x[0])); t.appendChild(el('span', null, x[1]));
      s.appendChild(t); pasos.appendChild(s);
    });
    card.appendChild(pasos);

    const ej = el('div', 'fx-sec fx-ej'); const ejBox = el('div'); ej.appendChild(ejBox); card.appendChild(ej);
    card.appendChild(el('p', 'fx-nota', 'La línea naranja termina antes de «Hoy» porque el BCV publica la inflación de cada mes con retraso. Información educativa, no asesoría de inversión.'));
    real.insertAdjacentElement('afterend', card);

    const leer = (k) => {
      const n = real.querySelector('[data-k="' + k + '"]'); if (!n) return null;
      const v = parseFloat(n.textContent.replace(/[^0-9,+\-.]/g, '').replace(/\./g, '').replace(',', '.'));
      return Number.isFinite(v) ? v : null;
    };
    const p = (v) => (v < 0 ? '-' : '+') + num(Math.abs(v), 2) + '%';
    function ejemplo() {
      const nom = leer('nominal'), fis = leer('fisher'), rea = leer('real');
      ejBox.innerHTML = '';
      if (nom == null || fis == null || rea == null) { ejBox.appendChild(el('p', 'fx-p', 'Tu ejemplo aparecerá cuando el BCV publique la inflación del mes de tu primera compra.')); return; }
      ejBox.appendChild(el('p', 'fx-p', 'Con tus números: tu dinero creció ' + p(nom) + ' y los precios subieron ' + p(fis) + '. Resultado real: ' + p(rea) + '. '
        + (rea > 0 ? 'Tu portafolio le gana a la inflación.' : rea < 0 ? 'Tu portafolio pierde poder de compra.' : 'Tu portafolio apenas sigue a la inflación.')));
    }
    let pend = false;
    new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; ejemplo(); }); })
      .observe(real, { subtree: true, childList: true, characterData: true });
    ejemplo();
  });

  /* ========== 4) Tarjeta "Acciones invertidas" (Portafolio > Información) ========== */
  esperar(() => document.getElementById('ptInformacion'), () => {
    const vInfo = document.getElementById('ptInformacion');
    function poner() {
      const wrap = vInfo.querySelector('.vp-info');
      if (!wrap || wrap.querySelector('.ai-card')) return;
      const S = window.TEG_SEL; if (!S || !S.id) return;
      const act = Array.from(wrap.children).find((c) => { const h = c.querySelector && c.querySelector('.vp-h2'); return h && h.textContent.trim() === 'Activos y compras'; });
      if (!act) return;
      const card = el('div', 'vp-card ai-card');
      card.appendChild(el('h2', 'vp-h2', 'Acciones invertidas'));
      const cont = el('div', 'ai-grid'); card.appendChild(cont);
      act.insertAdjacentElement('afterend', card);
      cargar(S.id, cont);
    }
    async function cargar(id, cont) {
      cont.appendChild(el('div', 'ai-msg', 'Calculando el retorno de tus acciones…'));
      let det, an = null;
      try {
        [det, an] = await Promise.all([api('/api/portafolios/' + id), api('/api/portafolios/' + id + '/analisis').catch(() => null)]);
      } catch (e) { cont.innerHTML = ''; cont.appendChild(el('div', 'ai-msg', e.message)); return; }
      if (!cont.isConnected) return;
      cont.innerHTML = '';
      if (!det.activos.length) { cont.appendChild(el('div', 'ai-msg', 'Este portafolio todavía no tiene acciones guardadas.')); return; }
      const barras = {}; ((an && an.barras) || []).forEach((b) => { barras[b.simbolo] = b; });
      const sinPrecio = (an && an.sinPrecio) || [];
      det.activos.forEach((a) => {
        const ls = (det.lotes || []).filter((l) => l.simbolo === a.simbolo);
        const inv = ls.reduce((s, l) => s + Number(l.monto), 0), cant = ls.reduce((s, l) => s + Number(l.cantidad), 0);
        const b = sinPrecio.includes(a.simbolo) ? null : barras[a.simbolo];
        const it = el('div', 'ai-item');
        it.appendChild(el('span', 'vp-tk-badge', a.simbolo));
        it.appendChild(el('div', 'ai-name', a.nombre || a.simbolo));
        const fila = (rot, valor, clase) => {
          const r = el('div', 'ai-row'); r.appendChild(el('span', 'ai-l', rot));
          const v = el('span', 'ai-v' + (clase ? ' ' + clase : ''));
          if (Array.isArray(valor)) { valor.forEach((x) => v.appendChild(el('small', null, x))); } else v.textContent = valor;
          r.appendChild(v); it.appendChild(r);
        };
        fila('Costo promedio', cant > 0 ? usd(inv / cant) : '—');
        fila('Monto invertido', ls.length ? usd(inv) : '—');
        if (b && b.ganancia != null && b.rendimiento != null) {
          const s = b.ganancia < 0 ? '-' : '+';
          fila('Retorno total', [s + '$' + num(Math.abs(b.ganancia), 2), s + num(Math.abs(b.rendimiento), 2) + '%'], b.ganancia < 0 ? 'ai-neg' : 'ai-pos');
        } else fila('Retorno total', '—');
        cont.appendChild(it);
      });
    }
    new MutationObserver(poner).observe(vInfo, { childList: true });
    poner();
  });
})();
