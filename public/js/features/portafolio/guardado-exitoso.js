(() => {
  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'css/modals/guardado-exitoso.css';
  document.head.appendChild(lk);

  const modal = document.createElement('div');
  modal.className = 'ge-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'alertdialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'geTitulo');
  modal.setAttribute('aria-describedby', 'geTexto');
  modal.innerHTML = `
    <div class="ge-card">
      <div class="ge-icon" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline class="ge-check" points="5 13 10 18 19 7"/></svg>
      </div>
      <h3 id="geTitulo">Guardado exitosamente</h3>
      <p id="geTexto" style="margin-bottom:14px">Para visualizar sus acciones por favor dirígase al apartado de <b>“Portafolio”</b> en la página principal</p>
      <p id="geSub" style="margin-bottom:26px;color:var(--text)">Haz clic en «Siguiente» para acceder al portafolio que acabas de crear.</p>
      <button type="button" class="ge-btn" id="geSiguiente">Siguiente</button>
    </div>`;
  document.body.appendChild(modal);

  function abrir() {
    if (!modal.hidden) return;
    modal.hidden = false;
    document.getElementById('geSiguiente').focus();
  }

  // Siguiente: cierra la ventana y lleva directo a Portafolio → Información, con el portafolio recién creado
  async function siguiente() {
    if (modal.hidden) return;
    modal.hidden = true;
    const S = window.TEG_SEL;
    try {
      if (S) {
        await S.refrescar();
        if (S.lista.length) S.fijar(S.lista[0].id, 'programatico'); // el más reciente es el que acabas de guardar
      }
    } catch (_) { /* si falla, igual se abre la pestaña */ }
    if (window.TEG_INFO) window.TEG_INFO.irAInformacion();
    else {
      const tab = document.querySelector('.tab[data-tab="portafolio"]');
      if (tab) tab.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
  document.getElementById('geSiguiente').addEventListener('click', siguiente);
  modal.addEventListener('click', (e) => { if (e.target === modal) siguiente(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) siguiente(); });

  // Se muestra cuando el formulario de compras confirma que guardó (el aviso verde interno queda oculto por CSS)
  const aviso = document.getElementById('cpOkL');
  if (aviso) {
    new MutationObserver(() => {
      if (!aviso.hidden && /guardad/i.test(aviso.textContent || '')) abrir();
    }).observe(aviso, { attributes: true, attributeFilter: ['hidden'] });
  }
})();
