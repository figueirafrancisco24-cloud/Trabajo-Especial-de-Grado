(() => {
  'use strict';
  if (window.LUMEN_SELECCION_A1_V1) return;
  window.LUMEN_SELECCION_A1_V1 = true;
  let elementos = null;
  let observador = null;
  let ocupado = false;
  let empresa = null;
  const nodo = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };
  const estado = () => window.TEG_ACTIVOS?.leer();
  function montar() {
    const host = document.getElementById('a1Panel');
    if (!host || !window.TEG_ACTIVOS) return false;
    if (elementos?.host === host) return true;
    observador?.disconnect();
    const detalle = host.querySelector('#a1Detalle');
    const cabecera = host.querySelector('#a1Cabecera');
    if (!detalle || !cabecera) return false;
    const accion = nodo('div', 'cp-actions');
    const agregar = nodo('button', 'cp-btn cp-btn-primary', 'Agregar activo');
    agregar.type = 'button'; agregar.disabled = true;
    accion.append(agregar); detalle.append(accion);
    const seccion = nodo('section', 'a1v-card');
    const titulo = nodo('h3', '', 'Activos seleccionados');
    const conteo = nodo('p', 'a1v-nota');
    const lista = nodo('div', 'cp-assets');
    const mensaje = nodo('p', 'a1v-nota');
    mensaje.setAttribute('role','status'); mensaje.setAttribute('aria-live','polite');
    const acciones = nodo('div','cp-actions');
    const siguiente = nodo('button','cp-btn cp-btn-primary','Siguiente →');
    siguiente.type = 'button';
    acciones.append(siguiente);
    seccion.append(titulo,conteo,lista,mensaje,acciones); host.append(seccion);
    elementos = {host,cabecera,agregar,conteo,lista,mensaje,siguiente};
    agregar.addEventListener('click', async () => {
      const s = estado();
      if (!empresa || !s || ocupado) return;
      const activo = {...empresa};
      await ejecutar(() => window.TEG_ACTIVOS.agregar(activo,s.id),'Activo agregado y guardado en el borrador. No se registró una compra.');
    });
    siguiente.addEventListener('click', async () => {
      const s = estado(); if (!s || ocupado) return;
      await ejecutar(() => window.TEG_ACTIVOS.siguiente(s.id),'');
    });
    observador = new MutationObserver(leerEmpresa);
    observador.observe(cabecera,{childList:true,subtree:true,characterData:true});
    leerEmpresa(); pintar(); return true;
  }
  function leerEmpresa() {
    empresa = null;
    const texto = elementos?.cabecera.querySelector('h2')?.textContent || '';
    const m = texto.match(/^(.*?)\s*·\s*([A-Z][A-Z0-9.-]{0,14})\s*$/);
    if (m) {
      const precio = elementos.cabecera.querySelector('.a1v-precio')?.textContent || '';
      const moneda = precio.match(/\b([A-Z]{3})\s*$/)?.[1] || '';
      empresa = {simbolo:m[2],nombre:m[1].trim(),bolsa:'',moneda};
    }
    pintar();
  }
  async function ejecutar(tarea,exito) {
    ocupado = true; elementos.mensaje.textContent = 'Guardando…'; pintar();
    try { await tarea(); elementos.mensaje.textContent = exito; }
    catch(e) { elementos.mensaje.textContent = e.message || 'No se pudo completar la acción.'; }
    finally { ocupado = false; pintar(); }
  }
  function pintar() {
    if (!elementos) return;
    const s = estado(); if (!s) return;
    const bloqueado = ocupado || s.ocupado;
    const agregada = empresa && s.activos.some(a => a.simbolo === empresa.simbolo);
    elementos.agregar.textContent = agregada ? 'Agregado' : 'Agregar activo';
    elementos.agregar.disabled = bloqueado || !empresa || !!agregada || s.vista !== 'a1';
    elementos.siguiente.disabled = bloqueado || !s.activos.length || s.vista !== 'a1';
    elementos.conteo.textContent = s.activos.length + (s.activos.length === 1 ? ' activo' : ' activos');
    elementos.lista.replaceChildren();
    if (!s.activos.length) elementos.lista.append(nodo('p','a1v-nota','Aún no has agregado activos.'));
    for (const a of s.activos) {
      const fila = nodo('div','cp-asset');
      const info = nodo('div','cp-asset-info');
      info.append(nodo('div','cp-asset-tk',a.simbolo),nodo('div','cp-asset-name',a.nombre));
      const quitar = nodo('button','cp-asset-rm','✕'); quitar.type = 'button';
      quitar.disabled = bloqueado; quitar.setAttribute('aria-label','Quitar '+a.simbolo);
      quitar.addEventListener('click',() => ejecutar(() => window.TEG_ACTIVOS.quitar(a.simbolo,s.id),'Lista actualizada.'));
      fila.append(info,quitar); elementos.lista.append(fila);
    }
  }
  document.addEventListener('portafolio:vista',e => {
    if (e.detail?.vista === 'a1') {
      montar(); if (elementos) { elementos.mensaje.textContent=''; leerEmpresa(); }
    }
  });
  document.addEventListener('portafolio:activos',pintar);
})();
