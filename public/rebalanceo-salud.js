(() => {
  'use strict';
  // LUMEN_COMPACTO_V1 + LUMEN_CANDIDATA_V1: estudio individual = parrafo inicial; la accion de mayor perdida se compara con las demas posiciones.
  let version=0;
  let cola=Promise.resolve();
  const recientes=new Map();
  const nodo=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const titulos={mantener_seguimiento:'Mantener con seguimiento',esperar_reevaluar:'Esperar y reevaluar',evaluar_reduccion:'Evaluar una reducción',estudiar_compra_adicional:'Estudiar una compra adicional — no es una orden',no_evaluable:'No evaluable con las evidencias disponibles'};
  const FILTROS={negocio:'negocio',tecnica:'técnica',noticias:'noticias',encaje:'encaje con tu perfil'};
  const pct=(n)=>Math.abs(Number(n)).toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2});
  const vigente=(v,id,host)=>v===version&&window.TEG_SEL?.id===id&&host.isConnected;

  // [PURO:INICIO] Origen = la posicion con mayor perdida. Cada item: {ticker,rendimiento,estado,tolerancia,resultado}
  function desfavorables(r){return Object.keys(FILTROS).filter(k=>r&&r.filtros&&r.filtros[k]&&r.filtros[k].estado==='desfavorable').map(k=>FILTROS[k]);}
  function origenPorPerdida(lista){return lista.slice().sort((a,b)=>a.rendimiento-b.rendimiento)[0];}
  function textoOrigen(lista){
    if(!lista.length)return null;
    const o=origenPorPerdida(lista),r=o.resultado,critica=o.estado==='critica',desf=desfavorables(r);
    const lineas=['Es la posición con mayor pérdida: '+pct(o.rendimiento)+' % '+(critica?'(superó la tolerancia de '+o.tolerancia+' %).':'(en vigilancia; tolerancia '+o.tolerancia+' %).')];
    lineas.push(desf.length?'Filtros desfavorables: '+desf.join(', ')+'.':'Ningún filtro del estudio es desfavorable.');
    lineas.push('Su estudio individual plantea «'+(titulos[r.accion]||r.accion)+'».');
    return {ticker:o.ticker,titulo:o.ticker+' · −'+pct(o.rendimiento)+' %',lineas};
  }
  // [PURO:FIN]

  function pintarSugerencia(host,lista,id){
    host.querySelector('.rebal-sug')?.remove();
    const t=textoOrigen(lista);if(!t)return;
    const box=nodo('div','rebal-sug');
    box.append(nodo('div','rebal-sug-k','Acción a rebalancear'),nodo('h4','',t.titulo));
    t.lineas.forEach(l=>box.append(nodo('p','rebal-why',l)));
    const cand=nodo('div','rebal-cand');cand.append(nodo('div','rebal-sug-k','Candidata que recibiría los fondos'));
    box.append(cand,nodo('p','muted small','Sugerencia orientativa entre las posiciones de este portafolio; no es una orden.'));
    host.append(box);
    document.dispatchEvent(new CustomEvent('rebalanceo:origen',{detail:{portafolioId:id,ticker:t.ticker,contenedor:cand}}));
  }

  function limpiar(){version++;document.getElementById('rebalSaludHost')?.remove();}
  document.addEventListener('teg:portafolio',limpiar);
  document.addEventListener('rebalanceo:datos',evento=>{
    const d=evento.detail;
    const id=Number(d?.portafolio?.id);
    if(!Number.isSafeInteger(id)||window.TEG_SEL?.id!==id)return;
    limpiar();const v=version;
    const card=document.getElementById('tecRebalCard');if(!card)return;
    const seguimiento=d.tecnico?.seguimiento;
    // Un estudio guardado solo se descarta si la posicion se recupera por encima de -5 %
    const recuperadas=(seguimiento?.posiciones||[]).filter(p=>!p.requiereSalud&&Number.isFinite(p.rendimiento)&&p.rendimiento>-5).map(p=>p.simbolo);
    if(recuperadas.length){
      for(const k of [...recientes.keys()]){try{const a=JSON.parse(k);if(a[0]===id&&recuperadas.includes(a[1]))recientes.delete(k);}catch{/* clave ajena */}}
      fetch('/api/a1/portafolios/'+id+'/salud-vigencia',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({tickers:recuperadas})}).catch(()=>{});
    }
    const vigiladas=(seguimiento?.posiciones||[]).filter(p=>p.requiereSalud===true);
    if(!vigiladas.length)return;
    const host=nodo('section','rebal-list');host.id='rebalSaludHost';
    host.append(nodo('h3','', 'Estudio de salud individual'),nodo('p','muted small',
      'El estudio se guarda hasta que cambie la cartera, se venda la acción o se recupere por encima de −5 %. Si hace falta generarlo, se envían a Gemini las evidencias de la posición. No se ejecutan operaciones.'));
    card.append(host);
    const filaCartera=JSON.stringify(seguimiento.posiciones.map(p=>[p.simbolo,p.invertido,p.cantidad]));
    const resultados=[];let pendientes=vigiladas.length;
    const fin=()=>{pendientes--;if(pendientes===0&&vigente(v,id,host))pintarSugerencia(host,resultados,id);};
    for(const p of vigiladas){
      const row=nodo('div','rebal-item');const estado=nodo('p','rebal-why','En espera…');
      estado.setAttribute('role','status');row.append(nodo('strong','rebal-tk',p.simbolo),estado);host.append(row);
      const clave=JSON.stringify([id,p.simbolo,d.portafolio.riesgo,d.portafolio.motivo,d.portafolio.periodo,filaCartera]);
      const registrar=(s)=>resultados.push({ticker:p.simbolo,rendimiento:p.rendimiento,estado:p.estado,tolerancia:p.tolerancia,resultado:s.resultado});
      const ejecutar=async()=>{
        if(!vigente(v,id,host))return;
        const previo=recientes.get(clave);
        if(previo){mostrar(previo.data,row,estado,registrar);return;}
        estado.textContent='Preparando evidencias y evaluando salud…';
        const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),330000);
        try{
          const r=await fetch('/api/a1/portafolios/'+id+'/salud/'+encodeURIComponent(p.simbolo),{
            method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}',signal:ctrl.signal});
          if(r.status===401){location.replace('/login');return;}
          const data=await r.json();
          if(!r.ok)throw new Error(data.error||'No se obtuvo el estudio.');
          if(data.portafolioId!==id||(!data.fueraDeVigilancia&&data.salud?.ticker!==p.simbolo))throw new Error('La respuesta no corresponde a esta posición.');
          if(recientes.size>100)recientes.clear();recientes.set(clave,{t:Date.now(),data});
          if(vigente(v,id,host))mostrar(data,row,estado,registrar);
        }catch(e){
          if(vigente(v,id,host))estado.textContent=(e.name==='AbortError'?'La espera terminó; el servidor podría seguir trabajando.':e.message)+' No es un veredicto negativo ni se reintentará automáticamente en esta carga.';
        }finally{clearTimeout(timer);}
      };
      cola=cola.catch(()=>{}).then(()=>ejecutar().catch(()=>{}).finally(fin));
    }
  });
  function mostrar(data,row,estado,registrar){
    row.querySelector('.salud-contenido')?.remove();
    if(data.fueraDeVigilancia){estado.textContent='La nueva cotización ya no alcanza el umbral de vigilancia. No se consultó Gemini. Actualiza los datos del portafolio.';return;}
    const s=data.salud,r=s.resultado;
    if(!r||!titulos[r.accion]){estado.textContent='Respuesta de salud no válida.';return;}
    document.dispatchEvent(new CustomEvent('rebalanceo:salud',{detail:{portafolioId:data.portafolioId,salud:s}}));
    estado.textContent=(data.desdeCache?'Estudio guardado. ':'Estudio generado. ')+new Date(s.generadoEn).toLocaleString('es-VE',{timeZone:'America/Caracas'});
    const cont=nodo('div','salud-contenido');cont.append(nodo('h4','',titulos[r.accion]),nodo('p','rebal-why',r.resumen));
    row.append(cont);
    if(registrar)registrar(s);
  }
})();
