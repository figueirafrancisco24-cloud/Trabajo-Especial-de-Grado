(() => {
  'use strict';
  // LUMEN_CANDIDATA_V1: candidata que recibiria los fondos de la accion con mayor perdida (comparacion cualitativa con Gemini).
  const el=(tag,clase,texto)=>{const e=document.createElement(tag);if(clase)e.className=clase;if(texto!=null)e.textContent=texto;return e;};
  const pausa=()=>new Promise(r=>setTimeout(r,5000));
  const TITULOS={alternativa_para_estudiar:'Alternativa para estudiar',descartada:'No propuesta en esta evaluación',insuficiente:'Información insuficiente'};
  async function api(url,method){
    const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),30000);
    try{
      const r=await fetch(url,{method,credentials:'same-origin',signal:ctrl.signal,...(method==='POST'?{headers:{'Content-Type':'application/json'},body:'{}'}:{})});
      if(r.status===401){location.replace('/login');throw new Error('Sesión expirada.');}
      const d=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error((d.error||'No se pudo consultar la comparación.')+' [HTTP '+r.status+']');
      return d;
    }finally{clearTimeout(t);}
  }
  document.addEventListener('rebalanceo:origen',async evento=>{
    const d=evento.detail||{},id=Number(d.portafolioId),ticker=d.ticker,cont=d.contenedor;
    if(!Number.isSafeInteger(id)||!/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker||'')||!(cont instanceof Element))return;
    const vigente=()=>window.TEG_SEL?.id===id&&cont.isConnected;
    const estado=el('p','rebal-why','Preparando comparación…');estado.setAttribute('role','status');cont.append(estado);
    const url='/api/a1/portafolios/'+id+'/comparativa/'+encodeURIComponent(ticker);
    try{
      let data=await api(url,'POST');
      for(let n=0;n<720;n++){
        if(!vigente())return;
        if(!['pendiente','preparando','evaluando'].includes(data.estado)){mostrar(data,cont,estado);return;}
        const p=data.resultado||{};
        estado.textContent=data.estado==='evaluando'?'Comparando las demás posiciones con Gemini…'
          :data.estado==='pendiente'?'Trabajo en cola…':'Evidencias revisadas: '+(p.procesadas||0)+' de '+(p.total||'?')+'.';
        await pausa();if(!vigente())return;data=await api(url,'GET');
      }
      estado.textContent='La espera del navegador terminó. El servidor podría seguir trabajando; no generes solicitudes repetidas.';
    }catch(e){if(vigente())estado.textContent=e.message||'No se completó la comparación.';}
  });
  function mostrar(d,cont,estado){
    if(d.estado!=='completa'){
      estado.textContent=d.resultado?.resumen||d.resultado?.error||'No se completó la comparación.';
      for(const f of d.resultado?.faltantes||[])cont.append(el('p','rebal-why',f.ticker+': '+f.motivo));
      return;
    }
    const dato=d.resultado,r=dato&&dato.resultado;
    if(!r||typeof r.candidata!=='string'){estado.textContent='Respuesta de comparación no válida.';return;}
    estado.remove();
    if(r.candidata==='NINGUNA'){
      cont.append(el('h4','','Sin candidata respaldada'),el('p','rebal-why',r.justificacionCandidata));
    }else{
      const pos=(dato.posiciones||[]).find(p=>p.ticker===r.candidata);
      cont.append(el('h4','',r.candidata+(pos&&pos.industria?' · '+pos.industria:'')),el('p','rebal-why',r.justificacionCandidata));
    }
    if(dato.excluidas&&dato.excluidas.length)cont.append(el('p','muted small','No se pudieron evaluar por falta de evidencias: '+dato.excluidas.map(x=>x.ticker).join(', ')+'.'));
    const det=el('details','rebal-det');det.append(el('summary','','Ver cómo se evaluó cada posición'));
    for(const e of r.evaluaciones||[])det.append(el('p','rebal-why',e.ticker+' · '+(TITULOS[e.estado]||e.estado)+': '+e.motivo));
    for(const s of r.limitaciones||[])det.append(el('p','muted small',s));
    cont.append(det,el('p','muted small','Comparación cualitativa entre las posiciones de este portafolio: no demuestra menor riesgo total ni define importes.'));
  }
})();
