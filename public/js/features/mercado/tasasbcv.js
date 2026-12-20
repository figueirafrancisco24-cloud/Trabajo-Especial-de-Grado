(() => {
  const resumen = document.getElementById('panel-resumen');
  const host = document.querySelector('.disclaimer');
  const main = document.querySelector('main') || document.body;
  const TZ = 'America/Caracas';
  const fFecha = new Intl.DateTimeFormat('es-VE', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const fNum = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 4, maximumFractionDigits: 4 });

  const box = document.createElement('section');
  box.className = 'fx-row';
  box.innerHTML = `
    <div class="fx-card card" aria-label="Tasas oficiales del Banco Central de Venezuela">
      <div class="fx-head"><span class="fx-title">Tasa oficial BCV</span></div>
      <div class="fx-line"><span class="fx-ico fx-usd">$</span><span class="fx-name">Dólar</span><span class="fx-val" id="fxUsd">—</span></div>
      <div class="fx-line"><span class="fx-ico fx-eur">€</span><span class="fx-name">Euro</span><span class="fx-val" id="fxEur">—</span></div>
      <div class="fx-foot" id="fxFoot">Banco Central de Venezuela</div>
    </div>`;
  // La tasa BCV vive únicamente dentro de la pestaña "Resumen".
  if (resumen) resumen.prepend(box);
  else if (host && host.parentNode) host.parentNode.insertBefore(box, host);
  else main.prepend(box);

  const $ = (id) => box.querySelector('#' + id);
  const setVal = (id, v) => { $(id).textContent = v ? 'Bs. ' + fNum.format(v) : 'No disponible'; };

  async function cargar() {
    try {
      const r = await fetch('/api/tasas', { credentials: 'same-origin' });
      if (r.status === 401) { window.location.replace('/login'); return; }
      if (!r.ok) throw new Error('fallo');
      const d = await r.json();
      setVal('fxUsd', d.usd); setVal('fxEur', d.eur);
      let foot = 'Banco Central de Venezuela';
      if (d.fechaValor) foot = 'Vigente: ' + fFecha.format(new Date(d.fechaValor + 'T12:00:00-04:00')).replace(/\./g, '');
      $('fxFoot').textContent = foot;
    } catch (_) {
      $('fxFoot').textContent = 'Sin conexión';
    }
  }
  cargar();
  setInterval(() => { if (!document.hidden) cargar(); }, 3 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
})();
