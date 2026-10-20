(() => {
  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'guardado-exitoso.css';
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
      <p id="geTexto">Para visualizar sus acciones por favor dirígase al apartado de <b>“Portafolio”</b> en la página principal</p>
      <button type="button" class="ge-btn" id="geAceptar">Aceptar</button>
    </div>`;
  document.body.appendChild(modal);

  function irAlInicio() {
    const tab = document.querySelector('.tab[data-tab="resumen"]');
    if (tab) tab.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function abrir() {
    if (!modal.hidden) return;
    modal.hidden = false;
    document.getElementById('geAceptar').focus();
  }

  // Aceptar, Esc o clic fuera: se cierra la ventana y se vuelve a la página principal (Resumen)
  function cerrar() {
    if (modal.hidden) return;
    modal.hidden = true;
    irAlInicio();
  }
  document.getElementById('geAceptar').addEventListener('click', cerrar);
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrar(); });

  // Se muestra cuando el formulario de compras confirma que guardó (el aviso verde interno queda oculto por CSS)
  const aviso = document.getElementById('cpOkL');
  if (aviso) {
    new MutationObserver(() => {
      if (!aviso.hidden && /guardad/i.test(aviso.textContent || '')) abrir();
    }).observe(aviso, { attributes: true, attributeFilter: ['hidden'] });
  }
})();
