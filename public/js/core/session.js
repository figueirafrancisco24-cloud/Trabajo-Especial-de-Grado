(() => {
  const meta = document.querySelector('.topbar-meta') || document.querySelector('.topbar-inner');
  if (!meta) return;
  const post = (url, body) => fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Reloj real (America/Caracas) ---------- */
  const clock = document.createElement('div');
  clock.className = 'live-clock';
  clock.innerHTML = '<div class="live-time" id="liveTime">--:--:--</div><div class="live-date" id="liveDate">—</div>';
  meta.appendChild(clock);
  const TZ = 'America/Caracas';
  const fTime = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  const fDate = new Intl.DateTimeFormat('es-VE', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const tEl = clock.querySelector('#liveTime'), dEl = clock.querySelector('#liveDate');
  function tick() {
    const now = new Date();
    tEl.textContent = fTime.format(now).replace(/[\u202f\u00a0\s]+/g, '');
    const d = fDate.format(now);
    dEl.textContent = d.charAt(0).toUpperCase() + d.slice(1) + ' · Caracas';
    setTimeout(tick, 1000 - (now.getMilliseconds()));
  }
  tick();

  /* ---------- Caja de sesión ---------- */
  const box = document.createElement('div');
  box.className = 'session-box';
  box.innerHTML = `
    <button type="button" class="session-user" id="sessionUser" aria-haspopup="true" aria-expanded="false" title="Cuentas">
      <span class="session-avatar" id="sessionAvatar">·</span>
      <span class="session-name" id="sessionName">…</span>
      <svg class="session-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
    </button>
    <div class="session-menu hidden" id="sessionMenu" role="menu">
      <div class="menu-title">Cuentas en este dispositivo</div>
      <div class="menu-accounts" id="menuAccounts"></div>
      <a class="menu-item" href="/login?add=1" role="menuitem">
        <span class="menu-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span>
        Agregar otra cuenta
      </a>
      <div class="menu-sep"></div>
      <button type="button" class="menu-item menu-danger" id="menuLogoutAll" role="menuitem">
        <span class="menu-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></span>
        Cerrar todas las sesiones
      </button>
    </div>
    <button type="button" class="session-logout" id="btnLogout" aria-label="Cerrar sesión">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
      <span>Cerrar sesión</span>
    </button>`;
  meta.appendChild(box);

  const $ = (id) => document.getElementById(id);
  const menu = $('sessionMenu'), trigger = $('sessionUser');
  const closeMenu = () => { menu.classList.add('hidden'); trigger.setAttribute('aria-expanded', 'false'); box.classList.remove('open'); };
  const toggleMenu = () => { const hide = !menu.classList.contains('hidden'); if (hide) closeMenu(); else { menu.classList.remove('hidden'); trigger.setAttribute('aria-expanded', 'true'); box.classList.add('open'); } };
  trigger.addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) closeMenu(); });

  /* ---------- Modal de confirmación ---------- */
  const modal = document.createElement('div');
  modal.className = 'session-modal hidden';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="session-modal-card">
      <div class="session-modal-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></div>
      <h3 id="mTitle">¿Cerrar sesión?</h3>
      <p id="mText"></p>
      <div class="session-modal-actions">
        <button type="button" class="s-btn s-btn-ghost" id="mCancel">Cancelar</button>
        <button type="button" class="s-btn s-btn-danger" id="mConfirm">Cerrar sesión</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  let modo = 'una';
  const openModal = (m) => {
    modo = m; closeMenu();
    $('mTitle').textContent = m === 'todas' ? '¿Cerrar todas las sesiones?' : '¿Cerrar sesión?';
    $('mText').textContent = m === 'todas'
      ? 'Se cerrarán todas las cuentas guardadas en este dispositivo. Deberás ingresar de nuevo para acceder.'
      : 'Se cerrará solo la cuenta actual. Si tienes otras cuentas abiertas en este dispositivo, pasarás a una de ellas.';
    $('mConfirm').disabled = false; $('mConfirm').textContent = m === 'todas' ? 'Cerrar todas' : 'Cerrar sesión';
    modal.classList.remove('hidden'); $('mCancel').focus();
  };
  const closeModal = () => modal.classList.add('hidden');
  $('btnLogout').addEventListener('click', () => openModal('una'));
  $('menuLogoutAll').addEventListener('click', () => openModal('todas'));
  $('mCancel').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeMenu(); } });
  $('mConfirm').addEventListener('click', async () => {
    const b = $('mConfirm'); b.disabled = true; b.textContent = 'Cerrando…';
    let next = null;
    try { const r = await post('/api/auth/logout', { all: modo === 'todas' }); const d = await r.json(); next = d.next; } catch (_) {}
    if (next) window.location.replace('/'); else window.location.replace('/login');
  });

  /* ---------- Cuentas ---------- */
  function renderAccounts(data) {
    const cont = $('menuAccounts');
    cont.innerHTML = data.cuentas.map((a) => `
      <button type="button" class="menu-account ${a.id === data.actual ? 'active' : ''}" data-id="${a.id}" role="menuitem">
        <span class="session-avatar">${esc(a.usuario.charAt(0).toUpperCase())}</span>
        <span class="menu-account-name">${esc(a.usuario)}</span>
        ${a.id === data.actual ? '<span class="menu-check" aria-label="Cuenta activa"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>' : '<span class="menu-switch">Cambiar</span>'}
      </button>`).join('');
    cont.querySelectorAll('.menu-account:not(.active)').forEach((btn) => btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const r = await post('/api/auth/switch', { id: Number(btn.dataset.id) });
        if (!r.ok) throw new Error();
        window.location.reload();
      } catch (_) { window.location.replace('/login'); }
    }));
  }

  fetch('/api/auth/accounts', { credentials: 'same-origin' })
    .then((r) => { if (!r.ok) throw new Error('no-auth'); return r.json(); })
    .then((d) => {
      const yo = d.cuentas.find((a) => a.id === d.actual) || { usuario: '?' };
      $('sessionName').textContent = yo.usuario;
      $('sessionAvatar').textContent = yo.usuario.charAt(0).toUpperCase();
      renderAccounts(d);
    })
    .catch(() => window.location.replace('/login'));
})();
