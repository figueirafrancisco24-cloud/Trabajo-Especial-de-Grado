(() => {
  const logo = document.querySelector('.brand');
  if (!logo) return;

  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = 'css/modals/logo-inicio.css';
  document.head.appendChild(lk);

  // ¿Hay cambios sin guardar en el flujo "Crear portafolio"?
  function hayDatosSinGuardar() {
    if (window.TEG_CP && typeof window.TEG_CP.haySinGuardar === 'function') return window.TEG_CP.haySinGuardar();
    return false;
  }

  function irAlInicio() {
    const tab = document.querySelector('.tab[data-tab="resumen"]');
    if (tab) tab.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Ventana de confirmación ----------
  const modal = document.createElement('div');
  modal.className = 'li-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'liTitulo');
  modal.innerHTML = `
    <div class="li-card">
      <div class="li-icon">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>
      </div>
      <h3 id="liTitulo">¿Deseas volver a la página de inicio?</h3>
      <p>No se guardarán los cambios.</p>
      <div class="li-actions">
        <button type="button" class="li-btn li-btn-ghost" id="liQuedar">Seguir aquí</button>
        <button type="button" class="li-btn li-btn-primary" id="liSalir">Volver al inicio</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const cerrar = () => { modal.hidden = true; };
  const abrir = () => { modal.hidden = false; document.getElementById('liQuedar').focus(); };

  document.getElementById('liQuedar').addEventListener('click', cerrar);
  document.getElementById('liSalir').addEventListener('click', () => { cerrar(); irAlInicio(); });
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrar(); });

  function intentarSalir() {
    if (hayDatosSinGuardar()) abrir(); else irAlInicio();
  }

  // ---------- Clic en el logo "L" de Senda ----------
  logo.addEventListener('click', (e) => {
    e.preventDefault();
    intentarSalir();
  });

  // El botón "Cancelar" del formulario usa la misma confirmación cuando hay datos escritos
  document.addEventListener('click', (e) => {
    const cancelar = e.target.closest && e.target.closest('#cpCancelar');
    if (!cancelar || !hayDatosSinGuardar()) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    abrir();
  }, true);
})();
