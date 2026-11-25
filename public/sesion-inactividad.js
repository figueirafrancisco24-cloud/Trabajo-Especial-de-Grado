(() => {
  'use strict';
  if (location.pathname === '/login' || location.pathname === '/login.html') return;
  let ocupado=false, pendiente=false, ultimoEnvio=0;
  let limite=0, cerrado=false;
  function salir() {
    if (cerrado) return;
    cerrado=true;
    try {
      sessionStorage.removeItem('lumen_vista_a1_v2');
      sessionStorage.removeItem('lumen_pestana_activa');
    } catch {}
    location.replace('/login?motivo=sesion');
  }
  async function consultar(actividad) {
    if (ocupado || cerrado) return;
    ocupado=true;
    const ctrl=new AbortController();
    const temporizador=setTimeout(()=>ctrl.abort(),8000);
    try {
      const r=await fetch('/api/auth/'+(actividad?'actividad':'estado'),{
        method:actividad?'POST':'GET', credentials:'same-origin',cache:'no-store',
        headers:actividad?{'X-Lumen-Activity':'1'}:undefined,
        signal:ctrl.signal
      });
      if (r.status===401) { salir(); return; }
      if (!r.ok) throw new Error('Estado no disponible');
      const d=await r.json();
      if (Number.isFinite(d.expiraEn)) limite=d.expiraEn;
    } catch {
      if (limite && Date.now()>=limite) salir();
    } finally { clearTimeout(temporizador);ocupado=false; }
  }
  function pulso() {
    if (cerrado) return;
    if (ocupado) return;
    const enviar=pendiente && !document.hidden && Date.now()-ultimoEnvio>=15000;
    if (enviar) { pendiente=false;ultimoEnvio=Date.now(); }
    consultar(enviar);
  }
  for (const tipo of ['pointerdown','keydown','wheel','touchstart']) {
    document.addEventListener(tipo,e=>{
      if (!e.isTrusted || document.hidden) return;
      pendiente=true;
      if (Date.now()-ultimoEnvio>=15000) pulso();
    },{passive:true});
  }
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden) consultar(false);
  });
  window.addEventListener('pageshow',()=>consultar(false));
  setInterval(pulso,15000);
  consultar(false);
})();
