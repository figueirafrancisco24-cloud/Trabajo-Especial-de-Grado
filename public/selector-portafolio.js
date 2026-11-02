(() => {
  // Selector de portafolio compartido por las 4 pestañas (Resumen, Técnico, Noticias y Portafolio).
  // Lo que eliges aquí alimenta Resumen, Técnico, Noticias y Portafolio al mismo tiempo.
  const KEY = 'teg_portafolio_sel';
  const TZ = 'America/Caracas';
  const st = { lista: [], id: null, cargado: false, cargando: null, ultimo: 0 };
  const selects = [];

  const lk = document.createElement('link');
  lk.rel = 'stylesheet'; lk.href = 'selector-portafolio.css';
  document.head.appendChild(lk);

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-VE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
  const etiqueta = (p) => {
    if (!p) return 'Portafolio';

    const nombre = typeof p.nombre === 'string'
      ? p.nombre.trim()
      : '';

    const borrador = p.borrador === true || Number(p.lotes) === 0;

    if (borrador) {
      const base = nombre || (
        p.modo === 'A1'
          ? 'Investigación A1'
          : p.modo === 'B1'
            ? 'Registro B1'
            : 'Perfil pendiente'
      );

      return base + ' · Borrador';
    }

    return nombre || 'Portafolio ' + p.numero;
  };
  const guardarLocal = (v) => { try { localStorage.setItem(KEY, String(v)); } catch (_) {} };
  const leerLocal = () => { try { return Number(localStorage.getItem(KEY)); } catch (_) { return 0; } };

  async function api(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/login'); throw new Error('Sesión expirada.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo cargar la información.');
    return d;
  }

  // ---------- Un selector en cada pestaña ----------
  function nuevoSelector() {
    const wrap = el('div', 'sp-selwrap'); wrap.hidden = true;
    wrap.appendChild(el('span', 'sp-label', 'Portafolios'));
    // Lleva la clase "pt-select" para que Técnico y Noticias lo reconozcan
    const sel = el('select', 'pt-select sp-select');
    sel.setAttribute('aria-label', 'Elegir portafolio');
    wrap.appendChild(sel);
    sel.addEventListener('change', () => fijar(Number(sel.value), 'usuario'));
    selects.push({ sel, wrap });
    return wrap;
  }
  ['panel-resumen', 'panel-tecnico', 'panel-noticias'].forEach((id) => {
    const p = document.getElementById(id);
    if (!p) return;
    const bar = el('div', 'sp-bar');
    bar.appendChild(nuevoSelector());
    p.insertBefore(bar, p.firstChild);
  });
  const ptBar = document.querySelector('#panel-portafolio .pt-bar');
  if (ptBar) ptBar.appendChild(nuevoSelector());

  function pintar() {
    selects.forEach((s) => {
      s.sel.innerHTML = '';
      st.lista.forEach((p) => {
        const o = el('option', null, etiqueta(p) + ' · ' + fecha(p.creado_en));
        o.value = String(p.id); s.sel.appendChild(o);
      });
      if (st.id) s.sel.value = String(st.id);
      s.wrap.hidden = st.lista.length === 0;
    });
  }

  const emitir = () => document.dispatchEvent(new CustomEvent('teg:portafolio', { detail: { id: st.id, item: actual() } }));

  // El selector original de la pestaña Portafolio (ahora oculto) sigue dibujando los gráficos
  const original = () => document.querySelector('#panel-portafolio .pt-selwrap .pt-select');
  function empujar() {
    const o = original();
    if (!o || !st.id) return false;
    if (o.value === String(st.id)) return true;
    if (!Array.from(o.options).some((x) => x.value === String(st.id))) return false;
    o.value = String(st.id);
    o.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function fijar(id, origen) {
    if (!st.lista.some((p) => p.id === id)) return;
    if (id === st.id && origen !== 'forzar') return;
    st.id = id; guardarLocal(id);
    selects.forEach((s) => { s.sel.value = String(id); });
    empujar();
    emitir();
    // Avisa a Técnico y Noticias (escuchan el evento "change" de los selectores)
    if (origen === 'programatico' && selects[0]) selects[0].sel.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async function refrescar() {
    if (st.cargando) return st.cargando;
    st.cargando = (async () => {
      try {
        const d = await api('/api/portafolios-lista');
        const previo = st.id, habia = st.cargado;
        st.lista = d.portafolios || []; st.cargado = true; st.ultimo = Date.now();
        const guardado = leerLocal();
        const ok = (i) => st.lista.some((p) => p.id === i);
        st.id = ok(st.id) ? st.id : ok(guardado) ? guardado : ((st.lista.find((p) => p.lotes > 0) || st.lista[0] || {}).id || null);
        if (st.id) guardarLocal(st.id);
        pintar();
        document.dispatchEvent(new CustomEvent('teg:lista', { detail: { lista: st.lista } }));
        if (st.id !== previo) {
          emitir();
          if (habia && selects[0]) selects[0].sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        empujar();
      } catch (_) { /* conserva la lista anterior */ }
      finally { st.cargando = null; }
    })();
    return st.cargando;
  }

  function setNombre(id, nombre) {
    const p = st.lista.find((x) => x.id === id);
    if (!p) return;
    p.nombre = nombre || null;
    pintar();
    document.dispatchEvent(new CustomEvent('teg:lista', { detail: { lista: st.lista } }));
  }

  // Al entrar a la pestaña Portafolio se alinea su selector interno con el elegido
  const tabP = document.querySelector('.tab[data-tab="portafolio"]');
  if (tabP) tabP.addEventListener('click', () => { let n = 0; const t = setInterval(() => { empujar(); if (++n > 24) clearInterval(t); }, 250); });
  // Al cambiar de pestaña se vuelve a leer la lista (por si se creó o eliminó un portafolio)
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => { if (Date.now() - st.ultimo > 15000) refrescar(); }));

  window.TEG_SEL = {
    refrescar, fijar, etiqueta, setNombre,
    get id() { return st.id; },
    get lista() { return st.lista; },
    get actual() { return actual(); }
  };
  refrescar();
})();
