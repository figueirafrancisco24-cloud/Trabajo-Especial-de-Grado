(() => {
  const $ = (id) => document.getElementById(id);
  if (!$('heroCard')) return;

  const TZ = 'America/Caracas';
  const fFecha = new Intl.DateTimeFormat('es-VE', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  async function getJson(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('401'); }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  // ---------- Usuario ----------
  getJson('/api/auth/profile').then((p) => {
    $('heroAvatar').textContent = p.usuario.charAt(0).toUpperCase();
    $('heroUsername').textContent = p.usuario;
    $('heroMail').textContent = p.correo;
    $('heroMail').title = p.correo;
    $('heroLast').textContent = p.ultimoLogin ? fFecha.format(new Date(p.ultimoLogin)).replace(/[\u202f\u00a0]+/g, ' ') : '—';
  }).catch(() => { $('heroMail').textContent = 'No disponible'; });

  // ---------- Botón (acción pendiente de definir) ----------
  $('btnCrearPortafolio').addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('portfolio:create'));
  });

  // ---------- Líderes del mercado ----------
  const fNum = (n, d = 2) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fCap = (n) => {
    n = Number(n);
    if (!Number.isFinite(n)) return '—';
    if (n >= 1e12) return fNum(n / 1e12) + ' T';
    if (n >= 1e9) return fNum(n / 1e9, 1) + ' B';
    return fNum(n / 1e6, 0) + ' M';
  };

  function skeleton() {
    const c = $('leadersList'); c.innerHTML = '';
    for (let i = 0; i < 6; i++) c.appendChild(el('div', 'leader-skel'));
  }

  function render(d) {
    const c = $('leadersList'); c.innerHTML = '';
    d.items.forEach((it, i) => {
      const row = el('div', 'leader');
      row.appendChild(el('span', 'leader-rank', String(i + 1)));
      const main = el('div', 'leader-main');
      main.appendChild(el('span', 'leader-tk', it.simbolo));
      main.appendChild(el('span', 'leader-name', it.nombre || ''));
      row.appendChild(main);
      row.appendChild(el('span', 'leader-px', fNum(it.precio) + ' ' + (it.moneda || '')));
      const up = Number(it.cambioPct) >= 0;
      row.appendChild(el('span', 'leader-chg ' + (up ? 'pos' : 'neg'), (up ? '+' : '') + fNum(it.cambioPct) + '%'));
      row.appendChild(el('span', 'leader-cap', fCap(it.capUsd)));
      c.appendChild(row);
    });
    const hora = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(d.actualizado));
    $('leadersMeta').textContent = (d.desactualizado ? 'Datos anteriores · ' : 'Actualizado ') + hora.replace(/[\u202f\u00a0\s]+/g, '');
  }

  async function cargar() {
    try { render(await getJson('/api/mercado/lideres')); }
    catch (e) {
      if (e.message === '401') return;
      const c = $('leadersList');
      if (!c.querySelector('.leader')) { c.innerHTML = ''; c.appendChild(el('div', 'leaders-msg', 'No se pudo obtener el listado en este momento. Se reintentará automáticamente.')); }
      $('leadersMeta').textContent = 'Sin conexión';
    }
  }

  skeleton();
  cargar();
  setInterval(() => { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
})();
