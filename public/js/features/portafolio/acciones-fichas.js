(() => {
  'use strict';
  // LUMEN_FICHAS_V1: fichas de "Acciones invertidas" con compras, Reinvertir y Vender.
  const el = (t, c, s) => { const n = document.createElement(t); if (c) n.className = c; if (s != null) n.textContent = s; return n; };
  const num = (n, d = 2) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const usd = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : '$' + num(n, 2));
  const acc = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  const fcorta = (iso) => { if (!iso) return '—'; const s = String(iso).slice(0, 10).split('-'); return s[2] + '/' + s[1] + '/' + s[0]; };
  const signo = (v) => (v < 0 ? '-' : '+');
  const hoyCaracas = () => new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);

  async function api(url, method, body) {
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 60000);
    try {
      const r = await fetch(url, { method: method || 'GET', credentials: 'same-origin', signal: ctrl.signal,
        headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
      if (r.status === 401) { location.replace('/login'); throw new Error('Sesión expirada.'); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error((d.error || 'No se pudo completar la acción.') + ' [HTTP ' + r.status + ']'); e.datos = d; throw e; }
      return d;
    } catch (e) { if (e.name === 'AbortError') throw new Error('Tiempo de espera agotado. Revisa el portafolio antes de repetir la operación.'); throw e; }
    finally { clearTimeout(timer); }
  }

  async function recargar() {
    const S = window.TEG_SEL;
    try { if (S && S.refrescar) await S.refrescar(); } catch (_) { /* se recarga igual */ }
    document.dispatchEvent(new CustomEvent('teg:portafolio', { detail: { id: S && S.id } }));
    if (window.TEG_INFO && window.TEG_INFO.mostrar) window.TEG_INFO.mostrar();
  }

  // ---------- Ventana modal (misma familia visual que el aviso de guardado) ----------
  function ventana({ titulo, texto, nodos, aceptar, cancelar, peligro, espera, alAceptar }) {
    const previo = document.activeElement;
    const fondo = el('div', 'ge-modal alta-modal af-modal');
    fondo.setAttribute('role', 'dialog'); fondo.setAttribute('aria-modal', 'true');
    const card = el('div', 'ge-card af-card');
    const h = el('h3', '', titulo); card.append(h);
    if (texto) card.append(el('p', '', texto));
    (nodos || []).forEach((n) => card.append(n));
    const err = el('div', 'af-err'); err.hidden = true; err.setAttribute('role', 'alert'); card.append(err);
    const fila = el('div', 'alta-modal-botones');
    const no = el('button', 'cp-btn cp-btn-ghost', cancelar || 'Volver'); no.type = 'button';
    const ok = el('button', 'ge-btn' + (peligro ? ' af-peligro' : ''), aceptar); ok.type = 'button';
    if (cancelar !== false) fila.append(no);
    if (aceptar) fila.append(ok);
    card.append(fila); fondo.append(card);
    let ocupado = false, cerrado = false, cuenta = null;
    const api2 = {
      fondo, card, ok, err,
      error(m) { err.textContent = m || ''; err.hidden = !m; },
      cerrar() {
        if (cerrado) return; cerrado = true; clearInterval(cuenta);
        document.removeEventListener('keydown', teclas, true); fondo.remove();
        if (previo && previo.isConnected) previo.focus({ preventScroll: true });
      },
      ocupado(v) { ocupado = v; no.disabled = v; }
    };
    function teclas(e) { if (e.key === 'Escape' && !ocupado) { e.preventDefault(); e.stopImmediatePropagation(); api2.cerrar(); } }
    document.addEventListener('keydown', teclas, true);
    no.addEventListener('click', () => { if (!ocupado) api2.cerrar(); });
    fondo.addEventListener('mousedown', (e) => { if (e.target === fondo && !ocupado) api2.cerrar(); });
    ok.addEventListener('click', () => alAceptar && alAceptar(api2));
    document.body.append(fondo);
    if (espera) {
      let n = espera; ok.disabled = true; const t0 = aceptar; ok.textContent = t0 + ' (' + n + ')';
      cuenta = setInterval(() => { n -= 1; if (n <= 0) { clearInterval(cuenta); ok.disabled = false; ok.textContent = t0; } else ok.textContent = t0 + ' (' + n + ')'; }, 1000);
    }
    (aceptar && !espera ? ok : no).focus();
    return api2;
  }

  function aviso(titulo, texto, boton) {
    return new Promise((res) => {
      const icono = el('div', 'ge-icon'); icono.setAttribute('aria-hidden', 'true');
      icono.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline class="ge-check" points="5 13 10 18 19 7"/></svg>';
      const v = ventana({ titulo, texto, nodos: [], aceptar: boton || 'Aceptar', cancelar: false, alAceptar: (w) => { w.cerrar(); res(); } });
      v.card.insertBefore(icono, v.card.firstChild);
    });
  }

  const campo = (rot, nodo) => { const c = el('label', 'af-campo'); c.append(el('span', 'af-campo-l', rot), nodo); return c; };
  const dato = (rot, nodo) => { const c = el('div', 'af-dato'); c.append(el('span', 'af-campo-l', rot), nodo); return c; };

  // ---------- Reinvertir ----------
  function reinvertir(id, a) {
    const hoy = hoyCaracas();
    const fecha = el('input', 'cp-input'); fecha.type = 'date'; fecha.value = hoy; fecha.max = hoy; fecha.min = '1990-01-01';
    const monto = el('input', 'cp-input'); monto.type = 'number'; monto.min = '0.01'; monto.step = '0.01'; monto.inputMode = 'decimal'; monto.placeholder = '0,00';
    const refP = el('div', 'af-ref', '—'), refC = el('div', 'af-ref', '—');
    const cuerpo = el('div', 'af-form'); cuerpo.append(campo('Fecha de compra', fecha), campo('Dinero a invertir (USD)', monto), dato('Precio de referencia', refP), dato('Acciones adicionales', refC));
    let precio = null, tok = 0, enviando = false;
    const w = ventana({
      titulo: 'Reinvertir en ' + a.simbolo,
      texto: 'Registra una compra adicional (nuevo lote) para aumentar el peso de esta acción. Es un registro de referencia: no ejecuta una orden real.',
      nodos: [cuerpo], aceptar: 'Reinvertir', cancelar: 'Cancelar',
      alAceptar: async (x) => {
        const m = Number(monto.value);
        enviando = true; x.ocupado(true); x.ok.disabled = true; x.ok.textContent = 'Guardando…'; x.error('');
        try {
          const d = await api('/api/portafolios/' + id + '/reinversiones', 'POST', { simbolo: a.simbolo, fecha: fecha.value, monto: m, precioConfirmado: precio });
          x.cerrar();
          await aviso('Compra registrada', 'Se añadió el lote #' + d.lote + ' de ' + a.simbolo + ': ' + usd(d.monto) + ' a ' + usd(d.precio) + ' (' + acc(d.cantidad) + ' acciones).', 'Aceptar');
          await recargar();
        } catch (e) {
          enviando = false; x.ocupado(false); x.ok.textContent = 'Reinvertir'; x.error(e.message);
          if (e.datos && e.datos.precio) cargarPrecio(); else validar();
        }
      }
    });
    function validar() {
      const m = Number(monto.value);
      const ok = precio > 0 && Number.isFinite(m) && m >= 0.01 && Math.abs(m * 100 - Math.round(m * 100)) < 1e-6 && fecha.value && fecha.value <= hoy && fecha.value >= '1990-01-01';
      w.ok.disabled = !ok || enviando;
      refC.textContent = precio > 0 && m > 0 ? acc(m / precio) : '—';
    }
    async function cargarPrecio() {
      const t = ++tok; precio = null; refP.textContent = 'Cargando…'; validar();
      if (!fecha.value) { refP.textContent = '—'; return; }
      try {
        const d = await api('/api/activos/precio?simbolo=' + encodeURIComponent(a.simbolo) + '&fecha=' + encodeURIComponent(fecha.value));
        if (t !== tok) return;
        if (d.moneda !== 'USD' || !(d.precio > 0)) throw new Error('No hay cotización en USD.');
        precio = d.precio; refP.textContent = usd(precio) + (d.fechaPrecio && d.fechaPrecio !== fecha.value ? ' (cierre del ' + fcorta(d.fechaPrecio) + ')' : '');
      } catch (e) { if (t !== tok) return; refP.textContent = 'No disponible'; w.error(e.message); }
      validar();
    }
    fecha.addEventListener('change', () => { w.error(''); cargarPrecio(); });
    monto.addEventListener('input', validar);
    w.ok.disabled = true; cargarPrecio();
  }

  // ---------- Vender ----------
  function vender(id, a) {
    const refP = el('div', 'af-ref', 'Cargando…'), res = el('div', 'af-ref', '—');
    const nodos = [];
    const tieneCompras = a.cantidad > 0;
    if (tieneCompras) {
      const g = el('div', 'af-form');
      g.append(dato('Acciones', el('div', 'af-ref', acc(a.cantidad))), dato('Precio de referencia hoy', refP), dato('Invertido', el('div', 'af-ref', usd(a.invertido))), dato('Resultado estimado', res));
      nodos.push(g);
    }
    nodos.push(el('p', 'af-nota', 'Se quitará ' + a.simbolo + ' del seguimiento y del análisis del sistema. El historial de sus compras y la venta quedan archivados. No se ejecuta ninguna orden con un corredor.'));
    let precio = null;
    const w = ventana({
      titulo: 'Vender ' + a.simbolo,
      texto: tieneCompras ? 'Registra la venta de toda la posición al precio de referencia de hoy.' : 'Esta acción no tiene compras registradas: solo se quitará de la lista.',
      nodos, aceptar: 'Registrar venta', cancelar: 'Cancelar', peligro: true, espera: 3,
      alAceptar: async (x) => {
        if (tieneCompras && !(precio > 0)) { x.error('Espera a que cargue el precio de referencia.'); return; }
        x.ocupado(true); x.ok.disabled = true; x.ok.textContent = 'Registrando…'; x.error('');
        try {
          const d = await api('/api/portafolios/' + id + '/ventas', 'POST', { simbolo: a.simbolo, precioConfirmado: precio });
          x.cerrar();
          await aviso('Venta registrada', d.ingreso != null
            ? a.simbolo + ' salió del portafolio: ' + usd(d.ingreso) + ' (' + signo(d.ganancia) + usd(Math.abs(d.ganancia)) + ' frente a lo invertido).'
            : a.simbolo + ' salió del seguimiento del portafolio.', 'Aceptar');
          await recargar();
        } catch (e) {
          x.ocupado(false); x.ok.disabled = false; x.ok.textContent = 'Registrar venta'; x.error(e.message);
          if (e.datos && e.datos.precio) { precio = e.datos.precio; pintarRef(); }
        }
      }
    });
    function pintarRef() {
      refP.textContent = usd(precio);
      const ing = a.cantidad * precio, g = ing - a.invertido;
      res.textContent = usd(ing) + ' (' + signo(g) + usd(Math.abs(g)) + ')';
      res.className = 'af-ref ' + (g < 0 ? 'af-neg' : 'af-pos');
    }
    if (tieneCompras) {
      api('/api/activos/precio?simbolo=' + encodeURIComponent(a.simbolo) + '&fecha=' + encodeURIComponent(hoyCaracas()))
        .then((d) => { if (d.moneda !== 'USD' || !(d.precio > 0)) throw new Error('No hay cotización en USD.'); precio = d.precio; pintarRef(); })
        .catch((e) => { refP.textContent = 'No disponible'; w.error(e.message); });
    }
  }

  // ---------- Fichas ----------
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
    const datos = det.activos.map((a) => {
      const ls = (det.lotes || []).filter((l) => l.simbolo === a.simbolo).sort((x, y) => x.lote - y.lote);
      const invertido = ls.reduce((s, l) => s + Number(l.monto), 0), cantidad = ls.reduce((s, l) => s + Number(l.cantidad), 0);
      const b = sinPrecio.includes(a.simbolo) ? null : barras[a.simbolo];
      const valor = b && b.valor != null ? b.valor : null;
      return { a, ls, invertido, cantidad, b, valor, precioActual: b ? b.precioActual : null };
    });
    const totalValor = datos.reduce((s, d) => s + (d.valor != null ? d.valor : d.invertido), 0);
    datos.forEach((d) => {
      const { a, ls, invertido, cantidad, b, valor } = d;
      const it = el('div', 'ai-item af-ficha');
      const cab = el('div', 'af-cab'); cab.append(el('span', 'vp-tk-badge', a.simbolo)); if (a.bolsa) cab.append(el('span', 'vp-tag', a.bolsa)); it.append(cab);
      it.append(el('div', 'ai-name', a.nombre || a.simbolo));
      const fila = (rot, valorTxt, clase) => {
        const r = el('div', 'ai-row'); r.append(el('span', 'ai-l', rot));
        const v = el('span', 'ai-v' + (clase ? ' ' + clase : ''));
        if (Array.isArray(valorTxt)) valorTxt.forEach((x) => v.append(el('small', null, x))); else v.textContent = valorTxt;
        r.append(v); it.append(r);
      };
      fila('Precio actual', d.precioActual > 0 ? usd(d.precioActual) : '—');
      fila('Acciones', cantidad > 0 ? acc(cantidad) : '—');
      fila('Costo promedio', cantidad > 0 ? usd(invertido / cantidad) : '—');
      fila('Monto invertido', ls.length ? usd(invertido) : '—');
      fila('Valor actual', valor != null ? usd(valor) : '—');
      fila('Peso en el portafolio', totalValor > 0 ? num(((valor != null ? valor : invertido) / totalValor) * 100, 1) + ' %' : '—');
      if (b && b.ganancia != null && b.rendimiento != null) {
        const s = signo(b.ganancia);
        fila('Retorno total', [s + '$' + num(Math.abs(b.ganancia), 2), s + num(Math.abs(b.rendimiento), 2) + '%'], b.ganancia < 0 ? 'ai-neg' : 'ai-pos');
      } else fila('Retorno total', '—');

      const det2 = el('details', 'af-compras');
      det2.append(el('summary', '', ls.length ? 'Compras (' + ls.length + ')' : 'Sin compras registradas'));
      if (ls.length) {
        const t = el('div', 'af-tabla');
        ['Lote', 'Fecha', 'Precio', 'Invertido', 'Acciones'].forEach((x) => t.append(el('span', 'af-th', x)));
        ls.forEach((l) => { [ '#' + l.lote, fcorta(l.fecha_compra), usd(l.precio), usd(l.monto), acc(l.cantidad)].forEach((x, i) => t.append(el('span', 'af-td' + (i === 0 ? ' af-n' : ''), x))); });
        det2.append(t);
      }
      it.append(det2);

      const acciones = el('div', 'af-acciones');
      const bR = el('button', 'af-btn af-btn-r', 'Reinvertir'); bR.type = 'button';
      const bV = el('button', 'af-btn af-btn-v', 'Vender'); bV.type = 'button';
      const info = { simbolo: a.simbolo, cantidad, invertido };
      bR.addEventListener('click', () => reinvertir(id, info));
      bV.addEventListener('click', () => vender(id, info));
      acciones.append(bR, bV); it.append(acciones);
      cont.append(it);
    });
  }

  window.TEG_FICHAS = { cargar };
})();
