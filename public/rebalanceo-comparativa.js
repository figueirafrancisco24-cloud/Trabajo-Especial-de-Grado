(() => {
  'use strict';
  let version=0;const trabajos=new Map();
  const el=(tag,clase,texto)=>{const e=document.createElement(tag);if(clase)e.className=clase;if(texto!=null)e.textContent=texto;return e;};
  const vigente=(id,v,host)=>window.TEG_SEL?.id===id&&version===v&&host.isConnected;
  const pausa=()=>new Promise(r=>setTimeout(r,5000));
  async function api(url,method){const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),30000);try{const r=await fetch(url,{method,credentials:'same-origin',signal:ctrl.signal,
    ...(method==='POST'?{headers:{'Content-Type':'application/json'},body:'{}'}:{})});if(r.status===401){location.replace('/login');throw new Error('Sesión expirada.');}const d=await r.json();if(!r.ok)throw new Error(d.error||'No se pudo consultar la comparación.');return d;}finally{clearTimeout(t);}}
  document.addEventListener('teg:portafolio',()=>{version++;trabajos.clear();document.getElementById('comparativasHost')?.remove();});
  document.addEventListener('rebalanceo:salud',async evento=>{
    const d=evento.detail,id=Number(d?.portafolioId),salud=d?.salud,ticker=salud?.ticker;
    if(id!==window.TEG_SEL?.id||salud?.resultado?.accion!=='evaluar_reduccion'||!/^[A-Z][A-Z0-9.-]{0,14}$/.test(ticker||''))return;
    const key=id+':'+ticker;if(trabajos.get(key)?.isConnected)return;
    const card=document.getElementById('tecRebalCard');if(!card)return;
    let host=document.getElementById('comparativasHost');if(!host){host=el('section','rebal-list');host.id='comparativasHost';card.append(host);}
    const row=el('div','rebal-item'),estado=el('p','rebal-why','Preparando comparación…');estado.setAttribute('role','status');
    row.append(el('h3','', 'Alternativas para '+ticker),el('p','muted small','Se revisarán las demás posiciones compradas del mismo portafolio. Puede consumir consultas de los proveedores y Gemini. No se ejecutará ninguna operación.'),estado);
    host.append(row);trabajos.set(key,row);const v=version;
    const url='/api/a1/portafolios/'+id+'/comparativa/'+encodeURIComponent(ticker);
    try{
      let data=await api(url,'POST');
      for(let n=0;n<720;n++){
        if(!vigente(id,v,row))return;
        if(!['pendiente','preparando','evaluando'].includes(data.estado)){mostrar(data,row,estado);return;}
        const p=data.resultado||{};estado.textContent=data.estado==='evaluando'?'Comparando las evidencias con Gemini…'
          :data.estado==='pendiente'?'Trabajo en cola…':'Evidencias revisadas: '+(p.procesadas||0)+' de '+(p.total||'?')+'.';
        await pausa();if(!vigente(id,v,row))return;data=await api(url,'GET');
      }
      estado.textContent='La espera del navegador terminó. El servidor podría seguir trabajando; no generes solicitudes repetidas.';
    }catch(e){if(vigente(id,v,row))estado.textContent=e.message||'No se completó la comparación.';}
  });
  function mostrar(d,row,estado){
    if(d.estado!=='completa'){
      estado.textContent=d.resultado?.resumen||d.resultado?.error||'No se completó la comparación.';
      for(const f of d.resultado?.faltantes||[])row.append(el('p','rebal-why',f.ticker+': '+f.motivo));return;
    }
    const r=d.resultado?.resultado;if(!r){estado.textContent='Respuesta de comparación no válida.';return;}
    estado.textContent='Comparación cualitativa guardada. No demuestra menor riesgo total ni determina una asignación.';
    row.append(el('p','rebal-why',r.resumen));
    const titulos={alternativa_para_estudiar:'Alternativa para estudiar',descartada:'No propuesta en esta evaluación',insuficiente:'Información insuficiente'};
    for(const e of r.evaluaciones||[])row.append(el('h4','',e.ticker+' · '+(titulos[e.estado]||e.estado)),el('p','rebal-why',e.motivo));
    for(const s of r.limitaciones||[])row.append(el('p','muted small',s));
  }
})();
