(() => {
  'use strict';
  let version=0,numero=0;
  let cola=Promise.resolve();
  const recientes=new Map();
  const nodo=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const titulos={mantener_seguimiento:'Mantener con seguimiento',esperar_reevaluar:'Esperar y reevaluar',evaluar_reduccion:'Evaluar una reducción',estudiar_compra_adicional:'Estudiar una compra adicional — no es una orden',no_evaluable:'No evaluable con las evidencias disponibles'};
  const vigente=(v,id,host)=>v===version&&window.TEG_SEL?.id===id&&host.isConnected;
  function limpiar(){version++;document.getElementById('rebalSaludHost')?.remove();}
  document.addEventListener('teg:portafolio',limpiar);
  document.addEventListener('rebalanceo:datos',evento=>{
    const d=evento.detail;
    const id=Number(d?.portafolio?.id);
    if(!Number.isSafeInteger(id)||window.TEG_SEL?.id!==id)return;
    limpiar();const v=version;
    const card=document.getElementById('tecRebalCard');if(!card)return;
    const seguimiento=d.tecnico?.seguimiento;
    const vigiladas=(seguimiento?.posiciones||[]).filter(p=>p.requiereSalud===true);
    if(!vigiladas.length)return;
    const host=nodo('section','rebal-list');host.id='rebalSaludHost';
    host.append(nodo('h3','', 'Estudio de salud individual'),nodo('p','muted small',
      'Se consultará primero la caché. Si hace falta, se enviarán a Gemini las evidencias de la posición, el propósito y la composición registrada. Puede consumir cuota. No se ejecutan operaciones ni se elige un destino de fondos.'));
    card.append(host);
    const filaCartera=JSON.stringify(seguimiento.posiciones.map(p=>[p.simbolo,p.invertido,p.cantidad]));
    for(const p of vigiladas){
      const row=nodo('div','rebal-item');const estado=nodo('p','rebal-why','En espera…');
      estado.setAttribute('role','status');row.append(nodo('strong','rebal-tk',p.simbolo),estado);host.append(row);
      const clave=JSON.stringify([id,p.simbolo,d.portafolio.riesgo,d.portafolio.motivo,d.portafolio.periodo,filaCartera]);
      cola=cola.catch(()=>{}).then(async()=>{
        if(!vigente(v,id,host))return;
        const previo=recientes.get(clave);
        if(previo&&Date.now()-previo.t<15*60000){mostrar(previo.data,row,estado);return;}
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
          if(vigente(v,id,host))mostrar(data,row,estado);
        }catch(e){
          if(vigente(v,id,host))estado.textContent=(e.name==='AbortError'?'La espera terminó; el servidor podría seguir trabajando.':e.message)+' No es un veredicto negativo ni se reintentará automáticamente en esta carga.';
        }finally{clearTimeout(timer);}
      });
    }
  });
  function mostrar(data,row,estado){
    row.querySelector('.salud-contenido')?.remove();
    if(data.fueraDeVigilancia){estado.textContent='La nueva cotización ya no alcanza el umbral de vigilancia. No se consultó Gemini. Actualiza los datos del portafolio.';return;}
    const s=data.salud,r=s.resultado;
    if(!r||!titulos[r.accion]){estado.textContent='Respuesta de salud no válida.';return;}
    document.dispatchEvent(new CustomEvent('rebalanceo:salud',{detail:{portafolioId:data.portafolioId,salud:s}}));
    estado.textContent=(data.desdeCache?'Estudio recuperado del servidor. ':'Estudio generado. ')+new Date(s.generadoEn).toLocaleString('es-VE',{timeZone:'America/Caracas'});
    const cont=nodo('div','salud-contenido');cont.append(nodo('h4','',titulos[r.accion]),nodo('p','rebal-why',r.resumen));
    if(s.posicion.estado==='critica')cont.append(nodo('p','rebal-why','La tolerancia continúa excedida en esta observación, aunque el estudio plantee mantener.'));
    for(const [k,f]of Object.entries(r.filtros||{}))cont.append(nodo('p','rebal-why',k+' · '+f.estado+': '+f.motivo));
    for(const [k,t]of [['riesgos','Riesgos'],['condicionesRevision','Condiciones de revisión'],['limitaciones','Limitaciones']]){
      if(!r[k]?.length)continue;cont.append(nodo('h4','',t));const ul=nodo('ul');for(const text of r[k])ul.append(nodo('li','',text));cont.append(ul);
    }
    cont.append(nodo('p','muted small','Evaluación individual preliminar. No se ha comparado completamente el riesgo de todas las alternativas ni se ha autorizado una operación. '+s.validacion));row.append(cont);
  }
})();
