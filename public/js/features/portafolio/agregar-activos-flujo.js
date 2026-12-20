(() => {
  'use strict';
  let panel, pasoActivos, pasoCompras, buscador;
  let estado=null, version=0, guardando=false, abriendo=false;
  const el=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s!=null)n.textContent=s;return n;};
  const usd=n=>new Intl.NumberFormat('es-VE',{style:'currency',currency:'USD'}).format(n);
  const cantidad=n=>new Intl.NumberFormat('es-VE',{maximumFractionDigits:8}).format(n);
  const hoy=()=>new Date().toISOString().slice(0,10);
  const ver=id=>panel.querySelector('#alta_'+id);
  async function api(url,method='GET',body) {
    const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),60000);
    try {
      const r=await fetch(url,{method,credentials:'same-origin',signal:ctrl.signal,
        headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
      if(r.status===401){location.replace('/login');throw new Error('Sesión vencida.');}
      const d=await r.json().catch(()=>({}));
      if(!r.ok) {
        const ruta = new URL(url, location.origin).pathname;
        throw new Error(
          (typeof d.error === 'string'
            ? d.error
            : 'El servidor rechazó la solicitud sin un detalle legible.')
          + ' [HTTP ' + r.status + ' · ' + method + ' ' + ruta + ']'
        );
      }
      return d;
    } catch(e) {if(e.name==='AbortError')throw new Error('Tiempo de espera agotado. Si estabas guardando, revisa el portafolio antes de reintentar.');throw e;}
    finally {clearTimeout(timer);}
  }
  function mensaje(id,t){const n=ver(id);n.textContent=t;n.hidden=!t;}
  function clonar(id) {
    const base=document.getElementById(id);
    if(!base)throw new Error('No se encontró la interfaz base de selección y compras.');
    const copia=base.cloneNode(true);
    for(const n of [copia,...copia.querySelectorAll('[id]')])if(n.id)n.id='alta_'+n.id;
    for(const n of copia.querySelectorAll('[for]'))n.htmlFor='alta_'+n.htmlFor;
    return copia;
  }
  function montar() {
    if(panel)return;
    if(typeof window.TEG_CP?.crearBuscadorActivos!=='function')throw new Error('No se cargó el buscador compartido.');
    panel=el('section','tab-panel alta-activos-flujo');panel.id='panel-agregar-activos';
    const wrap=el('div','cp-wrap');
    const destino=el('p','cp-hint');destino.id='alta_destino';
    const pasos=el('div','cp-stepper');
    pasos.innerHTML='<div class="cp-step" data-alta-paso="1"><span class="cp-step-n">1</span><span>Activos nuevos</span></div><div class="cp-step-line"></div><div class="cp-step" data-alta-paso="2"><span class="cp-step-n">2</span><span>Primera compra</span></div>';
    pasoActivos=clonar('cpPasoB1');pasoCompras=clonar('cpPasoL');
    pasoActivos.querySelector('.cp-eyebrow').textContent='Agregar activos · Paso 1';
    pasoActivos.querySelector('.cp-title').textContent='Selecciona los nuevos activos';
    pasoActivos.querySelector('.cp-sub').textContent='Añade las acciones que todavía no estén registradas en este portafolio.';
    pasoCompras.querySelector('.cp-eyebrow').textContent='Agregar activos · Paso 2';
    pasoCompras.querySelector('.cp-title').textContent='Registra la primera compra';
    pasoCompras.querySelector('.cp-sub').textContent='Indica la fecha y el monto invertido de cada activo. El sistema calcula precio de referencia y cantidad.';
    pasoCompras.querySelector('.cp-lotes-help')?.remove();
    verEn(pasoActivos,'cpBuscadorHost').replaceChildren();
    verEn(pasoActivos,'cpActivos').replaceChildren();
    verEn(pasoCompras,'cpLotes').replaceChildren();
    const totalLabel=verEn(pasoCompras,'cpTotLotes').previousElementSibling;
    if(totalLabel)totalLabel.textContent='Activos nuevos';
    wrap.append(destino,pasos,pasoActivos,pasoCompras);panel.append(wrap);document.querySelector('main').append(panel);
    const nota=el('p','cp-hint','Los precios son referencias de Yahoo; guardar no ejecuta una operación con un corredor.');
    ver('cpTotales').after(nota);
    buscador=window.TEG_CP.crearBuscadorActivos(ver('cpBuscadorHost'),{
      yaAgregado:s=>!estado || estado.existentes.has(s) || estado.nuevos.some(a=>a.simbolo===s),
      alElegir:a=>{
        if(!estado || guardando || estado.existentes.has(a.simbolo) || estado.nuevos.some(x=>x.simbolo===a.simbolo))return;
        if(estado.existentes.size+estado.nuevos.length>=50){mensaje('cpErrorB1','Máximo 50 activos por portafolio.');return;}
        estado.nuevos.push({...a});pintarActivos();
      }
    });
    ver('cpAtrasB1').textContent='Cancelar';ver('cpAtrasB1').addEventListener('click',cancelar);
    ver('cpSiguienteB1').addEventListener('click',()=>{if(estado?.nuevos.length){construirCompras();mostrar(2);}});
    ver('cpAtrasL').addEventListener('click',()=>{if(!guardando)mostrar(1);});
    ver('cpGuardarL').addEventListener('click',guardar);
    ver('cpGuardarL').textContent='Guardar activos';
    ver('cpFaltaL').textContent='';
    for(const id of ['cpErrorB1','cpErrorL','cpOkL'])mensaje(id,'');
  }
  function verEn(n,id){return n.querySelector('#alta_'+id);}
  function mostrar(paso){
    pasoActivos.hidden=paso!==1;pasoCompras.hidden=paso!==2;estado.paso=paso;
    panel.querySelectorAll('[data-alta-paso]').forEach(n=>{const k=Number(n.dataset.altaPaso);n.classList.toggle('is-active',k===paso);n.classList.toggle('is-done',k<paso);});
    window.scrollTo({top:0,behavior:'auto'});
  }
  function pintarActivos(){
    const cont=ver('cpActivos');cont.replaceChildren();mensaje('cpErrorB1','');
    for(const a of estado.nuevos){
      const card=el('div','cp-asset');const info=el('div','cp-asset-info');
      info.append(el('div','cp-asset-tk',a.simbolo),el('div','cp-asset-name',a.nombre || ''));card.append(info);
      if(a.bolsa)card.append(el('span','cp-res-tag',a.bolsa));
      const quitar=el('button','cp-asset-rm','×');quitar.type='button';quitar.setAttribute('aria-label','Quitar '+a.simbolo);
      quitar.addEventListener('click',()=>{estado.nuevos=estado.nuevos.filter(x=>x!==a);delete estado.compras[a.simbolo];pintarActivos();});
      card.append(quitar);cont.append(card);
    }
    const n=estado.nuevos.length;ver('cpActivosCount').textContent=n+(n===1?' activo nuevo':' activos nuevos');
    ver('cpActivosVacio').hidden=n>0;ver('cpSiguienteB1').disabled=!n;
  }
  function valida(l){const m=Number(l.monto);return l.estado==='ok' && l.moneda==='USD' && Number.isFinite(m) && m>0 && m<=1e9 && Math.abs(m*100-Math.round(m*100))<0.00001 && l.fecha>='1990-01-01' && l.fecha<=hoy() && l.cantidad>0;}
  function totales(){
    if(!estado)return;
    const compras=estado.nuevos.map(a=>estado.compras[a.simbolo]).filter(Boolean);
    ver('cpTotLotes').textContent=estado.nuevos.length;
    ver('cpTotMonto').textContent=usd(compras.reduce((s,l)=>s+(Number(l.monto)||0),0));
    const faltan=estado.nuevos.length-compras.filter(valida).length;
    ver('cpGuardarL').disabled=guardando || faltan>0 || !compras.length;
    ver('cpFaltaL').textContent=faltan?'Completa fecha, monto y referencia de '+faltan+' activo(s).':'';
  }
  function refrescar(l){
    l.cantidad=l.precio>0?Math.round((Number(l.monto)/l.precio)*1e8)/1e8:0;
    if(l.refs){
      l.refs.precio.replaceChildren(el('span',l.estado==='error'?'cp-bad':'',l.estado==='ok'?usd(l.precio):l.estado==='cargando'?'Cargando…':'No disponible'));
      if(l.estado==='ok' && l.fechaPrecio!==l.fecha)l.refs.precio.append(el('small','cp-sub-note','Cierre del '+l.fechaPrecio));
      l.refs.precio.title=l.error || '';
      l.refs.acciones.textContent=l.estado==='ok' && l.cantidad>0?cantidad(l.cantidad):'—';
      l.refs.row.classList.toggle('is-error',l.estado==='error');
    }
    totales();
  }
  async function precio(simbolo,l){
    const turno=version;const tok=++l.token;l.estado='cargando';l.precio=null;refrescar(l);
    try{
      if(!l.fecha || l.fecha<'1990-01-01' || l.fecha>hoy())throw new Error('Revisa la fecha.');
      const p=await api('/api/activos/precio?'+new URLSearchParams({simbolo,fecha:l.fecha}));
      if(turno!==version || tok!==l.token)return;
      if(p.moneda!=='USD' || !Number.isFinite(p.precio) || p.precio<=0)throw new Error('No hay referencia USD válida.');
      l.precio=p.precio;l.fechaPrecio=p.fechaPrecio || l.fecha;l.moneda=p.moneda;l.estado='ok';l.error='';
    }catch(e){if(turno!==version || tok!==l.token)return;l.estado='error';l.error=e.message;}
    refrescar(l);
  }
  function construirCompras(){
    const cont=ver('cpLotes');cont.replaceChildren();mensaje('cpErrorL','');mensaje('cpOkL','');
    for(const a of estado.nuevos){
      const l=estado.compras[a.simbolo] ||= {fecha:hoy(),monto:'',precio:null,estado:'idle',token:0};
      const card=el('div','cp-tk-card');const head=el('div','cp-tk-head');const ident=el('div','cp-tk-id');
      ident.append(el('span','cp-tk-badge',a.simbolo),el('div','cp-tk-name',a.nombre || a.simbolo));head.append(ident);card.append(head);
      const cab=el('div','cp-lote cp-lote-cab');
      ['Lote','Fecha de compra','Precio unitario','Dinero invertido (USD)','Acciones compradas',''].forEach(t=>cab.append(el('span','',t)));card.append(cab);
      const row=el('div','cp-lote');const campo=(t,n)=>{const c=el('div','cp-lf');c.append(el('span','cp-lf-label',t),n);return c;};
      const fecha=el('input','cp-input cp-in-sm');fecha.type='date';fecha.value=l.fecha;fecha.min='1990-01-01';fecha.max=hoy();fecha.setAttribute('aria-label','Fecha de compra de '+a.simbolo);
      const monto=el('input','cp-input cp-in-sm');monto.type='number';monto.min='0.01';monto.max='1000000000';monto.step='0.01';monto.value=l.monto;monto.placeholder='0,00';monto.inputMode='decimal';monto.setAttribute('aria-label','Dinero invertido en '+a.simbolo);
      const precioN=el('div','cp-readonly');const acciones=el('div','cp-readonly cp-shares','—');
      row.append(campo('Lote',el('div','cp-lote-n','#1')),campo('Fecha de compra',fecha),campo('Precio unitario',precioN),campo('Dinero invertido (USD)',monto),campo('Acciones compradas',acciones),el('div','cp-lf'));
      l.refs={row,precio:precioN,acciones};
      fecha.addEventListener('change',()=>{l.fecha=fecha.value;precio(a.simbolo,l);});
      monto.addEventListener('input',()=>{l.monto=monto.value;refrescar(l);});
      card.append(row);cont.append(card);
      if(l.estado==='ok')refrescar(l);else precio(a.simbolo,l);
    }
    totales();
  }
  function volver(){
    version++;estado=null;panel.classList.remove('active');
    window.TEG_INFO?.irAInformacion();
  }
  function cancelar(){if(guardando)return;if(estado?.nuevos.length && !confirm('¿Descartar la selección y los datos de estas nuevas compras?'))return;volver();}

  // LUMEN_MODAL_ALTA_V1: misma familia visual que guardado-exitoso.
  function ventanaAlta({titulo,texto,detalle='',aceptar='Aceptar',cancelar=false,exito=false}) {
    return new Promise(resolve=>{
      const previo=document.activeElement;
      const fondo=el('div','ge-modal alta-modal');
      fondo.setAttribute('role',exito?'alertdialog':'dialog');
      fondo.setAttribute('aria-modal','true');
      fondo.setAttribute('aria-labelledby','altaModalTitulo');
      fondo.setAttribute('aria-describedby','altaModalTexto');
      const card=el('div','ge-card');
      const icono=el('div','ge-icon');icono.setAttribute('aria-hidden','true');
      icono.innerHTML=exito
        ? '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline class="ge-check" points="5 13 10 18 19 7"/></svg>'
        : '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg>';
      const h=el('h3','',titulo);h.id='altaModalTitulo';
      const p=el('p','',texto);p.id='altaModalTexto';
      card.append(icono,h,p);
      if(detalle){const d=el('div','alta-modal-detalle',detalle);card.append(d);}
      const botones=el('div','alta-modal-botones');
      const ok=el('button','ge-btn',aceptar);ok.type='button';
      let no=null;
      if(cancelar){no=el('button','cp-btn cp-btn-ghost','Volver');no.type='button';botones.append(no);}
      botones.append(ok);card.append(botones);fondo.append(card);
      const bloquear=[...document.querySelectorAll('body > main, body > header, body > footer, body > nav')].map(n=>({n,inert:n.inert}));
      bloquear.forEach(x=>x.n.inert=true);
      const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
      document.body.append(fondo);
      let terminado=false;
      function cerrar(valor){
        if(terminado)return;terminado=true;
        document.removeEventListener('keydown',teclas,true);
        fondo.remove();bloquear.forEach(x=>x.n.inert=x.inert);
        document.body.style.overflow=overflow;
        if(previo?.isConnected && !previo.disabled)previo.focus({preventScroll:true});
        resolve(valor);
      }
      function teclas(e){
        if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cerrar(!cancelar);}
        else if(e.key==='Tab'){
          const opciones=no?[no,ok]:[ok];
          const i=opciones.indexOf(document.activeElement);
          e.preventDefault();e.stopImmediatePropagation();
          opciones[(i+(e.shiftKey?-1:1)+opciones.length)%opciones.length].focus();
        }
      }
      ok.addEventListener('click',()=>cerrar(true));
      no?.addEventListener('click',()=>cerrar(false));
      document.addEventListener('keydown',teclas,true);
      (no || ok).focus();
    });
  }

  async function guardar(){
    if(guardando || !estado || !estado.nuevos.length)return;
    if(!estado.nuevos.every(a=>valida(estado.compras[a.simbolo]))){mensaje('cpErrorL','Completa los datos y las referencias de todos los activos.');return;}
    const id=estado.id;
    const compras=estado.nuevos.map(a=>({activo:{simbolo:a.simbolo,nombre:(a.nombre || '').slice(0,120),bolsa:(a.bolsa || '').slice(0,30),moneda:'USD'},fecha:estado.compras[a.simbolo].fecha,monto:Number(estado.compras[a.simbolo].monto),precioConfirmado:estado.compras[a.simbolo].precio}));
    const cuerpo={compras};
    if(new TextEncoder().encode(JSON.stringify(cuerpo)).length>9800){mensaje('cpErrorL','La selección supera el tamaño de solicitud permitido. Reduce el número de activos en esta incorporación.');return;}
    const total=compras.reduce((s,x)=>s+x.monto,0);
    const detalle=compras.map(x=>x.activo.simbolo+' · '+x.fecha+' · '+usd(x.monto)).join('\n');
    guardando=true;mensaje('cpErrorL','');const controles=[...panel.querySelectorAll('input,button')];controles.forEach(n=>n.disabled=true);
    try{
      const aceptado=await ventanaAlta({
        titulo:'Confirmar nuevos activos',
        texto:'Se añadirá una primera compra por activo a «'+estado.nombre+'». Las compras anteriores no se modificarán.',
        detalle:detalle+'\n\nTotal invertido: '+usd(total),
        aceptar:'Guardar activos',cancelar:true
      });
      if(!aceptado)return;
      const d=await api('/api/portafolios/'+id+'/incorporaciones','POST',cuerpo);
      estado.nuevos=[];estado.compras={};
      mensaje('cpOkL','');
      // Solo se muestra éxito después de la confirmación del servidor.
      await ventanaAlta({
        titulo:'Activos guardados exitosamente',
        texto:d.total+(d.total===1?' activo añadido':' activos añadidos')+' a tu portafolio. Las compras anteriores se conservaron.',
        aceptar:'Ver portafolio',exito:true
      });
      try{await window.TEG_SEL?.refrescar();}catch{}
      volver();
    }catch(e){mensaje('cpErrorL',e.message);}
    finally{guardando=false;controles.forEach(n=>n.disabled=false);if(estado)totales();}
  }
  async function abrir(valor,nombre){
    if(abriendo || guardando)return;
    const id=Number(valor);if(!Number.isSafeInteger(id)||id<=0)throw new Error('Portafolio inválido.');
    if(window.TEG_CP?.haySinGuardar?.())throw new Error('Hay cambios pendientes en el formulario actual.');
    if(estado?.nuevos.length && !confirm('¿Descartar la incorporación actual y abrir otra?'))return;
    abriendo=true;
    try{
      const lista=await api('/api/portafolios-lista');
      const item=(lista.portafolios || []).find(p=>Number(p.id)===id);
      if(!item)throw new Error('El portafolio no está disponible o está inactivo.');
      const d=await api('/api/portafolios/'+id);
      montar();version++;
      estado={id,nombre:window.TEG_SEL?.etiqueta(item) || nombre || 'Portafolio',existentes:new Set([...(d.activos || []),...(d.lotes || [])].map(a=>a.simbolo)),nuevos:[],compras:{},paso:1};
      buscador.limpiar();pintarActivos();ver('destino').textContent='Portafolio: '+estado.nombre;
      document.querySelectorAll('.tab-panel').forEach(n=>n.classList.remove('active'));
      document.querySelectorAll('.tabs .tab').forEach(n=>{n.classList.remove('active');n.setAttribute('aria-selected','false');});
      panel.classList.add('active');
      document.dispatchEvent(new CustomEvent('portafolio:vista',{detail:{vista:'agregar-activos',portafolioId:id}}));
      mostrar(1);
    }finally{abriendo=false;}
  }
  document.addEventListener('click',e=>{
    if(!panel?.classList.contains('active') || !e.target.closest('.tabs .tab, #btnCrearPortafolio, #btnCrearOtroPortafolio'))return;
    if(guardando || (estado?.nuevos.length && !confirm('¿Salir y descartar los nuevos activos sin guardar?'))){e.preventDefault();e.stopImmediatePropagation();return;}
    version++;estado=null;panel.classList.remove('active');
  },true);
  window.addEventListener('beforeunload',e=>{if(guardando || (panel?.classList.contains('active') && estado?.nuevos.length)){e.preventDefault();e.returnValue='';}});
  window.TEG_ALTA={abrir};
})();
